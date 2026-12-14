import { lazy, Suspense } from 'react';

const DiagnosticCanvas = lazy(() => import('./DiagnosticCanvas.jsx'));

export default function DiagnosticScene({ className = '' }) {
  return (
    <div className={`diagnostic-scene ${className}`} aria-hidden="true">
      <Suspense fallback={<div className="scene-fallback" />}>
        <DiagnosticCanvas />
      </Suspense>
    </div>
  );
}
