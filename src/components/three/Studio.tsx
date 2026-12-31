import { Environment, Lightformer } from "@react-three/drei";

/** Local softboxes only. Presets would fetch remote HDRs and can hang Suspense. */
export function Studio() {
  return (
    <>
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#e9b9a8"]} />
        <Lightformer
          form="rect"
          intensity={5}
          position={[0, 6, 2]}
          rotation-x={Math.PI / 2}
          scale={[7, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={4.5}
          position={[-5, 1.5, 2]}
          rotation-y={Math.PI / 2}
          scale={[1.3, 7, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3}
          color="#fff1e6"
          position={[5, 1, 1]}
          rotation-y={-Math.PI / 2}
          scale={[2.4, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2}
          color="#ffd0dd"
          position={[2, 2, -6]}
          scale={[5, 2, 1]}
        />
        {/* dark flags give the metal and glass their edges */}
        <Lightformer
          form="rect"
          color="#5a1f3c"
          intensity={1}
          position={[3.4, 0.5, 4.5]}
          scale={[1.1, 6, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          color="#5a1f3c"
          intensity={1}
          position={[-3.6, -0.5, -3]}
          scale={[1.4, 6, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="circle"
          intensity={3}
          position={[-2.5, 3.5, 6]}
          scale={1.6}
          target={[0, 0, 0]}
        />
      </Environment>
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 7, 5]} intensity={1.6} color="#fff3ea" />
      <directionalLight position={[5, 2, -4]} intensity={1.4} color="#ffc9d8" />
    </>
  );
}
