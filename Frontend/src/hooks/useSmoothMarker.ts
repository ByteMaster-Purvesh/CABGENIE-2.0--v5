import { useState, useEffect, useRef } from 'react';

// Haversine formula to calculate bearing between two points
function calculateBearing(startLat: number, startLng: number, destLat: number, destLng: number): number {
  const startLatRad = (startLat * Math.PI) / 180;
  const startLngRad = (startLng * Math.PI) / 180;
  const destLatRad = (destLat * Math.PI) / 180;
  const destLngRad = (destLng * Math.PI) / 180;

  const y = Math.sin(destLngRad - startLngRad) * Math.cos(destLatRad);
  const x =
    Math.cos(startLatRad) * Math.sin(destLatRad) -
    Math.sin(startLatRad) * Math.cos(destLatRad) * Math.cos(destLngRad - startLngRad);

  const bearing = Math.atan2(y, x);
  return (bearing * 180) / Math.PI;
}

export function useSmoothMarker(
  targetLat: number,
  targetLng: number,
  animationDuration: number = 2000 // 2 seconds to reach the next point
) {
  const [position, setPosition] = useState({ lat: targetLat, lng: targetLng });
  const [bearing, setBearing] = useState(0);

  const requestRef = useRef<number>();
  const startPosRef = useRef({ lat: targetLat, lng: targetLng });
  const targetPosRef = useRef({ lat: targetLat, lng: targetLng });
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    // If the target hasn't changed significantly, do nothing
    if (
      targetLat === targetPosRef.current.lat &&
      targetLng === targetPosRef.current.lng
    ) {
      return;
    }

    // Calculate new bearing based on previous position and new target
    const newBearing = calculateBearing(
      position.lat,
      position.lng,
      targetLat,
      targetLng
    );
    
    // Only update bearing if movement is significant to avoid jitter
    if (Math.abs(targetLat - position.lat) > 0.0001 || Math.abs(targetLng - position.lng) > 0.0001) {
      setBearing(newBearing);
    }

    // Set up new animation
    startPosRef.current = { ...position };
    targetPosRef.current = { lat: targetLat, lng: targetLng };
    startTimeRef.current = performance.now();

    const animateMarker = (time: number) => {
      const elapsed = time - startTimeRef.current;
      const progress = Math.min(elapsed / animationDuration, 1);

      // Ease out cubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);

      setPosition({
        lat: startPosRef.current.lat + (targetPosRef.current.lat - startPosRef.current.lat) * easeProgress,
        lng: startPosRef.current.lng + (targetPosRef.current.lng - startPosRef.current.lng) * easeProgress,
      });

      if (progress < 1) {
        requestRef.current = requestAnimationFrame(animateMarker);
      }
    };

    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    requestRef.current = requestAnimationFrame(animateMarker);

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [targetLat, targetLng, animationDuration]); // We intentionally do not include 'position' here to prevent infinite loops

  return { position, bearing };
}
