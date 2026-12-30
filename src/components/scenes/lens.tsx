"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const vertexShader = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

/** What the camera operator sets on every frame. `blur` 0 keeps everything sharp. */
export type LensState = { focus: number; blur: number };

/** Draws the scene, then spreads every point that is out of focus over a disc, as a wide-open lens does. */
class LensPass extends Pass {
  target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  material: THREE.ShaderMaterial;
  quad: FullScreenQuad;

  constructor(private scene: THREE.Scene, private camera: THREE.PerspectiveCamera, private state: LensState, taps: number) {
    super();
    this.material = new THREE.ShaderMaterial({
      defines: { TAPS: taps },
      uniforms: { tColor: { value: this.target.texture }, tDepth: { value: this.target.depthTexture }, near: { value: 0.1 }, far: { value: 1 }, focus: { value: 1 }, blur: { value: 0 }, aspect: { value: 1 } },
      vertexShader,
      fragmentShader: /* glsl */ `
        uniform sampler2D tColor;
        uniform sampler2D tDepth;
        uniform float near, far, focus, blur, aspect;
        varying vec2 vUv;
        const float WIDEST = 0.016;
        float depthAt(vec2 uv) {
          float depth = texture2D(tDepth, uv).x;
          return near * far / (far - depth * (far - near));
        }
        float spread(float depth) { return min(WIDEST, abs(depth - focus) / depth * blur * 0.03); }
        void main() {
          float depth = depthAt(vUv);
          float own = spread(depth);
          float weight = 0.35;
          vec3 total = min(texture2D(tColor, vUv).rgb, vec3(14.0)) * weight;
          float turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
          if (blur > 0.01) for (int i = 1; i < TAPS; i++) {
            // Closer together near the middle, so a slight blur is smooth too; the outer ones count for more to make up for it.
            float way = float(i) / float(TAPS);
            float radius = WIDEST * way;
            float angle = float(i) * 2.39996 + turn;
            vec2 at = vUv + vec2(cos(angle) / aspect, sin(angle)) * radius;
            float there = depthAt(at);
            // Something sharp in front never picks up blur from behind it.
            float size = there > depth ? min(spread(there), own * 2.0) : spread(there);
            float share = smoothstep(radius - 0.0012, radius + 0.0012, size) * 2.0 * way;
            total += min(texture2D(tColor, at).rgb, vec3(14.0)) * share;
            weight += share;
          }
          gl_FragColor = vec4(total / weight, 1.0);
        }`,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  setSize(width: number, height: number) {
    this.target.setSize(width, height);
    this.material.uniforms.aspect.value = width / height;
  }

  render(renderer: THREE.WebGLRenderer, output: THREE.WebGLRenderTarget) {
    const { near, far, focus, blur } = this.material.uniforms;
    near.value = this.camera.near;
    far.value = this.camera.far;
    focus.value = this.state.focus;
    blur.value = this.state.blur;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(output);
    this.quad.render(renderer);
  }

  dispose() {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}

/** Film tone curve, deep blacks, darker corners and a trace of grain, which also hides banding in the black. */
const grade = {
  uniforms: { tDiffuse: { value: null }, seed: { value: 0 } },
  vertexShader,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float seed;
    varying vec2 vUv;
    void main() {
      gl_FragColor = texture2D(tDiffuse, vUv);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 tone = clamp(gl_FragColor.rgb, 0.0, 1.0);
      tone = mix(tone, tone * tone * (3.0 - 2.0 * tone), 0.35);
      vec2 corner = vUv - 0.5;
      tone *= 1.0 - smoothstep(0.35, 0.95, length(corner) * 1.25) * 0.45;
      float grain = fract(sin(dot(gl_FragCoord.xy + seed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      tone += grain * 0.028 * smoothstep(0.0, 0.12, max(tone.r, max(tone.g, tone.b)));
      gl_FragColor = vec4(max(tone, 0.0), 1.0);
    }`,
};

export function Lens({ state, taps, bloom }: { state: LensState; taps: number; bloom: boolean }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const { composer, film } = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.addPass(new LensPass(scene, camera as THREE.PerspectiveCamera, state, taps));
    if (bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.16, 0.5, 1.8));
    const film = new ShaderPass(grade);
    composer.addPass(film);
    return { composer, film };
  }, [gl, scene, camera, state, taps, bloom]);

  useEffect(() => () => {
    for (const pass of composer.passes) pass.dispose();
    composer.dispose();
  }, [composer]);

  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, viewport.dpr]);

  useFrame(({ clock }, delta) => {
    film.uniforms.seed.value = (clock.elapsedTime * 60) % 97;
    composer.render(delta);
  }, 1);
  return null;
}
