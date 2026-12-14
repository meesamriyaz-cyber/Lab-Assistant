import { Canvas } from '@react-three/fiber';
import DiagnosticCore from './DiagnosticCore.jsx';

export default function DiagnosticCanvas() {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 4], fov: 38 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      fallback={<div className="scene-fallback" />}
    >
      <DiagnosticCore />
    </Canvas>
  );
}
