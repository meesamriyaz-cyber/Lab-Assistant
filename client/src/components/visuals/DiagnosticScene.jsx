import { Canvas } from '@react-three/fiber';
import DiagnosticCore from './DiagnosticCore.jsx';

export default function DiagnosticScene({ className = '' }) {
  return (
    <div className={`diagnostic-scene ${className}`} aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 4], fov: 38 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        fallback={<div className="scene-fallback" />}
      >
        <DiagnosticCore />
      </Canvas>
    </div>
  );
}
