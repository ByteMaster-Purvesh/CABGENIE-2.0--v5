import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Layers } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useJsApiLoader } from '@react-google-maps/api';

interface LatLng {
  lat: number;
  lng: number;
}

interface RideMapProps {
  pickupCoords: LatLng | null;
  dropCoords: LatLng | null;
  pickupLocationName?: string;
  dropLocationName?: string;
  directions?: any;
  onMapClick?: (coords: LatLng) => void;
  nearbyCabs?: any[];
  isMapLoaded?: boolean;
  bookedCab?: any;
  bookingStatus?: string;
}

const libraries: ("places")[] = ["places"];

// Icon map for categories
export const categoryIconMap: Record<string, string> = {
  bike: '/vehicles_maps/bike.png',
  auto: '/vehicles_maps/auto.png',
  mini: '/vehicles_maps/mini.png',
  sedan: '/vehicles_maps/sedan.png',
  suv: '/vehicles_maps/suv.png',
  premium: '/vehicles_maps/premium.png',
  minibus: '/vehicles_maps/tempo.png',
};

export const getTopDownCarSvg = (category: string, rotation: number = 0) => {
  let color = '#EAB308'; // Default yellow
  if (category === 'premium' || category === 'suv') color = '#1E293B'; // Dark for premium
  else if (category === 'bike') color = '#EF4444'; // Red for bike
  else if (category === 'auto') color = '#22C55E'; // Green for auto
  else if (category === 'mini') color = '#3B82F6'; // Blue for mini
  else if (category === 'sedan') color = '#F8FAFC'; // White for sedan

  let svg = '';
  if (category === 'bike') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200" width="40" height="80">
      <g transform="rotate(${rotation}, 50, 100)">
        <!-- Shadow -->
        <rect x="30" y="15" width="30" height="170" rx="10" fill="rgba(0,0,0,0.3)" />
        <!-- Bike Body -->
        <rect x="35" y="20" width="30" height="160" rx="10" fill="${color}" />
        <!-- Rider Seat / Engine -->
        <circle cx="50" cy="90" r="15" fill="#111" />
        <!-- Handlebars -->
        <rect x="25" y="45" width="50" height="5" fill="#333" rx="2" />
        <circle cx="50" cy="30" r="12" fill="#444" />
      </g>
    </svg>`;
  } else if (category === 'auto') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200" width="40" height="80">
      <g transform="rotate(${rotation}, 50, 100)">
        <!-- Shadow -->
        <path d="M15 35 L85 35 L95 165 L5 165 Z" fill="rgba(0,0,0,0.3)" />
        <!-- Auto Body -->
        <path d="M20 40 L80 40 L90 160 L10 160 Z" fill="${color}" />
        <!-- Roof pattern -->
        <rect x="25" y="55" width="50" height="90" fill="#fbbf24" rx="5" />
        <rect x="30" y="50" width="40" height="15" fill="#333" />
      </g>
    </svg>`;
  } else {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200" width="40" height="80">
      <g transform="rotate(${rotation}, 50, 100)">
        <!-- Shadow -->
        <rect x="5" y="5" width="90" height="190" rx="20" fill="rgba(0,0,0,0.3)" />
        <!-- Car Body -->
        <rect x="10" y="10" width="80" height="180" rx="20" fill="${color}" stroke="#333" stroke-width="2" />
        <!-- Windshield -->
        <path d="M15 60 L85 60 L75 100 L25 100 Z" fill="#1e293b" />
        <!-- Rear Window -->
        <path d="M20 160 L80 160 L70 140 L30 140 Z" fill="#1e293b" />
        <!-- Headlights -->
        <circle cx="25" cy="15" r="5" fill="#fef08a" />
        <circle cx="75" cy="15" r="5" fill="#fef08a" />
        <!-- Taillights -->
        <rect x="15" y="185" width="15" height="5" fill="#ef4444" rx="2" />
        <rect x="70" y="185" width="15" height="5" fill="#ef4444" rx="2" />
      </g>
    </svg>`;
  }

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const RideMap: React.FC<RideMapProps> = ({
  pickupCoords,
  dropCoords,
  pickupLocationName,
  dropLocationName,
  directions,
  onMapClick,
  nearbyCabs,
  isMapLoaded,
  bookedCab,
  bookingStatus,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const pickupMarkerRef = useRef<any>(null);
  const dropMarkerRef = useRef<any>(null);
  const polylineRef = useRef<any>(null);
  const directionsRendererRef = useRef<any>(null);
  const mapContainerDimRef = useRef<HTMLDivElement>(null);
  const overlaysRef = useRef<Record<string, any>>({});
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
  const [mapType, setMapType] = useState<'roadmap'>('roadmap');
  const [showMapLayers, setShowMapLayers] = useState(false);
  const [vehiclePositions, setVehiclePositions] = useState<
    Array<{ id: string; lat: number; lng: number }>
  >([]);
  const [trackedCabs, setTrackedCabs] = useState<any[]>([]);
  const [mapTilesLoaded, setMapTilesLoaded] = React.useState(false);
  const [dispatchRoute, setDispatchRoute] = useState<any>(null);
  const [mapLayerMode, setMapLayerMode] = useState<'roadmap' | 'hybrid'>('hybrid');
  const hasAnnouncedArrival = useRef(false);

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

  const iframeUrl = React.useMemo(() => {
    if ((pickupLocationName || pickupCoords) && (dropLocationName || dropCoords)) {
      const saddr = pickupCoords ? `${pickupCoords.lat},${pickupCoords.lng}` : encodeURIComponent(pickupLocationName || '');
      const daddr = dropLocationName ? encodeURIComponent(dropLocationName) : `${dropCoords?.lat},${dropCoords?.lng}`;
      return `https://maps.google.com/maps?saddr=${saddr}&daddr=${daddr}&t=h&output=embed`;
    }
    if (pickupLocationName || pickupCoords) {
      const q = pickupCoords ? `${pickupCoords.lat},${pickupCoords.lng}` : encodeURIComponent(pickupLocationName || '');
      return `https://maps.google.com/maps?q=${q}&z=13&t=h&output=embed`;
    }
    return `https://maps.google.com/maps?q=${nashikDefault.lat},${nashikDefault.lng}&z=13&t=h&output=embed`;
  }, [pickupCoords, dropCoords, pickupLocationName, dropLocationName]);

  // Revert to using mapFailed and mapTilesLoaded so we fallback to iframe when Google API key auth or tiles fail.
  const jsMapActive = mapTilesLoaded && !mapFailed && isMapLoaded;

  useEffect(() => {
    if (!isMapLoaded) return;
    
    // Store original auth failure handler to restore on unmount
    const previousAuthFailure = (window as any).gm_authFailure;
    (window as any).gm_authFailure = () => {
      console.error("Google Maps Authentication Failed.");
      setMapFailed(true);
    };

    const google = (window as any).google;
    if (google && google.maps && mapContainerRef.current && !mapRef.current) {
        const defaultCenter = pickupCoords || nashikDefault;

        try {
          const map = new google.maps.Map(mapContainerRef.current, {
            center: defaultCenter,
            zoom: 13,
            mapTypeId: mapLayerMode, 
            disableDefaultUI: true, 
            streetViewControl: true, // Enable Street View Pegman
            zoomControl: false,
            minZoom: 3,
            clickableIcons: false,
          });

          directionsRendererRef.current = new google.maps.DirectionsRenderer({
            polylineOptions: { strokeColor: '#1d4ed8', strokeOpacity: 0.9, strokeWeight: 6, zIndex: 10 },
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
      } catch (err) {
        console.error("Google Maps failed to initialize. Likely a RefererNotAllowedMapError.", err);
        setMapFailed(true);
      }
    }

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
  }, [isMapLoaded]); // runs once on mount when isMapLoaded becomes true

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
    if (bookingStatus === 'confirmed' && dispatchRoute && dispatchRoute.routes?.length > 0) {
      if (polylineRef.current) { polylineRef.current.setMap(null); polylineRef.current = null; }
      directionsRendererRef.current.setDirections(dispatchRoute);
      directionsRendererRef.current.setOptions({
        polylineOptions: { strokeColor: '#1d4ed8', strokeOpacity: 0.9, strokeWeight: 6 }
      });
      
      const leg = dispatchRoute.routes[0].legs[0];
      const path = dispatchRoute.routes[0].overview_path;
      if (path && path.length > 0) {
        const midPoint = path[Math.floor(path.length / 2)];
        if (!routeInfoWindowRef.current) {
          routeInfoWindowRef.current = new google.maps.InfoWindow({ disableAutoPan: true });
        }
        routeInfoWindowRef.current.setContent(`
          <div style="padding: 4px; font-family: sans-serif; text-align: center; min-width: 70px;">
            <div style="color: #2563eb; font-weight: bold; font-size: 14px; display: flex; align-items: center; justify-content: center;">
              🚕 Arriving in ${leg.duration.text}
            </div>
          </div>
        `);
        routeInfoWindowRef.current.setPosition(midPoint);
        routeInfoWindowRef.current.open(mapRef.current);
      }
    } else if (bookingStatus !== 'confirmed' && directions && directions.routes?.length > 0) {
      if (polylineRef.current) { polylineRef.current.setMap(null); polylineRef.current = null; }
      directionsRendererRef.current.setDirections(directions);
      directionsRendererRef.current.setOptions({
        polylineOptions: { strokeColor: '#1d4ed8', strokeOpacity: 0.9, strokeWeight: 6 }
      });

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
  }, [mapReady, pickupCoords, dropCoords, directions, bookingStatus, dispatchRoute]);

  // 4. Fetch nearby cabs from backend (used as fallback only when nearbyCabs prop is empty)
  useEffect(() => {
    if (!pickupCoords) return;
    // Skip API fetch if parent already provided nearbyCabs
    if (nearbyCabs && nearbyCabs.length > 0) return;

    const fetchCabs = async () => {
      try {
        const apiUrl = (import.meta.env.VITE_API_URL || '/api').trim();
        const res = await fetch(
          `${apiUrl}/tracking/nearby?lat=${pickupCoords.lat}&lng=${pickupCoords.lng}&radius=10`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.cabs)) {
          const positions = data.cabs
            .map((cab: any, i: number) => ({
              id: String(cab.driverId || cab.id || `cab_${i}`),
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
    const interval = setInterval(fetchCabs, 15000);
    return () => clearInterval(interval);
  }, [pickupCoords, nearbyCabs]);

  // 5. Initialize CabOverlay class and create overlays
  useEffect(() => {
    if (!mapRef.current || !mapReady) return;
    const google = (window as any).google;
    if (!google?.maps) return;

    // Create a custom OverlayView class for cab markers to support CSS rotation without floating on zoom/pan
    class CabOverlay extends google.maps.OverlayView {
      private position: any;
      private iconUrl: string;
      private heading: number;
      private category: string;
      private div: HTMLElement | null = null;
      private img: HTMLImageElement | null = null;
      private animationFrameId: number | null = null;

      constructor(position: any, iconUrl: string, heading: number, category: string) {
        super();
        this.position = position;
        this.iconUrl = iconUrl;
        this.heading = heading;
        this.category = category || 'sedan';
      }

      onAdd() {
        this.div = document.createElement('div');
        this.div.style.position = 'absolute';
        this.div.style.width = '40px';
        this.div.style.height = '40px';
        this.div.style.transform = 'translate(-50%, -50%)'; // center origin
        this.div.style.zIndex = '15';
        this.div.style.pointerEvents = 'none'; // let map handle clicks

        this.img = document.createElement('img');
        this.img.src = getTopDownCarSvg(this.category); // Use 2D/3D SVG instead of image file
        this.img.style.width = '100%';
        this.img.style.height = '100%';
        this.img.style.objectFit = 'contain';
        this.img.style.transform = `rotate(${this.heading}deg)`;
        this.img.style.filter = 'drop-shadow(0 4px 6px rgba(0,0,0,0.3))';

        this.div.appendChild(this.img);

        const panes = this.getPanes();
        if (panes) {
          (panes.markerLayer || panes.overlayMouseTarget).appendChild(this.div);
        }
      }

      draw() {
        if (!this.div) return;
        const overlayProjection = this.getProjection();
        if (!overlayProjection) return;
        
        const pos = overlayProjection.fromLatLngToDivPixel(this.position);
        if (pos) {
          this.div.style.left = pos.x + 'px';
          this.div.style.top = pos.y + 'px';
        }
      }

      onRemove() {
        if (this.animationFrameId !== null) {
          cancelAnimationFrame(this.animationFrameId);
        }
        if (this.div && this.div.parentNode) {
          this.div.parentNode.removeChild(this.div);
          this.div = null;
        }
      }

      update(lat: number, lng: number, heading: number) {
        const google = (window as any).google;
        
        if (!this.position) {
          this.position = new google.maps.LatLng(lat, lng);
          this.heading = heading;
          if (this.img) this.img.style.transform = `rotate(${heading}deg)`;
          this.draw();
          return;
        }

        const startLat = this.position.lat();
        const startLng = this.position.lng();
        const startHeading = this.heading;
        
        // Normalize rotation to take shortest path
        let diff = heading - startHeading;
        while (diff < -180) diff += 360;
        while (diff > 180) diff -= 360;
        const targetHeading = startHeading + diff;

        const startTime = performance.now();
        const duration = 1000; // 1s smooth glide

        const animate = (time: number) => {
          const elapsed = time - startTime;
          const progress = Math.min(elapsed / duration, 1);
          
          // easeOutCubic
          const easeProgress = 1 - Math.pow(1 - progress, 3);

          const currentLat = startLat + (lat - startLat) * easeProgress;
          const currentLng = startLng + (lng - startLng) * easeProgress;
          const currentHeading = startHeading + (targetHeading - startHeading) * easeProgress;

          this.position = new google.maps.LatLng(currentLat, currentLng);
          this.heading = currentHeading;
          
          if (this.img) {
            this.img.style.transform = `rotate(${currentHeading}deg)`;
          }
          this.draw();

          if (progress < 1) {
            this.animationFrameId = requestAnimationFrame(animate);
          }
        };

        if (this.animationFrameId !== null) {
          cancelAnimationFrame(this.animationFrameId);
        }
        this.animationFrameId = requestAnimationFrame(animate);
      }
    }

    // Clear existing markers
    Object.values(overlaysRef.current).forEach((m: any) => m.setMap(null));
    overlaysRef.current = {};

    // Prioritize nearbyCabs passed from Booking.tsx
    if (nearbyCabs && nearbyCabs.length > 0) {
      nearbyCabs.forEach((cab, index) => {
        const iconUrl = cab.iconMapPath || '/vehicles_maps/sedan.png';
        const heading = cab.heading || (index * 137.5) % 360;
        
        const overlay = new CabOverlay(new google.maps.LatLng(cab.lat, cab.lng), iconUrl, heading, cab.category);
        overlay.setMap(mapRef.current);
        overlaysRef.current[cab.id] = overlay;
      });
    }

    return () => {
      Object.values(overlaysRef.current).forEach((m: any) => m.setMap(null));
      overlaysRef.current = {};
    };
  }, [nearbyCabs, mapReady]);

  // 6. Sync ML trackedCabs to the Google Map overlays
  useEffect(() => {
    if (!mapRef.current || !mapReady) return;
    trackedCabs.forEach(cab => {
      const overlay = overlaysRef.current[cab.id];
      if (overlay) {
        overlay.update(cab.lat, cab.lng, cab.heading);
      }
    });
  }, [trackedCabs, mapReady]);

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
        const apiUrl = (import.meta.env.VITE_API_URL || '/api').trim();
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

  // ═══════════════════════════════════════════════════════════════════════════
  // HTML Overlay Cab Icons — shown on top of the IFRAME fallback map
  // When the JS Google Map is NOT available (mapFailed or tiles not loaded),
  // we render cab icons as absolutely-positioned HTML elements.
  // ═══════════════════════════════════════════════════════════════════════════
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = mapContainerDimRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerSize({ w: entry.contentRect.width, h: entry.contentRect.height });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Compute the map's approximate visible bounds for geo→pixel mapping.
  // The iframe embed centres on the midpoint of pickup+drop or pickup only.
  const mapBounds = useMemo(() => {
    const center = pickupCoords || nashikDefault;
    // Approximate the zoom level from the route span
    let latSpan = 0.04; // ~4.4 km default span
    let lngSpan = 0.04;
    if (pickupCoords && dropCoords) {
      const dLat = Math.abs(pickupCoords.lat - dropCoords.lat);
      const dLng = Math.abs(pickupCoords.lng - dropCoords.lng);
      // Add padding (30%) around the route
      latSpan = Math.max(dLat * 1.6, 0.02);
      lngSpan = Math.max(dLng * 1.6, 0.02);
    }
    const midLat = pickupCoords && dropCoords
      ? (pickupCoords.lat + dropCoords.lat) / 2
      : center.lat;
    const midLng = pickupCoords && dropCoords
      ? (pickupCoords.lng + dropCoords.lng) / 2
      : center.lng;

    return {
      north: midLat + latSpan / 2,
      south: midLat - latSpan / 2,
      east: midLng + lngSpan / 2,
      west: midLng - lngSpan / 2,
    };
  }, [pickupCoords, dropCoords]);

  // Convert geo coordinates to pixel position within the container
  const geoToPixel = (lat: number, lng: number) => {
    if (containerSize.w === 0 || containerSize.h === 0) return null;
    const { north, south, east, west } = mapBounds;
    const x = ((lng - west) / (east - west)) * containerSize.w;
    const y = ((north - lat) / (north - south)) * containerSize.h;
    // Only show if within the visible map area (with some padding)
    if (x < -20 || x > containerSize.w + 20 || y < -20 || y > containerSize.h + 20) return null;
    return { x, y };
  };

  useEffect(() => {
    if (bookingStatus === 'confirmed' && bookedCab && pickupCoords && trackedCabs.length > 0) {
      if (trackedCabs.length === 1 && trackedCabs[0].isDispatched) return;
      
      const targetCategory = bookedCab.vehicleType?.name?.toLowerCase() || 'mini';
      let selectedCab = trackedCabs.find(c => targetCategory.includes(c.category) || c.category.includes(targetCategory)) || trackedCabs[0];
      
      setTrackedCabs([{ ...selectedCab, isDispatched: true }]);
      
      if ((window as any).google && (window as any).google.maps) {
        const ds = new (window as any).google.maps.DirectionsService();
        ds.route({
          origin: { lat: Number(selectedCab.lat), lng: Number(selectedCab.lng) },
          destination: pickupCoords,
          travelMode: (window as any).google.maps.TravelMode.DRIVING
        }, (result: any, status: any) => {
          if (status === 'OK' && result) {
            setDispatchRoute(result);
            const path = result.routes[0].overview_path.map((p: any) => ({ lat: p.lat(), lng: p.lng() }));
            setTrackedCabs([{ ...selectedCab, isDispatched: true, path }]);
            hasAnnouncedArrival.current = false;
          }
        });
      }
    } else if (nearbyCabs && nearbyCabs.length > 0 && bookingStatus !== 'confirmed') {
      setTrackedCabs(nearbyCabs.map((cab, i) => ({
        ...cab,
        heading: (i * 137.5) % 360
      })));
      setDispatchRoute(null);
    }
  }, [nearbyCabs, bookingStatus, bookedCab, pickupCoords]);

  // ML Tracking Animation Loop
  useEffect(() => {
    if (trackedCabs.length === 0) return;
    
    let interval: NodeJS.Timeout;
    import('../../utils/mlTracking').then(({ trackingEngine }) => {
      interval = setInterval(() => {
        setTrackedCabs(prevCabs => prevCabs.map(cab => {
          if (cab.isDispatched && cab.path) {
             const nextCab = trackingEngine.moveAlongPath(cab, 0.00015);
             if (nextCab.reachedPickup && !hasAnnouncedArrival.current) {
               hasAnnouncedArrival.current = true;
               const utterance = new SpeechSynthesisUtterance("Your cab has arrived at the pickup destination.");
               window.speechSynthesis.speak(utterance);
             }
             return nextCab;
          }
          return bookingStatus === 'confirmed' ? cab : trackingEngine.predictNextLocation(cab);
        }));
      }, 1000);
    });

    return () => { if (interval) clearInterval(interval); };
  }, [trackedCabs.length, bookingStatus]);

  // Compute which cabs to show as HTML overlays
  const htmlOverlayCabs = useMemo(() => {
    return trackedCabs
      .map((cab) => {
        const pos = geoToPixel(cab.lat, cab.lng);
        if (!pos) return null;

        return {
          ...cab,
          px: pos.x,
          py: pos.y,
          iconUrl: getTopDownCarSvg(cab.category),
        };
      })
      .filter(Boolean);
  }, [trackedCabs, containerSize, mapBounds]);

  return (
    <div ref={mapContainerDimRef} className="relative w-full h-full rounded-2xl overflow-hidden shadow-sm border border-border">

      {/* ── Always-visible iframe base layer ─────────────────────────────────── */}
      <iframe
        key={iframeUrl}
        src={iframeUrl}
        title="Google map"
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
          jsMapActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        style={{ border: 0, minHeight: '300px' }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />

      {/* ── HTML Cab Icon Overlays on iframe ──────────────────────────────── */}
      {!jsMapActive && htmlOverlayCabs.length > 0 && (
        <div className="absolute inset-0 z-[10] pointer-events-none" style={{ minHeight: '300px' }}>
          {htmlOverlayCabs.map((cab: any) => (
            <div
              key={cab.id}
              className="absolute pointer-events-auto"
              style={{
                left: `${cab.px}px`,
                top: `${cab.py}px`,
                transform: 'translate(-50%, -50%)',
                zIndex: 15,
                transition: 'all 1s linear',
              }}
              title={`${cab.provider || 'CabGenie'} - ${cab.category}`}
            >
              <img
                src={cab.iconUrl}
                alt={cab.category}
                className="drop-shadow-lg"
                style={{
                  width: '36px',
                  height: '36px',
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))',
                  transform: `rotate(${cab.heading}deg)`,
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* ── Interactive JS map (overlaid once tiles actually paint) ───────────── */}
      <div
        ref={mapContainerRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${
          jsMapActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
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

      {/* Custom Map Type Control (Matches User Screenshot) */}
      <div className="absolute bottom-6 left-4 z-30">
        <button
          type="button"
          onClick={() => {
            const newMode = mapLayerMode === 'hybrid' ? 'roadmap' : 'hybrid';
            setMapLayerMode(newMode);
            if (mapRef.current) {
              mapRef.current.setMapTypeId(newMode);
            }
          }}
          className="group relative w-16 h-16 rounded-xl overflow-hidden shadow-lg border-2 border-white bg-white hover:scale-105 transition-transform duration-200"
          title={mapLayerMode === 'hybrid' ? "Switch to Map" : "Switch to Satellite"}
        >
          {/* Background image mimicking the layer */}
          <div 
            className="absolute inset-0 bg-cover bg-center transition-all duration-300"
            style={{ 
              backgroundImage: mapLayerMode === 'hybrid' 
                ? "url('https://mt0.google.com/vt/lyrs=m&x=5775&y=3655&z=13')" // Roadmap tile (Nashik area)
                : "url('https://mt0.google.com/vt/lyrs=s&x=5775&y=3655&z=13')" // Satellite tile (Nashik area)
            }}
          />
          {/* Gradient overlay for text readability */}
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
          
          <span className="absolute bottom-1 left-0 right-0 text-[11px] font-bold text-white tracking-wide text-center drop-shadow-md">
            {mapLayerMode === 'hybrid' ? 'Map' : 'Satellite'}
          </span>
        </button>
      </div>

      {/* Re-centre (My Location) control */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-30">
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
