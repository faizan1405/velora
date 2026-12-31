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

// thick-walled bottle: outside, inside, and the solid base between them
const GLASS = soften(
  [
    [0, 0],
    [0.62, 0],
    [0.62, 1.6],
    [0.27, 1.79],
    [0.25, 1.98],
    [0.2, 1.98],
  ],
  0.15,
  12,
);
const INNER = soften(
  [
    [0, 0.2],
    [0.545, 0.2],
    [0.545, 1.55],
    [0.21, 1.74],
    [0.2, 1.98],
  ],
  0.12,
  10,
);
const BASE = soften(
  [
    [0, 0.012],
    [0.6, 0.012],
    [0.606, 0.13],
    [0.535, 0.2],
    [0.3, 0.17],
    [0, 0.165],
  ],
  0.06,
  8,
);
// the surface climbs a little where it touches the glass
const LIQUID = soften(
  [
    [0, 0.21],
    [0.537, 0.21],
    [0.537, 1.27],
    [0.515, 1.236],
    [0.4, 1.225],
    [0, 1.225],
  ],
  0.05,
  8,
);
const COLLAR = soften(
  [
    [0, -0.25],
    [0.3, -0.25],
    [0.3, 0.21],
    [0.215, 0.245],
    [0, 0.245],
  ],
  0.022,
  6,
);
const BULB = soften(
  [
    [0, -0.3],
    [0.212, -0.3],
    [0.205, -0.2],
    [0.176, -0.1],
    [0.172, 0.24],
    [0.15, 0.46],
    [0, 0.5],
  ],
  0.11,
  12,
);
const PIPETTE = soften(
  [
    [0, -0.92],
    [0.02, -0.92],
    [0.026, -0.8],
    [0.058, -0.62],
    [0.058, 0.8],
    [0, 0.8],
  ],
  0.02,
  5,
);

/** x, y, z, radius of the few air bubbles caught in the serum */
const BUBBLES: [number, number, number, number][] = Array.from({ length: 16 }, (_, i) => {
  const a = i * 2.4;
  const d = 0.12 + ((i * 37) % 11) * 0.033;
  return [
    Math.cos(a) * d,
    0.34 + ((i * 53) % 17) * 0.052,
    Math.sin(a) * d,
    0.007 + ((i * 29) % 7) * 0.0024,
  ];
});

/** A shell that is clear face-on and bright at the edges and highlights */
function shellMaterial(tint: string, power: number, rim: number) {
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
       float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), ${power.toFixed(1)});
       // real glass darkens just inside its bright rim
       gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.86, 0.66, 0.62), smoothstep(0.12, 0.5, edge) * (1.0 - smoothstep(0.5, 0.95, edge)));
       gl_FragColor.a = clamp(0.03 + edge * ${rim.toFixed(2)} + dot(totalSpecular, vec3(0.42)), 0.0, 0.97);`,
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

function useLabel(side: "front" | "back") {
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
      g.fillStyle = g.strokeStyle = PLUM;
      g.textAlign = "center";
      const line = (t: string, y: number, size: number, weight: number, track = 0) => {
        g.letterSpacing = `${track}px`;
        g.font = `${weight} ${size}px 'Ysabeau', sans-serif`;
        g.fillText(t, 512, y);
      };
      if (side === "back") {
        [
          "Press 3 to 4 drops into clean skin,",
          "morning and evening.",
          "",
          "Store away from direct sunlight.",
          "For external use only.",
        ].forEach((t, i) => line(t, 330 + i * 62, 46, 600));
        line("Made in India", 760, 46, 700);
      } else {
        // the drop mark from the logo
        g.lineWidth = 9;
        g.lineJoin = "round";
        g.beginPath();
        g.moveTo(512, 78);
        g.bezierCurveTo(545, 140, 572, 165, 572, 205);
        g.arc(512, 205, 60, 0, Math.PI);
        g.bezierCurveTo(452, 165, 479, 140, 512, 78);
        g.closePath();
        g.stroke();
        g.beginPath();
        g.moveTo(480, 202);
        g.lineTo(512, 240);
        g.lineTo(544, 202);
        g.stroke();
        line("Velora", 470, 240, 700, -6);
        line("Radiance Serum", 575, 76, 650);
        line("Vitamin C, niacinamide,", 745, 46, 600);
        line("hyaluronic complex, peptides", 800, 46, 600);
        line("30 ml", 905, 54, 700);
      }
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
  }, [tex, invalidate, side]);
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
      inner: lathe(INNER),
      base: lathe(BASE),
      shell: shellMaterial("#ffffff", 3.2, 0.95),
      wall: shellMaterial("#ffe9df", 2.6, 0.5),
      solid: new THREE.MeshPhysicalMaterial({
        color: "#fff6f0",
        transmission: quality === "high" ? 1 : 0,
        transparent: quality !== "high",
        opacity: quality === "high" ? 1 : 0.35,
        thickness: 0.7,
        ior: 1.5,
        roughness: 0.01,
        attenuationColor: new THREE.Color("#ffc9a8"),
        attenuationDistance: 2.4,
        envMapIntensity: 1.25,
      }),
      bubble: new THREE.MeshPhysicalMaterial({
        color: "#ffd9a6",
        roughness: 0.05,
        clearcoat: 1,
        envMapIntensity: 1.6,
      }),
      serum:
        quality === "high"
          ? new THREE.MeshPhysicalMaterial({
              color: "#fff0e2",
              transmission: 1,
              thickness: 1.25,
              ior: 1.33,
              roughness: 0.02,
              attenuationColor: new THREE.Color("#ff8a2e"),
              attenuationDistance: 1.75,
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
      gold: new THREE.MeshPhysicalMaterial({
        color: "#f8dfb2",
        metalness: 1,
        roughness: 0.2,
        clearcoat: 0.5,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.2,
      }),
      plum: new THREE.MeshPhysicalMaterial({
        color: "#3f1434",
        roughness: 0.52,
        clearcoat: 0.35,
        clearcoatRoughness: 0.45,
        sheen: 0.5,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color("#d9749a"),
        envMapIntensity: 0.9,
      }),
      tube: new THREE.MeshPhysicalMaterial({ color: "#ffe3d2", roughness: 0.08, clearcoat: 1 }),
    };
  }, [seg, quality]);
  useEffect(() => () => Object.values(res).forEach((r) => r.dispose()), [res]);
  const front = useLabel("front");
  const rear = useLabel("back");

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
        {BUBBLES.map(([x, y, z, r]) => (
          <mesh key={y} position={[x, y, z]} scale={r} material={res.bubble}>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
        ))}
      </group>
      <group ref={pipette}>
        <mesh geometry={res.pipette} material={res.tube} />
      </group>
      <group ref={glass}>
        <mesh geometry={res.base} material={res.solid} />
        <mesh geometry={res.inner} material={res.wall} renderOrder={4} />
        <mesh geometry={res.glass} material={res.shell} renderOrder={5} />
      </group>
      <group ref={label}>
        {([front, rear] as const).map((map, i) => (
          <mesh key={i} position={[0, 0.82, 0]} rotation-y={i * Math.PI} renderOrder={6}>
            <cylinderGeometry args={[0.6235, 0.6235, 1.12, seg, 1, true, -0.9, 1.8]} />
            <meshPhysicalMaterial
              map={map}
              transparent
              roughness={0.35}
              clearcoat={0.6}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
      <group ref={collar}>
        <mesh geometry={res.collar} material={res.gold} />
        {[-0.236, 0.196].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2} material={res.gold}>
            <torusGeometry args={[0.297, 0.009, 12, seg]} />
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
