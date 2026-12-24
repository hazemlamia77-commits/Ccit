'use client';

/**
 * Floating 3D smartphone showcase — procedural geometry only,
 * optimized for mobile (low DPR, simple materials, no external assets).
 */

import { useRef, useState, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { RoundedBox, ContactShadows, Float } from '@react-three/drei';
import * as THREE from 'three';

const GREEN = '#65B82E';
const DEEP = '#174A2E';

function Phone({
  reduced,
  pointer,
}: {
  reduced: boolean;
  pointer: React.RefObject<{ x: number; y: number }>;
}) {
  const group = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const screenTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;
    // premium dark screen with green glow UI hints
    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    grad.addColorStop(0, '#0c1f14');
    grad.addColorStop(1, '#06120b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1024);

    // glow orb
    const orb = ctx.createRadialGradient(360, 300, 20, 360, 300, 380);
    orb.addColorStop(0, 'rgba(101,184,46,0.85)');
    orb.addColorStop(0.4, 'rgba(101,184,46,0.25)');
    orb.addColorStop(1, 'rgba(101,184,46,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, 512, 1024);

    // UI cards
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, 48, 560, 416, 96, 24);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, 48, 684, 416, 96, 24);
    ctx.fill();
    ctx.fillStyle = GREEN;
    roundRect(ctx, 48, 820, 240, 72, 36);
    ctx.fill();

    // accent line
    ctx.strokeStyle = 'rgba(101,184,46,0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(48, 140);
    ctx.lineTo(240, 140);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('CCIT', 48, 110);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useFrame((state, delta) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    const targetY = reduced ? 0.4 : Math.sin(t * 0.5) * 0.18 + (pointer.current?.x ?? 0) * 0.35;
    const targetX = reduced ? 0 : (pointer.current?.y ?? 0) * -0.2;
    const baseRotY = reduced ? -0.4 : -0.4 + Math.sin(t * 0.35) * 0.25;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, baseRotY + targetY * 0.4, 3, delta);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, targetX, 3, delta);
    group.current.position.y = THREE.MathUtils.damp(
      group.current.position.y,
      reduced ? 0 : Math.sin(t * 0.8) * 0.08,
      2,
      delta
    );
  });

  return (
    <group ref={group} onPointerOver={() => setHovered(true)} onPointerOut={() => setHovered(false)}>
      {/* body */}
      <RoundedBox args={[2.1, 4.3, 0.22]} radius={0.22} smoothness={4} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={hovered ? '#2a3a2e' : '#202820'}
          metalness={0.85}
          roughness={0.28}
          clearcoat={0.6}
          clearcoatRoughness={0.25}
        />
      </RoundedBox>

      {/* screen */}
      <mesh position={[0, 0, 0.116]}>
        <planeGeometry args={[1.9, 4.05]} />
        <meshBasicMaterial map={screenTexture} toneMapped={false} />
      </mesh>

      {/* screen glass reflection */}
      <mesh position={[0.15, 0.5, 0.118]} rotation={[0, 0, -0.5]}>
        <planeGeometry args={[1.4, 3.2]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.045} />
      </mesh>

      {/* camera island */}
      <group position={[-0.55, 1.45, -0.12]} rotation={[Math.PI, 0, 0]}>
        <RoundedBox args={[0.85, 0.85, 0.06]} radius={0.16} smoothness={3}>
          <meshPhysicalMaterial color="#161d17" metalness={0.7} roughness={0.4} />
        </RoundedBox>
        {[[-0.18, 0.18], [0.18, 0.18], [-0.18, -0.18]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, -0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 0.04, 24]} />
            <meshPhysicalMaterial color="#0a0f0b" metalness={0.9} roughness={0.15} />
          </mesh>
        ))}
      </group>

      {/* side buttons */}
      <mesh position={[-1.07, 0.9, 0]}>
        <boxGeometry args={[0.04, 0.5, 0.1]} />
        <meshPhysicalMaterial color="#39463c" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[1.07, 1.05, 0]}>
        <boxGeometry args={[0.04, 0.34, 0.1]} />
        <meshPhysicalMaterial color="#39463c" metalness={0.9} roughness={0.3} />
      </mesh>

      {/* brand glow ring behind */}
      <mesh position={[0, 0, -0.6]} rotation={[0, 0, 0]}>
        <torusGeometry args={[1.7, 0.02, 12, 80]} />
        <meshBasicMaterial color={GREEN} transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0, -0.75]}>
        <ringGeometry args={[2.15, 2.2, 80]} />
        <meshBasicMaterial color={DEEP} transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function Rig({ pointer }: { pointer: React.RefObject<{ x: number; y: number }> }) {
  useFrame((state) => {
    if (pointer.current) {
      pointer.current.x = state.pointer.x;
      pointer.current.y = state.pointer.y;
    }
  });
  return null;
}

export default function PhoneShowcase({ className = '' }: { className?: string }) {
  const pointer = useRef({ x: 0, y: 0 });
  const [reduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  return (
    <div className={className} aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 7.2], fov: 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 6, 5]} intensity={1.4} color="#ffffff" />
        <directionalLight position={[-5, -2, -4]} intensity={0.7} color={GREEN} />
        <pointLight position={[0, 3, 4]} intensity={12} color="#eafff0" distance={14} />
        <Rig pointer={pointer} />
        <Float
          speed={reduced ? 0 : 1.4}
          rotationIntensity={reduced ? 0 : 0.35}
          floatIntensity={reduced ? 0 : 0.7}
          floatingRange={[-0.12, 0.12]}
        >
          <Phone reduced={reduced} pointer={pointer} />
        </Float>
        <ContactShadows position={[0, -2.65, 0]} opacity={0.4} scale={9} blur={2.6} far={4} color="#0F3320" />
      </Canvas>
    </div>
  );
}
