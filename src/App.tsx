import { lazy, Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { ErrorBoundary } from '@/components/UI/ErrorBoundary';
import { LoadingOverlay } from '@/components/UI/LoadingOverlay';
import { usePerformanceTier } from '@/hooks/usePerformanceTier';
import { GameHUD } from '@/game/components/GameHUD';
import { PlaylistPlayer } from '@/game/components/PlaylistPlayer';
import { checkWebGLSupport } from '@/utils/device';

const NewYearGameScene = lazy(() => import('@/game/NewYearGameScene'));

export function App() {
  const { settings } = usePerformanceTier();
  const [webglReady] = useState(() => checkWebGLSupport());
  const [contextLost, setContextLost] = useState(false);

  if (!webglReady || contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#050816] text-slate-100 p-6 text-center">
        <div className="glass-panel rounded-2xl p-6 max-w-md">
          <h1 className="text-lg font-semibold text-amber-200">
            {contextLost ? 'WebGL Context Interrupted' : 'WebGL Not Available'}
          </h1>
          <p className="mt-2 text-xs text-slate-300">
            Please enable hardware acceleration or use Chrome/Edge to play Rahul &amp; Muskan
            (Bubu) 2026 → 2027 World.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <main className="relative w-full h-full overflow-hidden bg-[#090f28]">
        <PlaylistPlayer />

        <Suspense fallback={<LoadingOverlay />}>
          <Canvas
            className="w-full h-full"
            shadows={settings.shadows}
            dpr={settings.dpr}
            camera={{ position: [0, 5.2, 20.5], fov: 48, near: 0.1, far: 220 }}
            gl={{
              antialias: settings.antialias,
              preserveDrawingBuffer: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
            }}
          >
            <Suspense fallback={null}>
              <NewYearGameScene settings={settings} />
            </Suspense>
          </Canvas>
        </Suspense>

        <GameHUD />
      </main>
    </ErrorBoundary>
  );
}

export default App;
