import { lazy, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraRig } from '@/components/Interactions/CameraRig';
import { TouchControls } from '@/components/Interactions/TouchControls';
import { ControlPanel } from '@/components/UI/ControlPanel';
import { ErrorBoundary } from '@/components/UI/ErrorBoundary';
import { LoadingOverlay } from '@/components/UI/LoadingOverlay';
import { MusicPlayer } from '@/components/UI/MusicPlayer';
import { PersonalizedBanner } from '@/components/UI/PersonalizedBanner';
import { usePerformanceTier } from '@/hooks/usePerformanceTier';
import { useGameStore } from '@/store/useGameStore';
import { checkWebGLSupport } from '@/utils/device';

const NewYearWorld = lazy(() => import('@/scenes/NewYearWorld/NewYearWorld'));
const RomanticPark = lazy(() => import('@/scenes/RomanticPark/RomanticPark'));
const TropicalIsland = lazy(() => import('@/scenes/TropicalIsland/TropicalIsland'));

export function App() {
  const activeScene = useGameStore((s) => s.activeScene);
  const { settings } = usePerformanceTier();
  const [webglReady] = useState(() => checkWebGLSupport());
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (!webglReady) {
      console.warn('[3D-MINI-GAME-STUDIO] WebGL is not available in this browser.');
    }
  }, [webglReady]);

  if (!webglReady || contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#050816] text-slate-100 p-6 text-center">
        <div className="glass-panel rounded-2xl p-6 max-w-md">
          <h1 className="text-lg font-semibold text-amber-200">
            {contextLost ? 'WebGL Context Interrupted' : 'WebGL Not Available'}
          </h1>
          <p className="mt-2 text-xs text-slate-300">
            Please enable hardware acceleration or use a modern browser such as Chrome or Edge to
            experience the 3D scene.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <main className="relative w-full h-full overflow-hidden bg-[#050816]">
        <MusicPlayer />
        <PersonalizedBanner />

        <Suspense fallback={<LoadingOverlay />}>
          <Canvas
            className="w-full h-full"
            shadows={settings.shadows}
            dpr={settings.dpr}
            camera={{ position: [0, 6.2, 16.5], fov: 45, near: 0.1, far: 180 }}
            gl={{
              antialias: settings.antialias,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
            }}
          >
            <Suspense fallback={null}>
              {activeScene === 'newYear' && <NewYearWorld settings={settings} />}
              {activeScene === 'romanticPark' && <RomanticPark settings={settings} />}
              {activeScene === 'tropicalIsland' && <TropicalIsland settings={settings} />}
            </Suspense>
            <CameraRig />
          </Canvas>
        </Suspense>

        <TouchControls />
        <ControlPanel />
      </main>
    </ErrorBoundary>
  );
}

export default App;
