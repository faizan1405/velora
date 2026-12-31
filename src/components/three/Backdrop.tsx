import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { WORDS, WORLDS, S, mouse } from "@/lib/story";

/** Shared by the backdrop and by the pool, which dissolves into it at the horizon */
export const sky: Record<string, THREE.IUniform> = {
  uA: { value: new THREE.Color() },
  uB: { value: new THREE.Color() },
  tA: { value: null },
  tB: { value: null },
  rA: { value: new THREE.Vector4(0.5, 0.5, 1, 1) },
  rB: { value: new THREE.Vector4(0.5, 0.5, 1, 1) },
  uMix: { value: 0 },
  uWob: { value: 0 },
  uTime: { value: 0 },
  uAspect: { value: 1 },
  uInk: { value: 1 },
};
export const skyGLSL = /* glsl */ `
  uniform vec3 uA; uniform vec3 uB;
  uniform sampler2D tA; uniform sampler2D tB;
  uniform vec4 rA; uniform vec4 rB;
  uniform float uMix; uniform float uWob; uniform float uTime; uniform float uAspect; uniform float uInk;
  float skyWord(sampler2D t, vec4 r, vec2 uv) {
    vec2 q = (uv - r.xy) / r.zw + 0.5;
    vec2 e = step(vec2(0.0), q) * step(q, vec2(1.0));
    return texture2D(t, q).a * e.x * e.y;
  }
  vec3 skyColor(vec2 uv) {
    vec2 p = uv - 0.5; p.x *= uAspect;
    vec3 c = mix(uA, uB, smoothstep(1.02, 0.12, uv.y));
    // soft light behind the product
    c += (uB - uA) * 0.45 * exp(-dot(p, p) * 3.2);
    vec2 w = uv;
    w.x += sin(uv.y * 16.0 + uTime * 1.3) * 0.006 * uWob;
    w.y += sin(uv.x * 13.0 - uTime * 1.1) * 0.012 * uWob;
    float a = skyWord(tA, rA, w) * (1.0 - smoothstep(0.1, 0.5, uMix));
    float b = skyWord(tB, rB, w) * smoothstep(0.5, 0.9, uMix);
    return mix(c, vec3(1.0), max(a, b) * uInk);
  }
`;
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }
`;
const fragmentShader = /* glsl */ `
  ${skyGLSL}
  varying vec2 vUv;
  void main() {
    gl_FragColor = vec4(skyColor(vUv), 1.0);
    #include <colorspace_fragment>
  }
`;

type Word = { tex: THREE.CanvasTexture; aspect: number };
function drawWord(text: string): Word {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const font = "700 620px 'Ysabeau', sans-serif";
  g.font = font;
  (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "-22px";
  const m = g.measureText(text || " ");
  const w = Math.max(4, Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + 12);
  const h = Math.max(4, Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 12);
  c.width = w;
  c.height = h;
  g.font = font;
  (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "-22px";
  g.fillStyle = "#fff";
  g.fillText(text, 6 + m.actualBoundingBoxLeft, 6 + m.actualBoundingBoxAscent);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return { tex, aspect: w / h };
}

/** Colour, light and giant type, drawn full screen inside the scene. */
export function Backdrop({ fixed }: { fixed?: number }) {
  const invalidate = useThree((s) => s.invalidate);
  const { words, mat, geo, tmp } = useMemo(() => {
    const blank = drawWord("");
    return {
      words: { list: fixed === undefined ? WORDS.map((w) => drawWord(w)) : [blank] },
      geo: new THREE.PlaneGeometry(2, 2),
      mat: new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: fixed === undefined ? sky : THREE.UniformsUtils.clone(sky),
      }),
      tmp: {
        a: WORLDS.map((w) => new THREE.Color(w.a)),
        b: WORLDS.map((w) => new THREE.Color(w.b)),
      },
    };
  }, [fixed]);

  // redraw once the display face has arrived
  useEffect(() => {
    if (fixed !== undefined || !document.fonts) return;
    let live = true;
    document.fonts
      .load("700 620px 'Ysabeau'", "Velora 0123456789%×")
      .then(() => {
        if (!live) return;
        words.list.forEach((w) => w.tex.dispose());
        words.list = WORDS.map((w) => drawWord(w));
        invalidate();
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [fixed, words, invalidate]);

  useFrame(({ clock, size }) => {
    const u = mat.uniforms as Record<string, THREE.IUniform>;
    const world = fixed ?? S.world;
    const i = Math.min(WORLDS.length - 2, Math.floor(world));
    u["uA"]!.value.copy(tmp.a[i]!).lerp(tmp.a[i + 1]!, world - i);
    u["uB"]!.value.copy(tmp.b[i]!).lerp(tmp.b[i + 1]!, world - i);
    u["uTime"]!.value = clock.elapsedTime;
    const s = size.width / size.height;
    u["uAspect"]!.value = s;
    if (fixed !== undefined) {
      u["uInk"]!.value = 0;
      u["tA"]!.value = u["tB"]!.value = words.list[0]!.tex;
      return;
    }
    const k = Math.min(words.list.length - 1, Math.floor(S.word));
    const n = Math.min(words.list.length - 1, k + 1);
    const f = S.word - k;
    const tall = s < 0.8;
    const place = (idx: number, v: THREE.Vector4, dy: number) => {
      const { aspect } = words.list[idx]!;
      const name = idx === 0;
      const w = Math.min(
        name ? 0.95 : tall ? 0.86 : 0.62,
        ((name ? 0.62 : tall ? 0.34 : 0.66) * aspect) / s,
      );
      v.set(
        (name || tall ? 0.5 : 0.62) + mouse.sx * -0.008,
        (name ? (tall ? 0.7 : 0.58) : tall ? 0.64 : 0.53) + dy + mouse.sy * -0.008,
        w,
        (w * s) / aspect,
      );
    };
    place(k, u["rA"]!.value, f * 0.28);
    place(n, u["rB"]!.value, (1 - f) * -0.28);
    u["tA"]!.value = words.list[k]!.tex;
    u["tB"]!.value = words.list[n]!.tex;
    u["uMix"]!.value = f;
    u["uWob"]!.value = 0.12 + S.wob + Math.sin(f * Math.PI) * 1.6;
    u["uInk"]!.value = S.intro * S.ink * 0.96;
  });

  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={-1000} />;
}
