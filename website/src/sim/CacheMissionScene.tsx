import { useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Float } from '@react-three/drei';
import { STATIONS } from './logic';

function Packet({ targetIndex }: { targetIndex: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const target = STATIONS[Math.min(targetIndex, STATIONS.length - 1)].position;
  useFrame((_, delta) => {
    if (!mesh.current) return;
    mesh.current.position.lerp({ x: target[0], y: 0.8, z: target[2] } as unknown as THREE.Vector3, Math.min(1, delta * 3));
  });
  return (
    <mesh ref={mesh} position={[-6, 0.8, 0]} data-testid="sim-packet">
      <sphereGeometry args={[0.35, 32, 32]} />
      <meshStandardMaterial color="#37dcf2" emissive="#37dcf2" emissiveIntensity={0.6} />
    </mesh>
  );
}

function StationNode({ index, active, solved }: { index: number; active: boolean; solved: boolean }) {
  const station = STATIONS[index];
  const base = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (base.current) {
      base.current.rotation.y = state.clock.elapsedTime * (active ? 0.6 : 0.15);
    }
  });
  return (
    <group position={station.position}>
      <mesh ref={base}>
        <boxGeometry args={active ? [1.5, 1.5, 1.5] : [1.2, 1.2, 1.2]} />
        <meshStandardMaterial
          color={station.color}
          transparent
          opacity={solved ? 0.95 : active ? 0.8 : 0.4}
          emissive={station.color}
          emissiveIntensity={solved ? 0.45 : active ? 0.25 : 0.05}
        />
      </mesh>
      <Text position={[0, 1.35, 0]} fontSize={0.28} color="#f1f5f9" anchorX="center" maxWidth={3}>
        {station.name}
      </Text>
      {solved && <Text position={[0, -1.1, 0]} fontSize={0.24} color="#93e0cf" anchorX="center">✓ answered</Text>}
    </group>
  );
}

export default function CacheMissionScene({
  stationIndex,
  solvedCount,
  finished,
}: {
  stationIndex: number;
  solvedCount: number;
  finished: boolean;
}) {
  return (
    <Canvas camera={{ position: [0, 7, 12], fov: 50 }} dpr={[1, 1.75]} aria-label="Cache Mission 3D scene: a request packet travels through four stations of the server-first pipeline">
      <color attach="background" args={['#0d1b2a']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 10, 4]} intensity={1.1} />
      <gridHelper args={[24, 24, '#24405c', '#16293f']} />
      {STATIONS.map((station, index) => (
        <StationNode
          key={station.id}
          index={index}
          active={index === stationIndex && !finished}
          solved={index < solvedCount}
        />
      ))}
      <Float speed={2} floatIntensity={0.5}>
        <Packet targetIndex={Math.min(stationIndex, STATIONS.length - 1)} />
      </Float>
      <OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2.1} minDistance={6} maxDistance={20} />
    </Canvas>
  );
}
