import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export default function DiagnosticCore() {
  const core = useRef(null);
  const orbit = useRef(null);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  useFrame((_, delta) => {
    if (reducedMotion) return;
    if (core.current) core.current.rotation.y += delta * 0.12;
    if (orbit.current) orbit.current.rotation.z -= delta * 0.075;
  });

  return (
    <group>
      <ambientLight intensity={1.15} />
      <directionalLight position={[3, 4, 5]} intensity={2.1} color="#fff4dd" />
      <pointLight position={[-3, -2, 1]} intensity={2.2} color="#79c6bd" />
      <group ref={core}>
        <mesh>
          <icosahedronGeometry args={[0.78, 3]} />
          <meshPhysicalMaterial color="#c9e6dd" roughness={0.22} metalness={0.2} transmission={0.16} thickness={0.8} />
        </mesh>
        <mesh scale={0.49}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshStandardMaterial color="#ddae6b" emissive="#8d602b" emissiveIntensity={0.27} roughness={0.28} metalness={0.55} />
        </mesh>
      </group>
      <group ref={orbit} rotation={[0.55, 0.3, -0.2]}>
        <mesh rotation={[Math.PI / 2, 0.35, 0]}>
          <torusGeometry args={[1.12, 0.012, 12, 100]} />
          <meshBasicMaterial color="#f1d39c" transparent opacity={0.72} />
        </mesh>
        <mesh position={[1.12, 0, 0]}>
          <sphereGeometry args={[0.095, 24, 24]} />
          <meshStandardMaterial color="#f0d49d" metalness={0.35} roughness={0.25} />
        </mesh>
        <mesh position={[-1.12, 0, 0]}>
          <sphereGeometry args={[0.06, 20, 20]} />
          <meshStandardMaterial color="#7ac4bb" emissive="#39857e" emissiveIntensity={0.3} />
        </mesh>
      </group>
      <mesh position={[-1.4, 0.85, -0.3]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color="#f5e5c8" />
      </mesh>
      <mesh position={[1.38, -0.7, 0.2]}>
        <sphereGeometry args={[0.035, 16, 16]} />
        <meshBasicMaterial color="#80c9c1" />
      </mesh>
    </group>
  );
}
