import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { S, anchors, mouse, drag, sceneBus } from "@/lib/story";
import { useUI } from "@/lib/ui-store";
import { SerumBottle, type Quality } from "./SerumBottle";
import { Backdrop } from "./Backdrop";
import { Actives, Pool } from "./Liquid";
import { Studio } from "./Studio";

function Rig() {
  const { gl, scene, camera, invalidate, setDpr } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const load = useRef({ n: 0, sum: 0, slow: 0, seen: 0 });

  useEffect(() => {
    sceneBus.invalidate = invalidate;
    // build every shader up front so no scene stalls the scroll later
    gl.compile(scene, camera);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
      invalidate();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      sceneBus.invalidate = () => {};
      window.removeEventListener("pointermove", onMove);
    };
  }, [invalidate, gl, scene, camera]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const k = 1 - Math.exp(-4 * dt);
    mouse.sx += (mouse.x - mouse.sx) * k;
    mouse.sy += (mouse.y - mouse.sy) * k;
    const cam = state.camera as THREE.PerspectiveCamera;
    cam.position.set(S.camX + mouse.sx * 0.22, S.camY + mouse.sy * 0.12, S.camZ);
    target.set(S.tgtX, S.tgtY, S.tgtZ);
    cam.lookAt(target);
    if (Math.abs(cam.fov - S.fov) > 0.01) {
      cam.fov = S.fov;
      cam.updateProjectionMatrix();
    }
    if (Math.abs(mouse.x - mouse.sx) > 0.0005 || Math.abs(mouse.y - mouse.sy) > 0.0005)
      state.invalidate();
    // Slower devices get fewer pixels instead of fewer frames. Loading and the odd
    // hiccup don't count: it takes two slow stretches in a row.
    const l = load.current;
    if (rawDt < 0.2 && ++l.seen > 150) {
      l.n++;
      l.sum += rawDt;
      if (l.n >= 60) {
        l.slow = l.sum / l.n > 0.024 ? l.slow + 1 : 0;
        l.n = l.sum = 0;
        const now = state.gl.getPixelRatio();
        if (l.slow >= 2 && now > 0.9) {
          setDpr(Math.max(0.9, now * 0.85));
          l.slow = 0;
        }
      }
    }
  }, -1);
  return null;
}

/* bulb, collar, pipette, glass, serum: [height at rest, travel when open, edge radius] */
const PARTS: [number, number, number][] = [
  [1.15, 1.75, 0.19],
  [0.64, 1.3, 0.3],
  [-0.35, 0.86, 0.06],
  [-0.4, -0.35, 0.62],
  [-0.7, -2.05, 0.56],
];

function StoryBottle({ quality }: { quality: Quality }) {
  const g = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!drag.active) return;
      const dx = e.clientX - drag.lastX;
      drag.lastX = e.clientX;
      drag.rot += dx * 0.01;
      drag.vel = dx * 0.004;
      invalidate();
    };
    const onUp = () => {
      drag.active = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [invalidate]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const buy = useUI.getState().buyActive;
    if (!drag.active) {
      drag.rot += drag.vel;
      drag.vel *= Math.exp(-4 * dt);
      drag.rot *= Math.exp((buy ? -0.9 : -3) * dt);
      if (Math.abs(drag.vel) > 1e-4 || Math.abs(drag.rot) > 1e-3) state.invalidate();
    }
    const grp = g.current;
    if (!grp) return;
    const t = state.clock.elapsedTime;
    const calm = 1 - S.explode;
    grp.position.set(S.bX, S.bY + Math.sin(t * 0.8) * 0.035 * calm, S.bZ);
    grp.rotation.set(
      S.bRotX - mouse.sy * 0.05,
      S.bRotY + drag.rot + mouse.sx * 0.16,
      S.bRotZ + Math.sin(t * 0.5) * 0.012 * calm,
    );
    grp.scale.setScalar(S.bScale * (0.94 + 0.06 * S.intro));
    grp.visible = Math.abs(state.camera.position.y - S.bY) < 9;
    if (S.explode > 0.01) {
      grp.updateMatrixWorld();
      PARTS.forEach(([y, d, r], i) => {
        v.set(0, y + d * S.explode, 0).applyMatrix4(grp.matrixWorld);
        v.x += r * S.bScale;
        v.project(state.camera);
        anchors[i] = {
          x: (v.x * 0.5 + 0.5) * state.size.width,
          y: (-v.y * 0.5 + 0.5) * state.size.height,
        };
      });
    }
  });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (!useUI.getState().buyActive) return;
    e.stopPropagation();
    drag.active = true;
    drag.lastX = e.nativeEvent.clientX;
  };
  return (
    <group
      ref={g}
      onPointerDown={onDown}
      onPointerOver={() => {
        if (useUI.getState().buyActive) document.body.style.cursor = "grab";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <SerumBottle
        quality={quality}
        getExplode={() => S.explode}
        getLift={() => S.lift}
        getDrop={() => S.drop}
      />
    </group>
  );
}

export default function Experience({
  quality,
  mobile,
  active,
}: {
  quality: Quality;
  mobile: boolean;
  active: boolean;
}) {
  const [ready, setReady] = useState(false);
  return (
    <Canvas
      frameloop={!active ? "never" : quality === "high" ? "always" : "demand"}
      dpr={quality === "low" ? [1, 1.25] : [1, 1.5]}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.NeutralToneMapping,
      }}
      camera={{ fov: 32, position: [0, 0, 9], near: 0.1, far: 80 }}
      onCreated={({ gl }) => {
        gl.transmissionResolutionScale = mobile ? 0.45 : 0.5;
        requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
      }}
      style={{ touchAction: "pan-y", opacity: ready ? 1 : 0, transition: "opacity .8s ease" }}
    >
      <Rig />
      <Studio />
      <Backdrop />
      <Pool quality={quality} />
      <StoryBottle quality={quality} />
      <Actives quality={quality} />
    </Canvas>
  );
}
