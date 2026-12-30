"use client";

import { Environment, Lightformer, PerformanceMonitor, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { cpuFilm } from "@/components/scenes/cpu-film";
import { motherboardFilm } from "@/components/scenes/motherboard-film";
import { mouseFilm } from "@/components/scenes/mouse-film";
import { gpuFilm } from "@/components/scenes/gpu-film";
import { keyboardFilm } from "@/components/scenes/keyboard-film";
import { Lens, type LensState } from "@/components/scenes/lens";
import { ramFilm } from "@/components/scenes/ram-film";
import { forced } from "@/components/scenes/stage";
import type { ModelName } from "@/lib/settings";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Point = readonly [number, number, number];
type Span = readonly [from: number, to: number];

/** Where the camera is at one moment. `at` runs from 0 to 1 over the whole scroll. */
export type Shot = { at: number; eye: Point; look: Point; up: Point; fov: number; fit: number; blur: number; light: number };

/** Parts that travel together, there and back. `turn` is an axis whose length is the angle, and it goes around `pivot`. */
export type Move = { parts: string[]; open: Span; close?: Span; shift?: Point; turn?: Point; pivot?: Point };

/** One file. Directions in a film are x to the right, y away and z up, as the models were built. */
type Prop = {
  file: string;
  at?: Point;
  from?: number;
  /** Makes a copy, for a file used twice or shared with a neighbouring film. Its parts are then called "copy:part". */
  copy?: string;
};

export type FilmScript = {
  props: Prop[];
  scale: number;
  shots: Shot[];
  /** When the part labels show. */
  labels: Span;
  /** When the layers separate and when they are back together, and how far each one goes. */
  apart: { open: Span; close: Span };
  /** How much later each layer starts than the one listed before it. The last to leave is the first to return. */
  stagger?: number;
  layers: Record<string, Point>;
  /** Everything else that moves, in order: each one carries the result of the ones before. */
  moves: Move[];
  spin: string[];
  /** Materials that light up from inside, and the light they give off. `flow` moves their colours along, in lengths per second. */
  glow?: { materials: Record<string, string>; at: Point; color: string; power: number; open: Span; close?: Span; flow?: number };
  /** Lights that come on one key after another. Their glow maps hold ten keys to a row, in the order they light. For a while, `only` one stays bright. */
  backlight?: { materials: string[]; keys: number; during: Span; power: number; only: { key: number; open: Span; close: Span } };
  /** Lamps that each pass low over the product once. They take turns, so one light does the work. */
  sweeps?: { from: Point; to: Point; during: Span; power: number }[];
  /** For a product that lies flat and travels: the studio stays with the camera, with a soft light above that shows in level metal. */
  follow?: boolean;
  /** Materials that are flat mirrors. Narrow lamps behind the camera slide streaks across them, and no lamp can fill one with glare. */
  mirrors?: string[];
};

const FILMS: Record<ModelName, FilmScript> = { gpu: gpuFilm, cpu: cpuFilm, motherboard: motherboardFilm, ram: ramFilm, keyboard: keyboardFilm, mouse: mouseFilm };

/** Where each narrow lamp stands (across, and behind the camera), its width and its strength. */
const STREAKS = [[-7.5, 8, 0.5, 2.2], [-4.6, 8, 1.3, 0.9], [-2.2, 8, 0.25, 2.6], [0.6, 8, 0.9, 0.8], [2.4, 8, 0.2, 2.4], [4.4, 8, 1.4, 1], [7.2, 8, 0.5, 2.2], [9, 4, 1.2, 0.9], [9, 1.6, 0.4, 2.2], [9, -0.6, 1.4, 0.9]] as const;

const softenGlare: THREE.Material["onBeforeCompile"] = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
    reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.6));
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect = min(clearcoatSpecularDirect, vec3(0.6));
    #endif`);
};

/** How many keys are lit, and how brightly. Each key flares for a moment as it comes on. */
const backlight = { keysLit: { value: 0 }, keyPower: { value: 1 }, onlyKey: { value: 0 }, othersOff: { value: 0 } };
const lightKeys: THREE.Material["onBeforeCompile"] = (shader) => {
  Object.assign(shader.uniforms, backlight);
  shader.fragmentShader = shader.fragmentShader
    .replace("void main() {", "uniform float keysLit, keyPower, onlyKey, othersOff;\nvoid main() {")
    .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      vec2 cell = floor(vEmissiveMapUv * 10.0);
      float key = cell.y * 10.0 + cell.x;
      float since = keysLit - key;
      totalEmissiveRadiance *= keyPower * (abs(key - onlyKey) < 0.5 ? 1.0 : 1.0 - 0.88 * othersOff) * smoothstep(0.0, 1.0, since) * (1.0 + 1.5 * exp(-0.6 * max(since, 0.0)));`);
};

const ramp = (value: number, [from, to]: Span) => THREE.MathUtils.smootherstep(value, from, to);

/** The files keep their own upright axis, so film directions are swapped to match it. */
const local = ([x, y, z]: Point) => new THREE.Vector3(x, z, -y);

const amount = (time: number, { open, close }: { open: Span; close?: Span }) => ramp(time, open) - (close ? ramp(time, close) : 0);

/** A smooth curve through every shot that never swings past one, so the camera cannot drift through a part. */
function plotCamera(shots: Shot[]) {
  const times = shots.map((shot) => shot.at);
  const rows = shots.map(({ eye, look, up, fov, fit, blur, light }) => [...eye, ...look, ...up, fov, fit, blur, light]);
  const slopes = rows.map((row, i) => row.map((value, channel) => {
    if (i === 0 || i === rows.length - 1) return 0;
    const before = times[i] - times[i - 1];
    const after = times[i + 1] - times[i];
    const a = (value - rows[i - 1][channel]) / before;
    const b = (rows[i + 1][channel] - value) / after;
    if (a * b <= 0) return 0;
    const first = 2 * after + before;
    const second = after + 2 * before;
    return (first + second) / (first / a + second / b);
  }));
  const out = rows[0].slice();
  return (time: number) => {
    const last = Math.max(1, times.findIndex((moment) => moment >= time));
    const i = (time >= times[times.length - 1] ? times.length - 1 : last) - 1;
    const length = times[i + 1] - times[i];
    const t = THREE.MathUtils.clamp((time - times[i]) / length, 0, 1);
    const t2 = t * t;
    const t3 = t2 * t;
    for (let c = 0; c < out.length; c++) out[c] = (2 * t3 - 3 * t2 + 1) * rows[i][c] + (t3 - 2 * t2 + t) * length * slopes[i][c] + (3 * t2 - 2 * t3) * rows[i + 1][c] + (t3 - t2) * length * slopes[i + 1][c];
    return out;
  };
}

function Product({ script, section, lens, shadows }: { script: FilmScript; section: HTMLElement; lens: LensState; shadows: boolean }) {
  const files = useGLTF(script.props.map(({ file }) => `/scenes/${file}.glb`), false);
  const scenes = useMemo(() => files.map(({ scene }, index) => {
    const { copy } = script.props[index];
    if (!copy) return scene;
    const own = scene.clone();
    for (const part of own.children) part.name = `${copy}:${part.name}`;
    return own;
  }), [files, script]);
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const root = useRef<THREE.Group>(null);
  const glowLight = useRef<THREE.PointLight>(null);
  const sweepLight = useRef<THREE.PointLight>(null);
  const world = useThree((state) => state.scene);
  const rig = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const sway = useRef({ x: 0, y: 0 });
  const page = useRef<{ cues: { element: HTMLElement; from: number; to: number }[]; labels: { text: HTMLElement; line: SVGLineElement; parts: string[]; width: number }[]; labelsShown: Span }>(null);

  const { parts, shoot, glowing } = useMemo(() => {
    const order = Object.keys(script.layers);
    const late = script.stagger ?? 0;
    const glowing = new Set<THREE.MeshStandardMaterial>();
    const parts = scenes.flatMap((scene) => scene.children).map((object) => {
      const bounds = new THREE.Box3();
      object.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        child.geometry.computeBoundingBox();
        bounds.union(child.geometry.boundingBox);
        if (script.glow?.materials[child.material.name]) {
          glowing.add(child.material);
          // Kept before the first frame can dim it.
          child.material.userData.strength ??= child.material.emissiveIntensity;
        }
        if (script.mirrors?.includes(child.material.name)) child.material.onBeforeCompile = softenGlare;
        if (script.backlight?.materials.includes(child.material.name)) child.material.onBeforeCompile = lightKeys;
      });
      const corners = Array.from({ length: 8 }, (_, n) => new THREE.Vector3(n & 1 ? bounds.max.x : bounds.min.x, n & 2 ? bounds.max.y : bounds.min.y, n & 4 ? bounds.max.z : bounds.min.z));
      const moves = script.moves.filter((move) => move.parts.includes(object.name)).map((move) => {
        const axis = local(move.turn ?? [0, 0, 0]);
        const angle = axis.length();
        return { move, shift: local(move.shift ?? [0, 0, 0]), pivot: local(move.pivot ?? [0, 0, 0]), angle, axis: axis.normalize() };
      });
      const rank = Math.max(0, order.indexOf(object.name));
      const before = rank * late;
      const after = (order.length - 1 - rank) * late;
      const { open: [open, opened], close: [close, closed] } = script.apart;
      const layer: { open: Span; close: Span } = { open: [open + before, opened - after], close: [close + after, closed - before] };
      return { object, corners, layer, home: object.position.clone(), away: local(script.layers[object.name] ?? [0, 0, 0]), moves, spin: script.spin.includes(object.name) ? { angle: 0 } : null };
    });
    return { shoot: plotCamera(script.shots), parts, glowing: [...glowing] };
  }, [scenes, script]);

  useEffect(() => {
    for (const material of glowing) {
      material.emissive.set(script.glow!.materials[material.name]);
      if (!script.glow!.flow || !material.emissiveMap) continue;
      material.emissiveMap.wrapS = THREE.MirroredRepeatWrapping;
      material.emissiveMap.needsUpdate = true;
    }
  }, [glowing, script]);

  useEffect(() => {
    for (const { object } of parts) object.traverse((child) => { child.castShadow = child.receiveShadow = shadows; });
  }, [parts, shadows]);

  useGSAP(() => {
    const film = { time: 0 };
    ScrollTrigger.create({
      trigger: section, start: "top top", end: "bottom bottom", scrub: 1,
      animation: gsap.to(film, { time: 1, ease: "none", paused: true, onUpdate: () => { progress.current = film.time; } }),
    });
    section.dataset.ready = "";
    page.current = {
      cues: [...section.querySelectorAll<HTMLElement>("[data-cue]")].map((element) => {
        const [from, to] = element.dataset.cue!.split(" ").map(Number);
        return { element, from, to };
      }),
      labels: [...section.querySelectorAll<HTMLElement>("[data-label]")].map((text) => ({ text, parts: text.dataset.label!.split(" "), width: text.offsetWidth, line: section.querySelector<SVGLineElement>(`[data-line="${text.dataset.label}"]`)! })),
      labelsShown: script.labels,
    };
    return () => {
      delete section.dataset.ready;
      for (const { element } of page.current?.cues ?? []) element.removeAttribute("style");
      // The loaded model is shared, so it goes back assembled.
      for (const { object, home } of parts) {
        object.position.copy(home);
        object.quaternion.identity();
      }
    };
  }, { dependencies: [section, parts, script] });

  const scratch = useMemo(() => ({ look: new THREE.Vector3(), point: new THREE.Vector3(), side: new THREE.Vector3(), turn: new THREE.Quaternion() }), []);

  useFrame(({ size, pointer }, delta) => {
    if (!page.current || !rig.current) return;
    const time = progress.current;
    const step = Math.min(delta, 0.05);
    const { look, point, side, turn } = scratch;

    const [ex, ey, ez, lx, ly, lz, ux, uy, uz, fov, fit, blur, light] = shoot(time);
    const aspect = size.width / size.height;
    const back = 1 + fit * (Math.max(1, 1.5 / aspect) - 1) * 0.62;
    // On a narrow screen the labels need the left side, so the layers move over.
    const apart = ramp(time, script.apart.open) - ramp(time, script.apart.close);
    look.set(lx - apart * (back - 1) * 0.42, ly * (1 + fit * (back - 1) * 0.7), lz);
    camera.position.set(ex, ey, ez).sub(point.set(lx, ly, lz)).multiplyScalar(back).add(look);
    camera.up.set(ux, uy, uz).normalize();

    // A light handheld drift, and the mouse leans the view while the whole product is in shot.
    const follow = window.matchMedia("(hover: hover)").matches ? fit : 0;
    sway.current.x = THREE.MathUtils.damp(sway.current.x, pointer.x * follow, 3, step);
    sway.current.y = THREE.MathUtils.damp(sway.current.y, pointer.y * follow, 3, step);
    const reach = camera.position.distanceTo(look);
    side.subVectors(look, camera.position).cross(camera.up).normalize();
    camera.position.addScaledVector(side, -sway.current.x * reach * 0.09).addScaledVector(camera.up, -sway.current.y * reach * 0.06);
    camera.lookAt(look);
    camera.fov = fov;
    camera.near = Math.min(0.1, reach * 0.004);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    lens.focus = reach;
    lens.blur = blur;

    // The lights stay behind and above the product as seen from the camera, and lag a little, so reflections slide.
    turn.identity().slerp(camera.quaternion, script.follow ? 1 : 0.7);
    rig.current.quaternion.copy(turn);
    world.environmentRotation.setFromQuaternion(turn);
    world.environmentIntensity = light;
    if (script.follow) rig.current.position.copy(look);
    for (const lamp of rig.current.children) {
      if (!(lamp instanceof THREE.DirectionalLight)) continue;
      lamp.intensity = lamp.userData.power * light;
      lamp.target.position.copy(rig.current.position);
      lamp.target.updateMatrixWorld();
    }

    for (const { object, home, away, layer, moves, spin } of parts) {
      object.position.copy(home).addScaledVector(away, amount(time, layer));
      object.quaternion.identity();
      let still = 1;
      if (spin) {
        for (const { move } of moves) still -= amount(time, move);
        spin.angle -= step * 1.6 * still;
        object.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, spin.angle);
      }
      for (const { move, shift, pivot, angle, axis } of moves) {
        const done = amount(time, move);
        if (done === 0) continue;
        turn.setFromAxisAngle(axis, angle * done);
        object.position.sub(pivot).applyQuaternion(turn).add(pivot).addScaledVector(shift, done);
        object.quaternion.premultiply(turn);
      }
    }
    if (script.backlight) {
      const { keys, during: [first, last], power, only } = script.backlight;
      backlight.keyPower.value = power;
      backlight.onlyKey.value = only.key;
      backlight.othersOff.value = amount(time, only);
      backlight.keysLit.value = THREE.MathUtils.clamp((time - first) / (last - first), 0, 1) * (keys + 8);
    }
    if (script.sweeps && sweepLight.current) {
      const { from, to, during, power } = script.sweeps.find((sweep) => time < sweep.during[1]) ?? script.sweeps[0];
      const passed = THREE.MathUtils.clamp((time - during[0]) / (during[1] - during[0]), 0, 1);
      sweepLight.current.position.set(...from).lerp(point.set(...to), passed);
      sweepLight.current.intensity = Math.sin(passed * Math.PI) * power;
    }
    root.current?.children.forEach((prop, index) => { prop.visible = time >= (script.props[index].from ?? 0); });
    if (script.glow && glowLight.current) {
      const lit = amount(time, script.glow);
      glowLight.current.intensity = lit * script.glow.power;
      for (const material of glowing) {
        material.emissiveIntensity = lit * material.userData.strength;
        if (script.glow.flow && material.emissiveMap) material.emissiveMap.offset.x = (material.emissiveMap.offset.x - step * script.glow.flow) % 2;
      }
    }

    for (const { element, from, to } of page.current.cues) {
      const shown = (from <= 0 ? 1 : THREE.MathUtils.smoothstep(time, from, from + 0.02)) - (to >= 1 ? 0 : THREE.MathUtils.smoothstep(time, to - 0.02, to));
      element.style.opacity = shown.toFixed(3);
      element.style.visibility = shown > 0.01 ? "visible" : "hidden";
      element.style.transform = `translateY(${((time < (from + to) / 2 ? 1 : -1) * (1 - shown) * 1.5).toFixed(2)}rem)`;
    }

    const [from, to] = page.current.labelsShown;
    const legible = THREE.MathUtils.smoothstep(time, from, from + 0.02) * (1 - THREE.MathUtils.smoothstep(time, to - 0.02, to));
    let lowest = 0;
    if (legible > 0) root.current?.updateWorldMatrix(true, true);
    for (const { text, line, parts: names, width } of page.current.labels) {
      text.style.opacity = line.style.opacity = legible.toFixed(3);
      if (legible === 0) continue;
      // The line ends at the left edge of the layer.
      let x = Infinity;
      let y = 0;
      for (const { object, corners } of parts) {
        if (!names.includes(object.name)) continue;
        for (const corner of corners) {
          point.copy(corner).applyMatrix4(object.matrixWorld).project(camera);
          const across = ((point.x + 1) / 2) * size.width;
          if (across < x) { x = across; y = ((1 - point.y) / 2) * size.height; }
        }
      }
      const left = Math.max(20, size.width / 2 - 640);
      const top = Math.max(y, lowest + 30);
      lowest = top;
      text.style.transform = `translate(${left}px, ${top - 12}px)`;
      line.setAttribute("x1", String(left + width + 10));
      line.setAttribute("y1", String(top));
      line.setAttribute("x2", String(Math.max(x - 4, left + width + 14)));
      line.setAttribute("y2", String(y));
    }
  });

  return (
    <>
      {/* Stands the files up, so the axes match the ones the films are written in. */}
      <group ref={root} rotation-x={Math.PI / 2} scale={script.scale}>
        {scenes.map((scene, index) => <group key={index} position={local(script.props[index].at ?? [0, 0, 0])}><primitive object={scene} /></group>)}
      </group>
      {script.glow && <pointLight ref={glowLight} position={script.glow.at} color={script.glow.color} intensity={0} distance={4} />}
      {script.sweeps && <pointLight ref={sweepLight} color="#ffd9b0" intensity={0} distance={5} />}
      <group ref={rig}>
        <directionalLight position={[-3, 5, 4]} userData-power={0.9} color="#fff3e6" castShadow={shadows} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.012}>
          <orthographicCamera attach="shadow-camera" args={[-2.4, 2.4, 2.4, -2.4, 0.5, 14]} />
        </directionalLight>
        <directionalLight position={[5, 3, -5]} userData-power={2.6} color="#ff9a4d" />
        <directionalLight position={[-6, 1.5, -4]} userData-power={1.8} color="#ffb070" />
      </group>
      <Environment resolution={512} frames={1}>
        <color attach="background" args={["#020203"]} />
        <Lightformer form="rect" intensity={1.7} color="#fff1e2" position={[-1, 7, 2]} scale={[8, 1.6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={6} color="#ff9b52" position={[7, 2, -4]} scale={[1.4, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={6} color="#ffb478" position={[-7, 1.5, -3.5]} scale={[1.2, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.4} color="#ffe9d6" position={[-4.5, 1, 7]} scale={[2, 7, 1]} target={[0, 0, 0]} />
        {script.mirrors
          ? STREAKS.map(([x, z, width, power]) => <Lightformer key={`${x} ${z}`} form="rect" intensity={power} color="#ffe2c6" position={[x, 0, z]} rotation={[0, Math.atan2(-x, -z), 0.3]} scale={[width, 16, 1]} />)
          : <Lightformer form="rect" intensity={0.9} color="#a9bfff" position={[5, -1.5, 7]} scale={[4, 5, 1]} target={[0, 0, 0]} />}
        <Lightformer form="rect" intensity={0.38} color="#fff0e0" position={[0, 0.5, 9]} scale={[14, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.8} color="#ffd2a8" position={[0, -6, -2]} scale={[9, 1, 1]} target={[0, 0, 0]} />
        {script.follow && <Lightformer form="rect" intensity={1.15} color="#ffe6cc" position={[0.8, 6.5, -2.6]} scale={[7, 3, 1]} target={[0, 0, 0]} />}
      </Environment>
    </>
  );
}

export default function Film({ section, onTooSlow }: { section: HTMLElement; onTooSlow: () => void }) {
  const [quality, setQuality] = useState(() => (matchMedia("(min-width: 1024px)").matches ? 1 : 0.6));
  const [inView, setInView] = useState(true);
  const lens = useMemo<LensState>(() => ({ focus: 5, blur: 0 }), []);
  const script = FILMS[section.dataset.film as ModelName];

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    watcher.observe(section);
    return () => watcher.disconnect();
  }, [section]);

  return (
    <Canvas aria-hidden="true" shadows="percentage" dpr={[1, 1 + 0.5 * quality]} frameloop={inView ? "always" : "never"} camera={{ far: 40, fov: 28, position: [0, 0, 6] }} gl={{ alpha: false, antialias: false }} eventSource={section} eventPrefix="client" style={{ pointerEvents: "none" }}>
      <color attach="background" args={["#000"]} />
      <PerformanceMonitor flipflops={3} onDecline={({ fps }) => !forced() && (fps < 14 ? onTooSlow() : setQuality((value) => Math.max(0, value - 0.34)))}>
        <Suspense fallback={null}>
          <Product script={script} section={section} lens={lens} shadows={quality > 0.3} />
          <Lens state={lens} taps={quality > 0.8 ? 36 : quality > 0.3 ? 18 : 1} bloom={quality > 0.2} />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  );
}
