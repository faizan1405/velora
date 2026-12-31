import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { LAND_X, S, WORLDS, mouse, smooth } from "@/lib/story";
import { sky, skyGLSL } from "./Backdrop";
import type { Quality } from "./SerumBottle";

const liquids = WORLDS.map((w) => new THREE.Color(w.liquid));
function worldColor(list: THREE.Color[], out: THREE.Color) {
  const i = Math.min(list.length - 2, Math.floor(S.world));
  return out.copy(list[i]!).lerp(list[i + 1]!, S.world - i);
}

/* ---------------- The pool the bottle floats over ---------------- */
export function Pool({ quality }: { quality: Quality }) {
  const mesh = useRef<THREE.Mesh>(null);
  const { mat, uniforms, geo } = useMemo(() => {
    const uniforms = {
      uT: { value: 0 },
      uR: { value: 0 },
      uL: { value: LAND_X },
      uBot: { value: 0 },
      uGlow: { value: 0 },
    };
    const mat = new THREE.MeshPhysicalMaterial({
      roughness: 0.32,
      clearcoat: 1,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.85,
    });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms, sky);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uT; uniform float uR; uniform float uL; uniform float uBot; varying float vDist; varying vec4 vClip; varying vec2 vSlope; varying vec2 vPos; float wave(vec2 p) {
            float r = length(p - vec2(uL, 0.0));
            float rb = length(p - vec2(uBot, 0.0));
            float calm = sin(p.x * 0.9 + uT * 0.5) * 0.02 + sin(p.y * 1.3 - uT * 0.6 + p.x * 0.4) * 0.022;
            float front = uR * 11.0;
            float ring = sin((r - front) * 5.2) * exp(-abs(r - front + 0.9) * 0.62) * exp(-r * 0.12) * (1.0 - uR) * 0.27;
            float idle = sin(rb * 5.0 - uT * 1.7) * exp(-rb * 0.75) * 0.022;
            return calm + idle + ring * step(0.0005, uR);
          }`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          `
          float h0 = wave(position.xy);
          float hx = wave(position.xy + vec2(0.03, 0.0));
          float hy = wave(position.xy + vec2(0.0, 0.03));
          vSlope = vec2(hx - h0, hy - h0) / 0.03;
          vec3 objectNormal = normalize(vec3(-vSlope, 1.0));`,
        )
        .replace(
          "#include <begin_vertex>",
          "vec3 transformed = vec3(position.xy, h0); vDist = length(position.xy); vPos = position.xy;",
        )
        .replace("#include <project_vertex>", "#include <project_vertex>\nvClip = gl_Position;");
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>\n${skyGLSL}\nuniform float uGlow; uniform float uBot; uniform float uT; varying vec2 vPos; varying float vDist; varying vec4 vClip; varying vec2 vSlope;`,
        )
        .replace(
          "#include <colorspace_fragment>",
          `// a soft shadow, and amber light thrown through the serum
           vec2 gp = vPos - vec2(uBot, 0.0);
           float sh = exp(-dot(gp, gp) * 2.6) * uGlow;
           vec2 cp = (gp - vec2(0.75, -0.42)) * vec2(0.85, 1.5);
           float ca = exp(-dot(cp, cp) * 2.2) * (0.75 + 0.35 * sin(cp.x * 9.0 + sin(cp.y * 7.0 + uT) * 1.4)) * uGlow;
           gl_FragColor.rgb *= 1.0 - sh * 0.34;
           gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.62, 0.2), clamp(ca * 0.55, 0.0, 0.7));
           vec2 suv = vClip.xy / vClip.w * 0.5 + 0.5;
           gl_FragColor.rgb = mix(gl_FragColor.rgb, skyColor(suv + vSlope * 0.05), smoothstep(1.6, 9.5, vDist));
           #include <colorspace_fragment>`,
        );
    };
    // rings are dense near the centre and coarse at the horizon
    const n = quality === "high" ? 190 : 110;
    const geo = new THREE.PlaneGeometry(2, 2, n, n);
    const p = geo.attributes["position"] as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const [x, y] = [p.getX(i), p.getY(i)];
      p.setXY(i, Math.sign(x) * Math.abs(x) ** 1.7 * 17, Math.sign(y) * Math.abs(y) ** 1.7 * 17);
    }
    return { mat, uniforms, geo };
  }, [quality]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame(({ clock, camera }) => {
    const m = mesh.current;
    if (!m) return;
    m.position.y = S.poolY;
    m.visible = camera.position.y > S.poolY - 0.5 && camera.position.y < S.poolY + 14;
    uniforms.uT.value = clock.elapsedTime;
    uniforms.uR.value = S.ripple;
    uniforms.uBot.value = S.bX;
    uniforms.uGlow.value = Math.max(0, 1 - Math.abs(S.bY - S.bScale * 1.4 - S.poolY - 0.3) / 1.4);
    worldColor(liquids, mat.color);
  });
  return <mesh ref={mesh} geometry={geo} material={mat} rotation-x={-Math.PI / 2} />;
}

/* ---------------- One liquid body and 30 beads that regroup for each active ---------------- */
const N = 30;
type Bead = { p: THREE.Vector3; s: number };
const fib = (i: number, n: number) => {
  const y = 1 - (2 * (i + 0.5)) / n;
  const a = i * 2.39996;
  const r = Math.sqrt(1 - y * y);
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
};
const FORMS: Bead[][] = [
  // vitamin C: a burst of spray
  Array.from({ length: N }, (_, i) => ({
    p: fib(i, N).multiplyScalar(1.5 + ((i * 7) % 10) * 0.1),
    s: 0.05 + ((i * 13) % 11) * 0.017,
  })),
  // niacinamide: its six-sided ring, one arm and a halo
  Array.from({ length: N }, (_, i) => {
    if (i < 6) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      return { p: new THREE.Vector3(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0), s: 0.3 };
    }
    if (i < 24) {
      const k = i - 6;
      const e = Math.floor(k / 3);
      const t = ((k % 3) + 1) / 4;
      const at = (j: number) => {
        const a = (j / 6) * Math.PI * 2 + Math.PI / 6;
        return new THREE.Vector3(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0);
      };
      return { p: at(e).lerp(at(e + 1), t), s: 0.08 };
    }
    const k = i - 24;
    const a = Math.PI / 6;
    return {
      p: new THREE.Vector3(
        Math.cos(a) * (1.62 + 0.3 + k * 0.14),
        Math.sin(a) * (1.62 + 0.3 + k * 0.14),
        0,
      ),
      s: k === 5 ? 0.24 : 0.07,
    };
  }),
  // hyaluronic complex: one long chain in three weights
  Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    const a = t * Math.PI * 4.4;
    return {
      p: new THREE.Vector3(Math.cos(a) * 1.75, (t - 0.5) * 2.9, Math.sin(a) * 1.75),
      s: [0.3, 0.17, 0.09][i % 3]!,
    };
  }),
  // peptides: a double strand
  Array.from({ length: N }, (_, i) => {
    const k = Math.floor(i / 2);
    const t = k / (N / 2 - 1);
    const a = t * Math.PI * 2.6 + (i % 2) * Math.PI;
    return {
      p: new THREE.Vector3(Math.cos(a) * 1.45, (t - 0.5) * 3.6, Math.sin(a) * 1.45),
      s: 0.17,
    };
  }),
];

export function Actives({ quality }: { quality: Quality }) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const beads = useRef<THREE.InstancedMesh>(null);
  const { bodyMat, beadMat, uT, o, a, b, tint } = useMemo(() => {
    const uT = { value: 0 };
    const make = () =>
      quality === "high"
        ? new THREE.MeshPhysicalMaterial({
            transmission: 1,
            thickness: 1.6,
            ior: 1.3,
            roughness: 0.03,
            attenuationDistance: 3.6,
            envMapIntensity: 0.95,
          })
        : new THREE.MeshPhysicalMaterial({
            transparent: true,
            opacity: 0.7,
            roughness: 0.05,
            clearcoat: 1,
          });
    const bodyMat = make();
    bodyMat.onBeforeCompile = (s) => {
      s.uniforms["uT"] = uT;
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uT;
          float bulge(vec3 p) { return sin(p.x * 2.3 + uT * 0.9) * 0.075 + sin(p.y * 2.9 - uT * 1.1 + p.x) * 0.07 + sin(p.z * 2.6 + uT * 0.7 + p.y * 1.4) * 0.07; }`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          `
          float d0 = bulge(position); float ep = 0.02;
          vec3 grad = vec3(bulge(position + vec3(ep,0.,0.)) - d0, bulge(position + vec3(0.,ep,0.)) - d0, bulge(position + vec3(0.,0.,ep)) - d0) / ep;
          vec3 objectNormal = normalize(normal - (grad - normal * dot(grad, normal)));`,
        )
        .replace("#include <begin_vertex>", "vec3 transformed = position + normal * d0;");
    };
    const beadMat = make();
    if (quality === "high") beadMat.thickness = 0.4;
    return {
      bodyMat,
      beadMat,
      uT,
      o: new THREE.Object3D(),
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      tint: new THREE.Color(),
    };
  }, [quality]);
  useEffect(
    () => () => {
      bodyMat.dispose();
      beadMat.dispose();
    },
    [bodyMat, beadMat],
  );

  useFrame(({ clock, size }) => {
    const r = root.current;
    const m = beads.current;
    if (!r || !m || !body.current) return;
    r.visible = S.body > 0.002;
    if (!r.visible) return;
    const t = clock.elapsedTime;
    uT.value = t;
    const tall = size.width < size.height;
    r.position.set(
      (tall ? 0 : 1.02) + mouse.sx * 0.08,
      -12 + (tall ? 0.72 : 0.08) + mouse.sy * 0.05,
      0,
    );
    r.scale.setScalar((tall ? 0.56 : 1) * (0.2 + 0.8 * S.body));
    worldColor(liquids, tint);
    for (const mat of [bodyMat, beadMat]) {
      if (quality === "high") {
        mat.attenuationColor.copy(tint);
        mat.color
          .copy(tint)
          .lerp(o.userData["w"] ?? (o.userData["w"] = new THREE.Color("#ffffff")), 0.86);
      } else mat.color.copy(tint);
    }
    body.current.rotation.set(t * 0.12, t * 0.16 + S.orbit, 0);
    const squeeze = 1 + Math.sin((S.form % 1) * Math.PI) * 0.16;
    body.current.scale.set(1.02 * squeeze, 1.02 / squeeze, 1.02);

    const i0 = Math.min(FORMS.length - 1, Math.floor(S.form));
    const i1 = Math.min(FORMS.length - 1, i0 + 1);
    const f = S.form - i0;
    m.rotation.set(0.24 + Math.sin(t * 0.3) * 0.08, S.orbit * 1.4 + t * 0.12, 0.12);
    for (let i = 0; i < N; i++) {
      const A = FORMS[i0]![i]!;
      const B = FORMS[i1]![i]!;
      const k = smooth(f, (i / N) * 0.45, 0.55 + (i / N) * 0.45);
      a.copy(A.p).lerp(b.copy(B.p), k);
      a.multiplyScalar(1 + Math.sin(k * Math.PI) * 0.22 + (1 - S.body) * 1.6);
      o.position.set(a.x, a.y + Math.sin(t * 0.8 + i) * 0.03, a.z);
      o.scale.setScalar(A.s + (B.s - A.s) * k);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={root}>
      <mesh ref={body} material={bodyMat}>
        <icosahedronGeometry args={[1, quality === "high" ? 24 : 14]} />
      </mesh>
      <instancedMesh
        ref={beads}
        args={[undefined, undefined, N]}
        material={beadMat}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 28, 20]} />
      </instancedMesh>
    </group>
  );
}
