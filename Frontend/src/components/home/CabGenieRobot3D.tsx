import React, { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

export function CabGenieRobot3D() {
  const robotRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const [scrollY, setScrollY] = useState(0);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  // Read global window scroll
  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Track global mouse position to make the head follow the cursor
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Normalize to -1 to +1
      setMousePosition({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1,
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useFrame((state) => {
    if (!robotRef.current) return;
    
    // Smoothly interpolate rotation based on global scroll position
    // Map scrollY to a rotation. 1000px scroll = Math.PI rotation.
    const targetRotation = (scrollY / 1500) * Math.PI * 2;
    robotRef.current.rotation.y = THREE.MathUtils.lerp(
      robotRef.current.rotation.y,
      targetRotation,
      0.05
    );
    
    // Elegant floating animation
    robotRef.current.position.y = Math.sin(state.clock.elapsedTime * 2.5) * 0.15;

    // Head tracking mouse cursor
    if (headRef.current) {
      // Limit the rotation angle so it doesn't snap its neck
      // Invert Y so it looks UP when cursor is UP
      const targetRotX = -mousePosition.y * (Math.PI / 6); // Look up/down
      const targetRotY = mousePosition.x * (Math.PI / 3); // Look left/right
      
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetRotX, 0.08);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetRotY, 0.08);
    }
  });

  return (
    <group ref={robotRef} position={[0, -0.6, 0]} scale={0.95}>
      {/* Sleek Robot Body */}
      <RoundedBox args={[1.6, 1.6, 1.2]} position={[0, -0.4, 0]} radius={0.2} smoothness={8}>
        <meshPhysicalMaterial 
          color="#f4f4f5" 
          roughness={0.2} 
          metalness={0.5} 
          clearcoat={1} 
          clearcoatRoughness={0.1}
        />
      </RoundedBox>

      {/* Robot Head Group - Animates to look at cursor */}
      <group ref={headRef} position={[0, 1.3, 0]}>
        {/* Robot Head Frame (The glowing aura/visor outline) */}
        <RoundedBox args={[2.0, 1.4, 1.6]} position={[0, 0, 0]} radius={0.3} smoothness={8}>
          <meshStandardMaterial 
            color="#ffc107" 
            emissive="#ffb300" 
            emissiveIntensity={0.6} 
            roughness={0.1}
            metalness={0.8}
          />
        </RoundedBox>

        {/* Robot Face Screen - Deep Black Glass */}
        <RoundedBox args={[1.7, 1.1, 1.7]} position={[0, 0, 0.05]} radius={0.15} smoothness={8}>
          <meshPhysicalMaterial 
            color="#000000" 
            roughness={0.1} 
            metalness={0.9} 
            clearcoat={1}
          />
        </RoundedBox>

        {/* Cute Glowing Eyes */}
        <group position={[0, 0.05, 0.95]}>
          <mesh position={[-0.35, 0, 0]} scale={[1, 1, 0.5]}>
            <capsuleGeometry args={[0.08, 0.15, 4, 16]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2.5} />
          </mesh>
          <mesh position={[0.35, 0, 0]} scale={[1, 1, 0.5]}>
            <capsuleGeometry args={[0.08, 0.15, 4, 16]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2.5} />
          </mesh>
        </group>

        {/* Cute Ears / Nodes */}
        <mesh position={[-1.05, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.2, 32]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[1.05, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.2, 32]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.8} />
        </mesh>
      </group>

      {/* Arms - Hovering slightly */}
      <group position={[-1.1, -0.2, 0]}>
        <RoundedBox args={[0.3, 1.0, 0.4]} position={[-0.1, -0.3, 0]} radius={0.1} smoothness={4}>
          <meshPhysicalMaterial color="#e4e4e7" roughness={0.3} metalness={0.4} />
        </RoundedBox>
        <mesh position={[0.1, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.3, 32]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.4} />
        </mesh>
      </group>

      <group position={[1.1, -0.2, 0]}>
        <RoundedBox args={[0.3, 1.0, 0.4]} position={[0.1, -0.3, 0]} radius={0.1} smoothness={4}>
          <meshPhysicalMaterial color="#e4e4e7" roughness={0.3} metalness={0.4} />
        </RoundedBox>
        <mesh position={[-0.1, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.3, 32]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.4} />
        </mesh>
      </group>

      {/* Hover Base / Jet */}
      <mesh position={[0, -1.4, 0]}>
        <cylinderGeometry args={[0.5, 0.3, 0.4, 32]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.4} />
      </mesh>
      <mesh position={[0, -1.65, 0]}>
        <cylinderGeometry args={[0.25, 0.4, 0.2, 32]} />
        <meshStandardMaterial color="#ffc107" emissive="#ffc107" emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
}
