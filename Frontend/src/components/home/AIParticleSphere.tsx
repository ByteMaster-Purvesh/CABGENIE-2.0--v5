import React, { useEffect, useRef } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

interface ParticleSphereProps {
  isSpeaking: boolean;
  isMicActive: boolean;
  voiceIntensity: number;
  isHovered?: boolean;
}

const AIParticleSphere: React.FC<ParticleSphereProps> = ({ isSpeaking, isMicActive, voiceIntensity, isHovered = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isSpeakingRef = useRef(isSpeaking);
  const isMicActiveRef = useRef(isMicActive);
  const voiceIntensityRef = useRef(voiceIntensity);
  const isHoveredRef = useRef(isHovered);
  const { theme } = useTheme();
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    isMicActiveRef.current = isMicActive;
  }, [isMicActive]);

  useEffect(() => {
    voiceIntensityRef.current = voiceIntensity;
  }, [voiceIntensity]);

  useEffect(() => {
    isHoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.width = 400;
    let height = canvas.height = 400;
    
    const particles: any[] = [];
    const particleCount = 1000;
    const sphereRadius = 120;

    // Golden ratio for uniform distribution on sphere
    const phi = Math.PI * (3 - Math.sqrt(5)); 

    for (let i = 0; i < particleCount; i++) {
      const y = 1 - (i / (particleCount - 1)) * 2; // y goes from 1 to -1
      const radiusAtY = Math.sqrt(1 - y * y); // radius at y
      const theta = phi * i; // golden angle increment

      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      const x2D = Math.cos(theta) * sphereRadius;
      const y2D = Math.sin(theta) * sphereRadius;
      const z2D = 0;

      particles.push({
        x: x * sphereRadius,
        y: y * sphereRadius,
        z: z * sphereRadius,
        originalX: x * sphereRadius,
        originalY: y * sphereRadius,
        originalZ: z * sphereRadius,
        ringX: x2D,
        ringY: y2D,
        ringZ: z2D,
        speed: Math.random() * 0.02 + 0.01,
        angle: Math.random() * Math.PI * 2,
      });
    }

    let angleX = 0.4;
    let angleY = 0.6;
    let animationFrameId: number;
    let time = 0;
    let colorIntensity = 0;
    let waveIntensity = 0;
    let startTime = performance.now();

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      
      let elapsed = now - startTime;
      let animProgress = Math.min(1, elapsed / 1000);
      // Ease out cubic
      let easeT = 1 - Math.pow(1 - animProgress, 3);

      time += 0.015;

      const currentlySpeaking = isSpeakingRef.current;
      const currentlyMuted = !isMicActiveRef.current;
      const currentVoiceIntensity = voiceIntensityRef.current;
      
      // Color intensity: 1 when mic is active, 0 when muted
      if (!currentlyMuted) {
        colorIntensity += (1 - colorIntensity) * 0.1;
      } else {
        colorIntensity += (0 - colorIntensity) * 0.1;
      }

      // Wave intensity: responds ONLY to human voice intensity as requested
      let targetWave = currentVoiceIntensity;
      waveIntensity += (targetWave - waveIntensity) * 0.15;

      // Rotate one directionally when mic is off or quiet. Add chaotic rotation when waving.
      angleY += 0.004 + (0.01 * waveIntensity);
      angleX += (0.002 * waveIntensity);

      const cx = width / 2;
      const cy = height / 2;

      for (let i = 0; i < particles.length; i++) {
        let p = particles[i];

        // Interpolate from ring to sphere based on entrance animation
        let baseX = p.ringX + (p.originalX - p.ringX) * easeT;
        let baseY = p.ringY + (p.originalY - p.ringY) * easeT;
        let baseZ = p.ringZ + (p.originalZ - p.ringZ) * easeT;

        let currentX = baseX;
        let currentY = baseY;
        let currentZ = baseZ;

        // Apply wave floating effect based on waveIntensity
        if (waveIntensity > 0.001) {
          const activeNoiseX = Math.sin(time * 2.0 + p.originalY * 0.08) * 12;
          const activeNoiseY = Math.cos(time * 2.1 + p.originalZ * 0.08) * 12;
          const activeNoiseZ = Math.sin(time * 2.05 + p.originalX * 0.08) * 12;
          
          const expansion = 1 + (Math.sin(time * 1.5) * 0.15);
          
          currentX += activeNoiseX * waveIntensity;
          currentY += activeNoiseY * waveIntensity;
          currentZ += activeNoiseZ * waveIntensity;
          
          const expFactor = 1 + (expansion - 1) * waveIntensity;
          currentX *= expFactor;
          currentY *= expFactor;
          currentZ *= expFactor;
        }

        // Rotate around Y axis
        let cosY = Math.cos(angleY);
        let sinY = Math.sin(angleY);
        let x1 = currentX * cosY - currentZ * sinY;
        let z1 = currentZ * cosY + currentX * sinY;

        // Rotate around X axis
        let cosX = Math.cos(angleX);
        let sinX = Math.sin(angleX);
        let y2 = currentY * cosX - z1 * sinX;
        let z2 = z1 * cosX + currentY * sinX;

        // Perspective
        const fov = 300;
        let scale = fov / (fov + z2);
        let px = cx + x1 * scale;
        let py = cy + y2 * scale;

        // Dim gray when muted, bright cyan (or yellow) when unmuted
        const isLight = themeRef.current === 'light';
        const baseR = isLight ? 40 : 100;
        const baseG = isLight ? 40 : 100;
        const baseB = isLight ? 40 : 100;
        const targetR = 255, targetG = 184, targetB = 0; // Golden/Primary

        const r = Math.round(baseR + (targetR - baseR) * colorIntensity);
        const g = Math.round(baseG + (targetG - baseG) * colorIntensity);
        const b = Math.round(baseB + (targetB - baseB) * colorIntensity);

        // Alpha based on depth and color intensity
        let baseAlpha = Math.max(0.1, Math.min(0.9, (z2 + sphereRadius) / (sphereRadius * 2)));
        let alphaMultiplier = isLight ? 1.5 : 1.0; // Boost alpha in light mode for visibility
        let alpha = Math.min(1.0, baseAlpha * (0.3 + 0.7 * colorIntensity) * alphaMultiplier);
        
        // Dynamically adjust particle size based on voice intensity
        let size = Math.max(0.5, scale * (1.2 + 2.0 * waveIntensity));

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []); // Remove isSpeaking from dependency array to prevent reset

  return (
    <canvas 
      ref={canvasRef} 
      className="w-full h-full max-w-[400px] max-h-[400px] object-contain transition-transform duration-700 ease-in-out"
      style={{ transform: isSpeaking ? 'scale(1.1)' : 'scale(1)' }}
    />
  );
};

export default AIParticleSphere;
