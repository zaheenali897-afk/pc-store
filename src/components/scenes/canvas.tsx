"use client";

import { Environment, Lightformer, PerformanceMonitor, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createFloor, Finish } from "@/components/scenes/finish";
import { PARTS } from "@/components/scenes/parts";
import { SEQUENCES, type PartState } from "@/components/scenes/sequences";
import type { ModelName } from "@/lib/settings";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const FIELD_OF_VIEW = 28;
const DISTANCE = 10;
const VIEW_HEIGHT = 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
const WIDE = 1024;
const HINGE = new THREE.Vector3(1, 0, 0);
/** One slow turn of the opening product, in seconds, and the angle it starts from, which matches the still picture. */
const TURN = 26;
const FIRST_ANGLE = -0.49;

/** side: -1 puts the product in the left column, 1 in the right. */
export type SceneElement = { model: ModelName; element: HTMLElement; side: -1 | 1 };

function Model({ model, element, side: column, stage, shadows, reflections }: SceneElement & { stage: HTMLElement; shadows: boolean; reflections: boolean }) {
  const { scene } = useGLTF(`/scenes/${model}.glb`, false);
  const sequence = SEQUENCES[model];
  const place = useRef<THREE.Group>(null);
  const lean = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const labels = useRef<{ box: HTMLElement; line: SVGLineElement; width: number }[]>([]);
  const trigger = useRef<ScrollTrigger>(null);
  const mirror = useMemo(() => createFloor(), []);
  const spin = useRef(0);
  const sway = useRef({ x: 0, y: 0 });
  // The first product also opens the page, standing beside the headline.
  const hero = useMemo(() => stage.querySelector<HTMLElement>(`[data-hero="${model}"]`), [stage, model]);

  const rig = useMemo(() => {
    const states = new Map<string, PartState>();
    const parts = scene.children.map((object) => {
      const [x, y, z] = object.userData.explode as [number, number, number];
      const state = { open: 0, tip: 0 };
      states.set(object.name, state);
      const bounds = new THREE.Box3();
      object.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        child.geometry.computeBoundingBox();
        bounds.union(child.geometry.boundingBox);
      });
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => new THREE.Vector3(n & 1 ? bounds.max.x : bounds.min.x, n & 2 ? bounds.max.y : bounds.min.y, n & 4 ? bounds.max.z : bounds.min.z));
      // The files keep Blender's upright axis, so it is swapped here.
      return { object, state, corners, home: object.position.clone(), away: new THREE.Vector3(x, z, -y), anchor: bounds.getCenter(new THREE.Vector3()) };
    });
    const pose = { ...sequence.start };
    const timeline = gsap.timeline({ paused: true });
    sequence.play(timeline, pose, (...names) => names.map((name) => states.get(name)!));
    // Fills the whole distance, so progress 1 is the end of the section.
    timeline.set({}, {}, 1);
    const named = PARTS[model].map((label) => parts.find((part) => part.object.name === label.mesh)!);
    return { parts, pose, timeline, named, fans: parts.filter((part) => part.object.name.startsWith("fan")) };
  }, [scene, sequence, model]);

  useEffect(() => () => {
    mirror.floor.dispose();
    mirror.floor.geometry.dispose();
  }, [mirror]);

  useEffect(() => {
    scene.traverse((object) => { object.castShadow = object.receiveShadow = shadows; });
  }, [scene, shadows]);

  useGSAP(() => {
    trigger.current = ScrollTrigger.create({ trigger: element, start: "top top", end: "bottom bottom", animation: rig.timeline, scrub: 0.7 });
    // The labels have no width until the section is marked ready.
    element.dataset.ready = "";
    if (hero) hero.dataset.ready = "";
    labels.current = [...element.querySelectorAll<HTMLElement>("[data-label]")].map((box) => ({
      box,
      width: box.offsetWidth,
      line: element.querySelector<SVGLineElement>(`[data-line="${box.dataset.label}"]`)!,
    }));
    return () => {
      delete element.dataset.ready;
      delete hero?.dataset.ready;
      // The loaded model is kept for the next visit, so it goes back assembled.
      for (const { object, home } of rig.parts) {
        object.position.copy(home);
        object.rotation.set(0, 0, 0);
      }
    };
  }, { dependencies: [element, hero, rig] });

  const point = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ size, camera, pointer }, delta) => {
    const scroll = trigger.current;
    if (!scroll || !place.current || !lean.current || !turn.current) return;
    const { pose } = rig;
    const step = Math.min(delta, 0.05);

    // Outside its own section the model travels with the page, like the text beside it.
    const top = stage.offsetTop;
    const y = THREE.MathUtils.clamp(window.scrollY, top, top + stage.offsetHeight - size.height);
    const opening = hero !== null && y < top + hero.offsetHeight;
    const travel = opening ? (top - y) / size.height : y < scroll.start ? (scroll.start - y) / size.height : y > scroll.end ? (scroll.end - y) / size.height : 0;
    place.current.visible = Math.abs(travel) < 1.1;
    mirror.floor.visible = place.current.visible && reflections;
    if (!place.current.visible) return;

    const wide = size.width >= WIDE;
    const viewWidth = (VIEW_HEIGHT * size.width) / size.height;
    const fit = wide ? Math.min(1.12, viewWidth / 7.4) : Math.min(1, viewWidth / 4.1);
    const zoom = opening ? (wide ? 1 : 0.95) : pose.zoom;
    if (opening) place.current.position.set(wide ? viewWidth * 0.21 : 0, VIEW_HEIGHT * (wide ? 0.05 : 0.25) - travel * VIEW_HEIGHT, 0);
    else place.current.position.set((wide ? column * viewWidth * 0.19 : 0) + pose.x * fit, (wide ? 0 : VIEW_HEIGHT * 0.16) + pose.y * fit - travel * VIEW_HEIGHT, 0);
    place.current.scale.setScalar(fit * zoom);

    // The opening product turns all the way round, slowest while it faces the visitor, and leans clearly towards the mouse.
    spin.current += (step * Math.PI * 2) / TURN;
    const yaw = opening ? FIRST_ANGLE + spin.current - 0.6 * Math.sin(spin.current) : pose.yaw;
    const follow = window.matchMedia("(hover: hover)").matches ? (opening ? 3 : 1) : 0;
    sway.current.x = THREE.MathUtils.damp(sway.current.x, pointer.x * 0.1 * follow, 5, step);
    sway.current.y = THREE.MathUtils.damp(sway.current.y, pointer.y * 0.06 * follow, 5, step);
    lean.current.rotation.set((opening ? 0.1 : pose.pitch) - sway.current.y, 0, opening ? 0 : pose.roll);
    turn.current.rotation.y = yaw + sway.current.x;

    for (const { object, state, home, away } of rig.parts) {
      // Tips around the model's own centre line, not the middle of the part.
      object.position.copy(home).applyAxisAngle(HINGE, state.tip).addScaledVector(away, state.open);
      object.rotation.x = state.tip;
    }
    for (const { object } of rig.fans) object.rotation.y -= step * 2.4;

    // Labels stand outside the model, in two columns or two rows, and never cover each other.
    place.current.updateWorldMatrix(true, true);
    const toScreen = (from: THREE.Vector3, object: THREE.Object3D) => {
      point.copy(from).applyMatrix4(object.matrixWorld).project(camera);
      return { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height };
    };
    let lowest = Infinity;
    for (const { object, corners } of rig.parts) for (const corner of corners) lowest = Math.min(lowest, point.copy(corner).applyMatrix4(object.matrixWorld).y);
    mirror.floor.position.set(place.current.position.x, lowest - 0.05, 0);
    mirror.floor.scale.set(viewWidth * 0.95, 7, 1);
    // The floor drops out of the picture while the view is close to the parts.
    mirror.strength.value = THREE.MathUtils.clamp(((opening ? 1.5 : 1.35) - zoom) / 0.3, 0, 1);

    const shown = !opening && travel === 0 && zoom < 1.1;
    const edges = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const { object, corners } of shown ? rig.parts : []) {
      for (const corner of corners) {
        const { x, y } = toScreen(corner, object);
        edges.left = Math.min(edges.left, x);
        edges.right = Math.max(edges.right, x);
        edges.top = Math.min(edges.top, y);
        edges.bottom = Math.max(edges.bottom, y);
      }
    }
    const rows = sequence.labels === "rows";
    const used = { "-1": -Infinity, "1": -Infinity };
    const placed = rig.named
      .map((part, index) => ({ label: labels.current[index], side: PARTS[model][index].side, open: part.state.open, ...toScreen(part.anchor, part.object) }))
      .sort((a, b) => (rows ? a.x - b.x : a.y - b.y));
    for (const { label, side, open, ...anchor } of placed) {
      const visible = shown && open > 0.3 && open < 1.5;
      label.box.style.opacity = label.line.style.opacity = visible ? "1" : "0";
      if (!visible) continue;
      let x: number;
      let y: number;
      if (rows) {
        x = Math.max(anchor.x - label.width / 2, used[side] + 20, wide && column > 0 ? size.width * 0.37 : 14);
        y = side === 1 ? Math.min(edges.bottom + 26, size.height - 40) : Math.max(edges.top - 50, 84);
        used[side] = x + label.width;
        label.line.setAttribute("x1", String(x + label.width / 2));
        label.line.setAttribute("y1", String(side === 1 ? y - 3 : y + 27));
      } else {
        x = side === 1 ? Math.min(edges.right + 34, size.width * (wide && column < 0 ? 0.6 : 1) - label.width - 14) : Math.max(edges.left - 34 - label.width, wide && column > 0 ? size.width * 0.37 : 14);
        y = Math.max(anchor.y - 12, used[side] + 32, 84);
        used[side] = y;
        label.line.setAttribute("x1", String(side === 1 ? x - 8 : x + label.width + 8));
        label.line.setAttribute("y1", String(y + 13));
      }
      label.box.style.transform = `translate(${x}px, ${y}px)`;
      label.line.setAttribute("x2", String(anchor.x));
      label.line.setAttribute("y2", String(anchor.y));
    }
  });

  return (
    <>
      <primitive object={mirror.floor} />
      <group ref={place}>
        <group ref={lean} rotation-x={sequence.start.pitch}>
          <group ref={turn} rotation-y={sequence.start.yaw}>
            <group rotation-x={sequence.stand} scale={sequence.scale}>
              <primitive object={scene} />
            </group>
          </group>
        </group>
      </group>
    </>
  );
}

/** The one opening moment: the studio lights come up when the first model is ready. */
function Lights({ shadows }: { shadows: boolean }) {
  const key = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((state) => state.scene);

  useGSAP(() => {
    gsap.from(key.current, { intensity: 0, duration: 2.2, ease: "power2.out" });
    gsap.fromTo(scene, { environmentIntensity: 0.12 }, { environmentIntensity: 1.1, duration: 1.8, ease: "power2.inOut" });
  });

  return (
    <>
      <directionalLight ref={key} position={[4, 7, 7]} intensity={3.4} color="#dbe8ff" castShadow={shadows} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-3.4, 3.4, 3.4, -3.4, 1, 20]} />
      </directionalLight>
      <directionalLight position={[-7, 1, 3]} intensity={1.3} color="#3f8dff" />
      <directionalLight position={[7, 0.5, 2.5]} intensity={1.1} color="#8f52ff" />
      <directionalLight position={[2, 3, -7]} intensity={0.9} color="#8fa0ff" />
      <Environment resolution={512} frames={1}>
        <color attach="background" args={["#131a2c"]} />
        <Lightformer form="rect" intensity={6.5} position={[0, 6, 2]} scale={[9, 2.6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4.6} color="#a883ff" position={[6, 1, 3]} scale={[2, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={8} color="#8fc0ff" position={[-6, 0.5, 3]} scale={[2.2, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.6} color="#a9c4ff" position={[-7, 1, -1.5]} scale={[5, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2} color="#b094ff" position={[7, 1, -2]} scale={[5, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={7} color="#e9efff" position={[-1.5, 2.5, 8]} scale={[8, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.7} color="#7f8bff" position={[3, -1, 9]} scale={[9, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.4} color="#b9c6ff" position={[0, 5, -7]} scale={[12, 5, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}

export default function SceneCanvas({ scenes, stage, onTooSlow }: { scenes: SceneElement[]; stage: HTMLElement; onTooSlow: () => void }) {
  const [quality, setQuality] = useState(1);
  const [inView, setInView] = useState(true);
  const [near, setNear] = useState<ModelName[]>([scenes[0].model]);

  useEffect(() => {
    const visible = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    visible.observe(stage);
    // Fetches each model about one screen before it is needed.
    const approaching = new IntersectionObserver((entries) => {
      const arrived = scenes.filter(({ element }) => entries.some((entry) => entry.isIntersecting && entry.target === element));
      if (arrived.length) setNear((current) => [...new Set([...current, ...arrived.map(({ model }) => model)])]);
    }, { rootMargin: "120% 0px" });
    for (const { element } of scenes) approaching.observe(element);
    return () => { visible.disconnect(); approaching.disconnect(); };
  }, [scenes, stage]);

  const shadows = quality > 0.6;

  return (
    <Canvas
      aria-hidden="true"
      shadows="percentage"
      dpr={[1, 1 + 0.75 * quality]}
      frameloop={inView ? "always" : "never"}
      camera={{ position: [0, 0, DISTANCE], fov: FIELD_OF_VIEW }}
      eventSource={stage}
      eventPrefix="client"
      style={{ pointerEvents: "none" }}
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={({ fps }) => (fps < 14 ? onTooSlow() : setQuality((value) => Math.max(0, value - 0.34)))}
      >
        {scenes.filter(({ model }) => near.includes(model)).map((scene, index) => (
          <Suspense key={scene.model} fallback={null}>
            <Model {...scene} stage={stage} shadows={shadows} reflections={quality > 0.6} />
            {index === 0 && <Lights shadows={shadows} />}
            {index === 0 && <Finish bloom={quality > 0.3} />}
          </Suspense>
        ))}
      </PerformanceMonitor>
    </Canvas>
  );
}
