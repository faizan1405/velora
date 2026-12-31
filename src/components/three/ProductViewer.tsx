import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { SerumBottle } from "./SerumBottle";
import { Backdrop } from "./Backdrop";
import { Studio } from "./Studio";

export default function ProductViewer() {
  const low = (navigator.hardwareConcurrency ?? 8) <= 4;
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, low ? 1.25 : 1.75]}
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping }}
      camera={{ fov: 30, position: [0, 0.5, 9] }}
      style={{ touchAction: "pan-y" }}
    >
      <Studio />
      <Backdrop fixed={0} />
      <group position={[0, -0.12, 0]}>
        <SerumBottle quality={low ? "low" : "high"} />
      </group>
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 1.7}
      />
    </Canvas>
  );
}
