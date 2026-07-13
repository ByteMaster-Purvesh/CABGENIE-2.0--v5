import React, { useEffect, useRef, useState } from 'react';
import { Layers } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface LatLng {
  lat: number;
  lng: number;
}

interface RideMapProps {
  pickupCoords: LatLng | null;
  dropCoords: LatLng | null;
  pickupLocationName?: string;
  dropLocationName?: string;
  availableVehicles: Array<{ id: string; imageUrl?: string }>;
  directions?: any;
  onMapClick?: (coords: LatLng) => void;
}

const RideMap: React.FC<RideMapProps> = ({
  pickupCoords,
  dropCoords,
  pickupLocationName,
  dropLocationName,
  availableVehicles,
  directions,
  onMapClick,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const pickupMarkerRef = useRef<any>(null);
  const dropMarkerRef = useRef<any>(null);
  const polylineRef = useRef<any>(null);
  const directionsRendererRef = useRef<any>(null);
  const routeInfoWindowRef = useRef<any>(null);
  const cabMarkersRef = useRef<any[]>([]);
  const clickListenerRef = useRef<any>(null);

  const { user } = useAuth();
  const [isTracking, setIsTracking] = useState(false);
  const [userCoords, setUserCoords] = useState<LatLng | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const userMarkerRef = useRef<any>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [mapType, setMapType] = useState<'terrain' | 'hybrid'>('hybrid');
  const [showMapLayers, setShowMapLayers] = useState(false);
  const [vehiclePositions, setVehiclePositions] = useState<
    Array<{ id: string; lat: number; lng: number }>
  >([]);

  // Nashik city center as the default map location
  const nashikDefault = { lat: 19.9975, lng: 73.7898 };

  const animatePanAndZoom = (targetCoords: LatLng, targetZoom: number = 16) => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Pan to the target coordinate smoothly
    map.panTo(targetCoords);

    // Let's do a smooth step-by-step zoom animation
    let currentZoom = map.getZoom();
    if (currentZoom === targetZoom) return;

    const steps = Math.abs(targetZoom - currentZoom);
    if (steps === 0) return;

    const increment = targetZoom > currentZoom ? 1 : -1;
    let stepCount = 0;

    const interval = setInterval(() => {
      if (!mapRef.current) {
        clearInterval(interval);
        return;
      }

      currentZoom += increment;
      map.setZoom(currentZoom);
      map.panTo(targetCoords);

      stepCount++;
      if (stepCount >= steps) {
        clearInterval(interval);
      }
    }, 85); // 85ms per zoom step is extremely smooth and natural
  };

  // Build a reactive iframe URL using the old-style Google Maps embed format
  // which works without the separate "Maps Embed API" being enabled.
  const iframeUrl = React.useMemo(() => {
    // If we have both names or both coords, we can draw a route
    if ((pickupLocationName || pickupCoords) && (dropLocationName || dropCoords)) {
      // User specifically requested exact coordinates for pickup to ensure <10m accuracy,
      // but drop can use the name to show the nice marker with the address label.
      const saddr = pickupCoords ? `${pickupCoords.lat},${pickupCoords.lng}` : encodeURIComponent(pickupLocationName || '');
      const daddr = dropLocationName ? encodeURIComponent(dropLocationName) : `${dropCoords?.lat},${dropCoords?.lng}`;
      return `https://maps.google.com/maps?saddr=${saddr}&daddr=${daddr}&t=h&output=embed`;
    }
    
    // Otherwise, just show a single location (pickup or default)
    if (pickupLocationName || pickupCoords) {
      const q = pickupCoords ? `${pickupCoords.lat},${pickupCoords.lng}` : encodeURIComponent(pickupLocationName || '');
      return `https://maps.google.com/maps?q=${q}&z=13&t=h&output=embed`;
    }
    
    // Fallback to default
    return `https://maps.google.com/maps?q=${nashikDefault.lat},${nashikDefault.lng}&z=13&t=h&output=embed`;
  }, [pickupCoords, dropCoords, pickupLocationName, dropLocationName]);

  // Track whether the JS map has actually painted tiles (not just initialized)
  const [mapTilesLoaded, setMapTilesLoaded] = React.useState(false);

  // 1. Wait for window.google then init map
  useEffect(() => {
    let attempts = 0;
    const maxAttempts = 40; // wait up to 4 seconds
    const previousAuthFailure = (window as any).gm_authFailure;

    (window as any).gm_authFailure = () => {
      setMapFailed(true);
      if (typeof previousAuthFailure === 'function') {
        previousAuthFailure();
      }
    };

    const tryInit = () => {
      const google = (window as any).google;
      if (google && google.maps && mapContainerRef.current && !mapRef.current) {
        const defaultCenter = pickupCoords || nashikDefault;

        const map = new google.maps.Map(mapContainerRef.current, {
          center: defaultCenter,
          zoom: 13,
          mapTypeId: 'hybrid',
          disableDefaultUI: true,
          zoomControl: false,
          minZoom: 3,
          clickableIcons: false,
          styles: [
            { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
            { featureType: 'transit', stylers: [{ visibility: 'off' }] },
          ],
        });

        directionsRendererRef.current = new google.maps.DirectionsRenderer({
          polylineOptions: { strokeColor: '#2563eb', strokeOpacity: 0.9, strokeWeight: 6, zIndex: 10 },
          suppressMarkers: true,
          preserveViewport: true, // We handle bounds ourselves
        });
        directionsRendererRef.current.setMap(map);

        clickListenerRef.current = map.addListener('click', (e: any) => {
          if (onMapClick && e.latLng) {
            onMapClick({ lat: e.latLng.lat(), lng: e.latLng.lng() });
          }
        });

        // Add dragstart listener to pause tracking when user pans map manually
        map.addListener('dragstart', () => {
          setIsTracking(false);
        });

        // Only mark as ready once tiles actually paint — prevents blank canvas
        // from hiding the iframe fallback prematurely.
        google.maps.event.addListenerOnce(map, 'tilesloaded', () => {
          setMapTilesLoaded(true);
        });

        mapRef.current = map;
        setMapReady(true);
        setMapFailed(false);
        return;
      }

      attempts++;
      if (attempts < maxAttempts) {
        setTimeout(tryInit, 100);
      } else {
        setMapFailed(true);
      }
    };

    tryInit();

    return () => {
      // Cleanup
      if (clickListenerRef.current) {
        const google = (window as any).google;
        if (google?.maps?.event) {
          google.maps.event.removeListener(clickListenerRef.current);
        }
      }
      (window as any).gm_authFailure = previousAuthFailure;
    };
  }, []); // runs once on mount

  // 2. Update map type
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setMapTypeId(mapType);
  }, [mapType]);

  // 3. Update markers & route when coords change
  useEffect(() => {
    if (!mapRef.current || !mapReady) return;
    const google = (window as any).google;
    if (!google?.maps) return;

    // Handle Directions & Route ETA Bubble
    if (directions && directions.routes?.length > 0) {
      if (polylineRef.current) { polylineRef.current.setMap(null); polylineRef.current = null; }
      directionsRendererRef.current.setDirections(directions);

      // Add a tooltip for ETA and Distance in the middle of the route
      const leg = directions.routes[0].legs[0];
      const path = directions.routes[0].overview_path;
      if (path && path.length > 0) {
        const midPoint = path[Math.floor(path.length / 2)];
        if (!routeInfoWindowRef.current) {
          routeInfoWindowRef.current = new google.maps.InfoWindow({ disableAutoPan: true });
        }
        routeInfoWindowRef.current.setContent(`
          <div style="padding: 4px; font-family: sans-serif; text-align: center; min-width: 70px;">
            <div style="color: #ea4335; font-weight: bold; font-size: 14px; display: flex; align-items: center; justify-content: center;">
              🚗 ${leg.duration.text}
            </div>
            <div style="color: #6b7280; font-size: 12px; margin-top: 2px;">
              ${leg.distance.text}
            </div>
          </div>
        `);
        routeInfoWindowRef.current.setPosition(midPoint);
        routeInfoWindowRef.current.open(mapRef.current);
      }
    } else {
      directionsRendererRef.current.setDirections({ routes: [] } as any);
      if (routeInfoWindowRef.current) routeInfoWindowRef.current.close();

      // Simple fallback polyline if no directions but both coords exist
      if (pickupCoords && dropCoords) {
        if (!polylineRef.current) {
          polylineRef.current = new google.maps.Polyline({
            geodesic: true,
            strokeColor: '#2563eb',
            strokeOpacity: 0.9,
            strokeWeight: 5,
            map: mapRef.current,
          });
        }
        polylineRef.current.setPath([pickupCoords, dropCoords]);
      } else {
        if (polylineRef.current) { polylineRef.current.setMap(null); polylineRef.current = null; }
      }
    }

    // Custom SVGs for Pick and Drop markers to match UI precisely
    const pickupSvg = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8" fill="white" stroke="#2563eb" stroke-width="4" />
        <circle cx="12" cy="12" r="3" fill="#2563eb" />
      </svg>
    `);

    const dropSvg = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="36" viewBox="0 0 24 36">
        <path fill="#ea4335" d="M12 0C5.373 0 0 5.373 0 12c0 7.828 10.635 22.868 11.234 23.692a.998.998 0 001.532 0C13.365 34.868 24 19.828 24 12c0-6.627-5.373-12-12-12z" />
        <circle cx="12" cy="12" r="4" fill="#600000" />
      </svg>
    `);

    // Pickup marker
    if (pickupCoords) {
      if (!pickupMarkerRef.current) {
        pickupMarkerRef.current = new google.maps.Marker({
          map: mapRef.current,
          title: 'Pickup',
          icon: { url: pickupSvg, anchor: new google.maps.Point(12, 12) },
          zIndex: 20,
        });
      }
      pickupMarkerRef.current.setPosition(pickupCoords);
    } else {
      if (pickupMarkerRef.current) { pickupMarkerRef.current.setMap(null); pickupMarkerRef.current = null; }
    }

    // Drop marker
    if (dropCoords) {
      if (!dropMarkerRef.current) {
        dropMarkerRef.current = new google.maps.Marker({
          map: mapRef.current,
          title: 'Drop',
          icon: { url: dropSvg, anchor: new google.maps.Point(12, 36) },
          zIndex: 20,
        });
      }
      dropMarkerRef.current.setPosition(dropCoords);
    } else {
      if (dropMarkerRef.current) { dropMarkerRef.current.setMap(null); dropMarkerRef.current = null; }
    }

    // Fit bounds
    if (pickupCoords && dropCoords) {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(pickupCoords);
      bounds.extend(dropCoords);
      mapRef.current.fitBounds(bounds, { top: 60, bottom: 60, left: 60, right: 60 });
    } else if (pickupCoords) {
      mapRef.current.panTo(pickupCoords);
      mapRef.current.setZoom(14);
    }
  }, [mapReady, pickupCoords, dropCoords, directions]);

  // 4. Fetch nearby cabs
  useEffect(() => {
    if (!pickupCoords) return;

    const fetchCabs = async () => {
      try {
        const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').trim();
        const res = await fetch(
          `${apiUrl}/tracking/nearby?lat=${pickupCoords.lat}&lng=${pickupCoords.lng}&radius=10`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.cabs)) {
          const positions = data.cabs
            .map((cab: any, i: number) => ({
              id: String(cab.driverId || `cab_${i}`),
              lat: Number(cab.lat),
              lng: Number(cab.lng),
            }))
            .filter((p: any) => !isNaN(p.lat) && !isNaN(p.lng));
          setVehiclePositions(positions);
        }
      } catch {
        // silently ignore
      }
    };

    fetchCabs();
    const interval = setInterval(fetchCabs, 5000);
    return () => clearInterval(interval);
  }, [pickupCoords]);

  // 5. Draw cab markers
  useEffect(() => {
    if (!mapRef.current || !mapReady) return;
    const google = (window as any).google;
    if (!google?.maps) return;

    cabMarkersRef.current.forEach((m) => m.setMap(null));
    cabMarkersRef.current = [];

    vehiclePositions.forEach((pos) => {
      const marker = new google.maps.Marker({
        position: { lat: pos.lat, lng: pos.lng },
        map: mapRef.current,
        title: `Cab ${pos.id}`,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#f59e0b',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });
      cabMarkersRef.current.push(marker);
    });
  }, [vehiclePositions, mapReady]);

  // Clean up watchers and markers on unmount
  useEffect(() => {
    return () => {
      if (userMarkerRef.current) {
        userMarkerRef.current.setMap(null);
        userMarkerRef.current = null;
      }
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Geolocation watch effect
  useEffect(() => {
    if (!isTracking) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!('geolocation' in navigator)) {
      console.warn('Geolocation not supported in this browser');
      setIsTracking(false);
      return;
    }

    const successCallback = (pos: GeolocationPosition) => {
      const { latitude, longitude } = pos.coords;
      const coords = { lat: latitude, lng: longitude };
      setUserCoords(coords);

      // Pan map if tracking mode is active and map is ready
      if (mapRef.current && mapReady && !mapFailed) {
        mapRef.current.panTo(coords);
        if (mapRef.current.getZoom() < 15) {
          mapRef.current.setZoom(16);
        }
      }
    };

    const errorCallback = (err: GeolocationPositionError) => {
      console.error('Error watching location:', err);
      setIsTracking(false);
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      successCallback,
      errorCallback,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isTracking, mapReady, mapFailed]);

  // Draw / update user location pulsing marker
  useEffect(() => {
    if (!mapRef.current || !mapReady || !userCoords) return;
    const google = (window as any).google;
    if (!google?.maps) return;

    const userMarkerSvg = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="16" fill="#2563eb" opacity="0.2">
          <animate attributeName="r" values="8;16;8" dur="2.5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.4;0;0.4" dur="2.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="20" cy="20" r="8" fill="white" stroke="#2563eb" stroke-width="2.5" />
        <circle cx="20" cy="20" r="4.5" fill="#2563eb" />
      </svg>
    `);

    if (!userMarkerRef.current) {
      userMarkerRef.current = new google.maps.Marker({
        map: mapRef.current,
        position: userCoords,
        title: 'My Location',
        icon: {
          url: userMarkerSvg,
          anchor: new google.maps.Point(20, 20),
        },
        zIndex: 100,
      });
    } else {
      userMarkerRef.current.setPosition(userCoords);
    }
  }, [userCoords, mapReady]);

  // Periodically send user location to Redis backend
  useEffect(() => {
    if (!isTracking || !userCoords) return;

    const reportLocation = async () => {
      try {
        const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').trim();
        const userId = user?.id || 'passenger_anonymous';
        await fetch(`${apiUrl}/tracking/user/update`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId,
            lat: userCoords.lat,
            lng: userCoords.lng,
          }),
        });
      } catch (err) {
        console.error('Failed to report user location to backend:', err);
      }
    };

    reportLocation();
    const interval = setInterval(reportLocation, 5000);
    return () => clearInterval(interval);
  }, [userCoords, isTracking, user?.id]);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-sm border border-border">

      {/* ── Always-visible iframe base layer ─────────────────────────────────── */}
      <iframe
        key={iframeUrl}
        src={iframeUrl}
        title="Google map"
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
          mapTilesLoaded && !mapFailed ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        style={{ border: 0, minHeight: '300px' }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />

      {/* ── Interactive JS map (overlaid once tiles actually paint) ───────────── */}
      <div
        ref={mapContainerRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${
          mapTilesLoaded && !mapFailed ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        style={{ minHeight: '300px' }}
      />

      {/* Loading spinner */}
      {(!mapReady && !mapFailed) && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-muted/80 rounded-2xl">
          <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4" />
          <p className="text-sm font-medium text-muted-foreground">Loading Map…</p>
        </div>
      )}

      {/* Re-centre (My Location) control */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-[1000]">
        <button
          type="button"
          className={`w-10 h-10 rounded-xl shadow-md border flex items-center justify-center transition-all duration-300 ${
            isTracking
              ? 'bg-blue-600 border-blue-700 text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 animate-pulse'
              : 'bg-white/90 backdrop-blur hover:bg-white border-gray-200 text-blue-500 hover:text-blue-600'
          }`}
          onClick={() => {
            setIsTracking(true);
            
            // Define target coordinates: tracked user location or pickup point
            let targetCoords: LatLng | null = null;
            if (userCoords) {
              targetCoords = userCoords;
            } else if (pickupCoords) {
              targetCoords = pickupCoords;
            }

            if (targetCoords) {
              animatePanAndZoom(targetCoords, 16);
            }

            // Immediately request high accuracy current location if geolocation is supported
            if ('geolocation' in navigator) {
              navigator.geolocation.getCurrentPosition(
                (pos) => {
                  const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                  setUserCoords(coords);
                  setIsTracking(true);
                  animatePanAndZoom(coords, 16);
                },
                (err) => {
                  console.error('Error fetching immediate location:', err);
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
              );
            }
          }}
          title="Re-centre and Zoom on Location"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="7"></circle>
            <circle cx="12" cy="12" r="3" fill="currentColor"></circle>
            <line x1="12" y1="2" x2="12" y2="5"></line>
            <line x1="12" y1="19" x2="12" y2="22"></line>
            <line x1="2" y1="12" x2="5" y2="12"></line>
            <line x1="19" y1="12" x2="22" y2="12"></line>
          </svg>
        </button>
      </div>
    </div>
  );
};

export default RideMap;
