import { Suspense, use, useEffect, useLayoutEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stage, PresentationControls, useProgress } from '@react-three/drei';
import { EquirectangularReflectionMapping, MeshStandardMaterial } from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { Box, Text, VisuallyHidden } from '@chakra-ui/react';
import LoadingMessage from './LoadingMessage';

const woodTones = ['#B07B52', '#A6704A', '#BB8862'].map(
  (color) => new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0 })
);

let environment;
const loadEnvironment = () =>
  (environment ??= new HDRLoader().loadAsync(`${import.meta.env.BASE_URL}potsdamer_platz_1k.hdr`).then((texture) => {
    texture.mapping = EquirectangularReflectionMapping;
    return texture;
  }));

const models = new Map();

export function preloadModel(url) {
  if (!models.has(url)) models.set(url, Promise.all([new FBXLoader().loadAsync(url), loadEnvironment()]));
  return models.get(url);
}

function Scene({ url }) {
  const [fbx, environmentMap] = use(preloadModel(url));
  useLayoutEffect(() => {
    let meshIndex = 0;
    fbx.traverse((child) => {
      if (!child.isMesh) return;
      child.material = woodTones[meshIndex % woodTones.length];
      child.castShadow = true;
      child.receiveShadow = true;
      meshIndex += 1;
    });
  }, [fbx]);

  return (
    <PresentationControls
      speed={1.5}
      global
      zoom={1.5}
      polar={[-0.1, Math.PI / 4]}
      rotation={[0.15, Math.PI / 4, 0]}
    >
      <Stage environment={{ map: environmentMap }} intensity={0.6} adjustCamera={1.5}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <primitive object={fbx} />
        </group>
      </Stage>
    </PresentationControls>
  );
}

function Ready({ onReady }) {
  useEffect(() => {
    onReady(true);
  }, [onReady]);
  return null;
}

export default function ModelViewer({ url, alt }) {
  const [ready, setReady] = useState(false);
  const { progress } = useProgress();

  return (
    <Box position="absolute" inset={0}>
      <VisuallyHidden>3D model: {alt}</VisuallyHidden>
      <Canvas shadows dpr={[1, 2]} camera={{ fov: 50 }} style={{ width: '100%', height: '100%' }}>
        <Suspense fallback={null}>
          <Scene url={url} />
          <Ready onReady={setReady} />
        </Suspense>
      </Canvas>

      {ready ? (
        <Text
          position="absolute"
          bottom={3}
          left="50%"
          transform="translateX(-50%)"
          fontFamily="mono"
          fontSize="xs"
          letterSpacing="0.08em"
          color="night.inkSoft"
          pointerEvents="none"
          whiteSpace="nowrap"
        >
          Drag to turn the model
        </Text>
      ) : (
        <LoadingMessage>
          Loading 3D model{progress > 0 ? ` · ${Math.round(progress)}%` : ''}
        </LoadingMessage>
      )}
    </Box>
  );
}
