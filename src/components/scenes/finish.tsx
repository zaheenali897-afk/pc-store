"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { Reflector } from "three/addons/objects/Reflector.js";

const vertexShader = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

/** Film tone curve, then a gentle grade: navy in the shadows, clean highlights, a little contrast. */
const grade = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      float cover = clamp(texel.a, 0.0, 1.0);
      gl_FragColor = vec4(texel.rgb / max(cover, 0.001), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 tone = clamp(gl_FragColor.rgb, 0.0, 1.0);
      float light = dot(tone, vec3(0.2126, 0.7152, 0.0722));
      tone = mix(tone, tone * tone * (3.0 - 2.0 * tone), 0.28);
      tone += vec3(-0.004, 0.004, 0.022) * (1.0 - smoothstep(0.0, 0.45, light));
      tone = mix(vec3(light), tone, 1.07);
      gl_FragColor = vec4(clamp(tone, 0.0, 1.0) * cover, cover);
    }`,
};

/** Draws the frame, adds bloom to lit parts only, and grades the result. The page shows through everywhere else. */
export function Finish({ bloom }: { bloom: boolean }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const composer = new EffectComposer(gl, target);
    const glow = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.14, 0.5, 0.85);
    // Picks out coloured light instead of plain brightness, so white studio reflections do not bloom.
    glow.materialHighPassFilter.fragmentShader = glow.materialHighPassFilter.fragmentShader.replace("luminance( texel.xyz )", "max( texel.r, max( texel.g, texel.b ) ) - min( texel.r, min( texel.g, texel.b ) ) * 1.3").replace("65504.0", "3.0");
    composer.addPass(new RenderPass(scene, camera));
    if (bloom) composer.addPass(glow);
    composer.addPass(new ShaderPass(grade));
    return composer;
  }, [gl, scene, camera, bloom]);

  useEffect(() => () => {
    for (const pass of composer.passes) pass.dispose();
    composer.dispose();
  }, [composer]);

  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, viewport.dpr]);

  useFrame((_, delta) => composer.render(delta), 1);
  return null;
}

const mirror = {
  name: "Floor",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: 1 } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vMirror;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vMirror = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 color;
    uniform float strength;
    varying vec4 vMirror;
    varying vec2 vUv;
    void main() {
      vec2 at = vMirror.xy / vMirror.w;
      vec4 image = vec4(0.0);
      // The floor is satin, not a perfect mirror, so the picture is softened a little.
      for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) image += texture2D(tDiffuse, at + vec2(x, y) * vec2(0.0011, 0.0022));
      image /= 25.0;
      float fade = 1.0 - smoothstep(0.25, 1.0, length((vUv - 0.5) * 2.0));
      gl_FragColor = vec4(image.rgb * 0.5 + color, image.a * 0.6 + 0.12) * fade * strength;
    }`,
};

/** A real planar reflection: the scene is drawn a second time from below the floor. */
export function createFloor() {
  const floor = new Reflector(new THREE.PlaneGeometry(1, 1), { shader: mirror, textureWidth: 1024, textureHeight: 640, multisample: 0, color: "#04070f" });
  const material = floor.material as THREE.ShaderMaterial;
  material.transparent = true;
  material.premultipliedAlpha = true;
  material.depthWrite = false;
  floor.rotation.x = -Math.PI / 2;
  floor.visible = false;
  return { floor, strength: material.uniforms.strength as { value: number } };
}
