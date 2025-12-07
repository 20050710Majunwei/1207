import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stage, useGLTF, Html, Grid } from '@react-three/drei';

interface ModelProps {
  url: string;
}

const Model: React.FC<ModelProps> = ({ url }) => {
  // In a real app, this would load the generated GLB
  // Handling potential errors with loading
  const { scene } = useGLTF(url);
  // Cast primitive to any to avoid TypeScript errors with IntrinsicElements
  const Primitive = 'primitive' as any;
  return <Primitive object={scene} />;
};

const Loader = () => (
  <Html center>
    <div className="flex flex-col items-center gap-2">
      <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-sm text-gray-400 font-mono">Loading Mesh...</p>
    </div>
  </Html>
);

interface ViewerProps {
  modelUrl: string;
}

export const Viewer: React.FC<ViewerProps> = ({ modelUrl }) => {
  return (
    <div className="w-full h-full min-h-[400px] bg-gradient-to-b from-neutral-900 to-black rounded-xl overflow-hidden relative border border-white/10">
       <div className="absolute top-4 left-4 z-10 bg-black/50 backdrop-blur px-3 py-1 rounded text-xs text-gray-300 pointer-events-none">
          Interactive 3D Preview
       </div>
      <Canvas shadows dpr={[1, 2]} camera={{ fov: 50, position: [0, 0, 4] }}>
        <Suspense fallback={<Loader />}>
          <Stage environment="city" intensity={0.6} adjustCamera={1.2}>
            <Model url={modelUrl} />
          </Stage>
          <Grid
            renderOrder={-1}
            position={[0, 0, 0]}
            infiniteGrid
            cellSize={0.6}
            sectionSize={3}
            fadeDistance={30}
            fadeStrength={1.5}
            sectionColor="#4f4f4f"
            cellColor="#252525"
          />
        </Suspense>
        <OrbitControls makeDefault autoRotate autoRotateSpeed={0.5} />
      </Canvas>
    </div>
  );
};