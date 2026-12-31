import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { clamp01, DROP_X, PLUM, smooth } from "@/lib/story";

/**
 * Procedural serum bottle.
 * To swap in a real model later, replace the meshes inside each part group
 * (bulb / collar / pipette / glass / liquid / label) with nodes from a GLB.
 * The choreography only moves the groups.
 *
 * The liquid is the refracting body; the glass around it is a thin reflective shell.
 */
export type Quality = "high" | "low";

const v2 = (pts: [number, number][]) => pts.map(([x, y]) => new THREE.Vector2(x, y));
/** round every corner of a lathe outline */
function soften(pts: [number, number][], r = 0.06, steps = 6) {
  const p = v2(pts);
  const out: THREE.Vector2[] = [p[0]!];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1]!, p[i]!, p[i + 1]!];
    const k = Math.min(r, a.distanceTo(b) / 2.05, b.distanceTo(c) / 2.05);
    const s = b.clone().add(a.clone().sub(b).setLength(k));
    const e = b.clone().add(c.clone().sub(b).setLength(k));
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      out.push(
        new THREE.Vector2(
          (1 - t) ** 2 * s.x + 2 * (1 - t) * t * b.x + t * t * e.x,
          (1 - t) ** 2 * s.y + 2 * (1 - t) * t * b.y + t * t * e.y,
        ),
      );
    }
  }
  out.push(p[p.length - 1]!);
  return out;
}

const GLASS = soften(
  [
    [0, 0],
    [0.62, 0],
    [0.62, 1.62],
    [0.24, 1.8],
    [0.24, 1.98],
    [0.19, 1.98],
  ],
  0.15,
  10,
);
const LIQUID = soften(
  [
    [0, 0.17],
    [0.555, 0.17],
    [0.555, 1.24],
    [0, 1.24],
  ],
  0.07,
  8,
);
const COLLAR = soften(
  [
    [0, -0.24],
    [0.3, -0.24],
    [0.3, 0.2],
    [0.2, 0.24],
    [0, 0.24],
  ],
  0.03,
  5,
);
const BULB = soften(
  [
    [0, -0.3],
    [0.2, -0.3],
    [0.185, 0.18],
    [0.16, 0.42],
    [0, 0.46],
  ],
  0.12,
  10,
);
const PIPETTE = soften(
  [
    [0, -0.9],
    [0.028, -0.9],
    [0.034, -0.78],
    [0.062, -0.62],
    [0.062, 0.8],
    [0, 0.8],
  ],
  0.02,
  4,
);

/** A shell that is clear face-on and bright at the edges and highlights */
function shellMaterial(tint: string) {
  const m = new THREE.MeshPhysicalMaterial({
    color: tint,
    transparent: true,
    opacity: 0.05,
    roughness: 0.03,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.5,
    depthWrite: false,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `#include <opaque_fragment>
       float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
       gl_FragColor.a = clamp(0.05 + edge * 0.95 + dot(totalSpecular, vec3(0.3)), 0.0, 0.95);`,
    );
  };
  return m;
}

export function dropGeometry(detail = 48) {
  const g = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.75));
  const pos = g.attributes["position"] as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t =
      y > 0 ? (1 - y) ** 0.42 / Math.max(0.0001, Math.sqrt(1 - Math.min(0.9999, y) ** 2)) : 1;
    const taper = y > 0 ? Math.min(1, t * Math.sqrt(1 - y * 0.55)) : 1;
    pos.setX(i, pos.getX(i) * taper);
    pos.setZ(i, pos.getZ(i) * taper);
    if (y > 0) pos.setY(i, y * 1.55);
  }
  g.computeVertexNormals();
  return g;
}

function useLabel() {
  const invalidate = useThree((s) => s.invalidate);
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => {
    let live = true;
    const draw = () => {
      if (!live) return;
      const g = (tex.image as HTMLCanvasElement).getContext("2d") as
        (CanvasRenderingContext2D & { letterSpacing: string }) | null;
      if (!g) return;
      g.clearRect(0, 0, 1024, 1024);
      g.fillStyle = PLUM;
      g.textAlign = "center";
      g.letterSpacing = "-6px";
      g.font = "700 250px 'Ysabeau', sans-serif";
      g.fillText("Velora", 512, 430);
      g.letterSpacing = "0px";
      g.font = "600 70px 'Ysabeau', sans-serif";
      g.fillText("Radiance Serum", 512, 545);
      g.font = "600 50px 'Ysabeau', sans-serif";
      g.fillText("30 ml", 512, 850);
      tex.needsUpdate = true;
      invalidate();
    };
    draw();
    document.fonts
      ?.load("700 250px 'Ysabeau'", "Velora")
      .then(draw)
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [tex, invalidate]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

export function SerumBottle({
  quality = "high",
  getExplode,
  getLift,
  getDrop,
}: {
  quality?: Quality;
  getExplode?: () => number;
  getLift?: () => number;
  getDrop?: () => number;
}) {
  const bulb = useRef<THREE.Group>(null);
  const collar = useRef<THREE.Group>(null);
  const pipette = useRef<THREE.Group>(null);
  const glass = useRef<THREE.Group>(null);
  const liquid = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const drop = useRef<THREE.Mesh>(null);
  const seg = quality === "high" ? 96 : 56;

  const res = useMemo(() => {
    const lathe = (p: THREE.Vector2[]) => new THREE.LatheGeometry(p, seg);
    return {
      glass: lathe(GLASS),
      liquid: lathe(LIQUID),
      collar: lathe(COLLAR),
      bulb: lathe(BULB),
      pipette: lathe(PIPETTE),
      drop: dropGeometry(quality === "high" ? 56 : 32),
      shell: shellMaterial("#fff4ee"),
      serum:
        quality === "high"
          ? new THREE.MeshPhysicalMaterial({
              color: "#fff0e2",
              transmission: 1,
              thickness: 1.25,
              ior: 1.33,
              roughness: 0.02,
              attenuationColor: new THREE.Color("#ff9440"),
              attenuationDistance: 2.1,
              envMapIntensity: 0.9,
            })
          : new THREE.MeshPhysicalMaterial({
              color: "#ff9a62",
              transparent: true,
              opacity: 0.72,
              roughness: 0.05,
              clearcoat: 1,
              envMapIntensity: 1.1,
            }),
      gold: new THREE.MeshStandardMaterial({
        color: "#e8bd8a",
        metalness: 1,
        roughness: 0.17,
        envMapIntensity: 1.15,
      }),
      plum: new THREE.MeshPhysicalMaterial({
        color: "#4a1a3d",
        roughness: 0.38,
        clearcoat: 0.8,
        clearcoatRoughness: 0.22,
        sheen: 0.6,
        sheenColor: new THREE.Color("#ff9db8"),
      }),
      tube: new THREE.MeshPhysicalMaterial({ color: "#ffe3d2", roughness: 0.08, clearcoat: 1 }),
    };
  }, [seg, quality]);
  useEffect(() => () => Object.values(res).forEach((r) => r.dispose()), [res]);
  const labelTex = useLabel();

  useFrame(() => {
    const e = getExplode ? getExplode() : 0;
    const l = getLift ? getLift() : 0;
    // up and clear of the neck first, then across
    const lx = smooth(l, 0.45, 1) * DROP_X;
    const ly = l * 2.35;
    bulb.current?.position.set(lx, 2.5 + ly + e * 1.75, 0);
    collar.current?.position.set(lx, 2.04 + ly + e * 1.3, 0);
    pipette.current?.position.set(lx, 1.22 + ly + e * 0.86, 0);
    if (glass.current) glass.current.position.y = -e * 0.35;
    if (label.current) label.current.position.y = -e * 0.35;
    if (liquid.current) liquid.current.position.y = -e * 2.05;
    const d = getDrop ? getDrop() : 0;
    const m = drop.current;
    if (m) {
      m.visible = d > 0.001 && d < 2;
      if (m.visible) {
        const g = Math.min(d, 1);
        const f = clamp01(d - 1);
        const s = 0.17 * g ** 0.8;
        // hangs, stretches, lets go
        m.scale.set(s, s * (1 + 0.25 * (1 - f)), s);
        m.position.set(lx, 0.3 + ly - s * 1.25 - f * f * 3.1, 0);
      }
    }
  });

  return (
    <group position={[0, -1.4, 0]}>
      <group ref={liquid}>
        <mesh geometry={res.liquid} material={res.serum} />
      </group>
      <group ref={pipette}>
        <mesh geometry={res.pipette} material={res.tube} />
      </group>
      <group ref={glass}>
        <mesh geometry={res.glass} material={res.shell} renderOrder={5} />
      </group>
      <group ref={label}>
        <mesh position={[0, 0.8, 0]} renderOrder={6}>
          <cylinderGeometry args={[0.626, 0.626, 1.12, seg, 1, true, -0.9, 1.8]} />
          <meshStandardMaterial map={labelTex} transparent roughness={0.6} depthWrite={false} />
        </mesh>
      </group>
      <group ref={collar}>
        <mesh geometry={res.collar} material={res.gold} />
        {[-0.17, 0.12].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2} material={res.gold}>
            <torusGeometry args={[0.3, 0.011, 12, seg]} />
          </mesh>
        ))}
      </group>
      <group ref={bulb}>
        <mesh geometry={res.bulb} material={res.plum} />
      </group>
      <mesh ref={drop} geometry={res.drop} material={res.serum} visible={false} />
    </group>
  );
}
