import React, { useState, useEffect, useRef } from 'react';
import { Phone, Star, X, MessageSquare } from 'lucide-react';
import { GoogleMap, Marker as GMarker, useJsApiLoader, DirectionsRenderer } from '@react-google-maps/api';
import { ErrorBoundary } from './ErrorBoundary';
import { DriverInfo, VehicleType } from '../../data/routes';
import { getTopDownCarSvg } from './RideMap';
import { ttsService } from '../../services/ttsService';
import { io } from 'socket.io-client';
import { useSmoothMarker } from '../../hooks/useSmoothMarker';

interface RideTrackerProps {
  driver: DriverInfo;
  vehicleType?: VehicleType;
  pickup: string;
  destination: string;
  fare: number;
  distanceKm: number;
  durationHrs: number;
  onClose: () => void;
  pickupCoords: { lat: number; lng: number };
  destCoords: { lat: number; lng: number };
  cabStartCoords?: { lat: number; lng: number };
  directions?: google.maps.DirectionsResult;
}

type RideStage = 'driver_assigned' | 'driver_arriving' | 'driver_arrived' | 'ride_started' | 'ride_completed';

const libraries: ("places")[] = ["places"];

const RideTracker: React.FC<RideTrackerProps> = ({
  driver, vehicleType, pickup, destination, fare, distanceKm, durationHrs, onClose, pickupCoords, destCoords, cabStartCoords, directions
}) => {
  const [stage, setStage] = useState<RideStage>('driver_assigned');
  const [driverEta, setDriverEta] = useState(Math.floor(Math.random() * 10) + 5);
  const [rideProgress, setRideProgress] = useState(0);
  const [otp, setOtp] = useState<string>(Math.floor(1000 + Math.random() * 9000).toString());
  
  const [driverLat, setDriverLat] = useState(cabStartCoords?.lat ?? ((pickupCoords?.lat ?? 19.9975) + (Math.random() - 0.5) * 0.05));
  const [driverLng, setDriverLng] = useState(cabStartCoords?.lng ?? ((pickupCoords?.lng ?? 73.7898) + (Math.random() - 0.5) * 0.05));
  const [initialDriverCoords] = useState({ lat: driverLat, lng: driverLng });
  
  const { position: animatedPosition, bearing } = useSmoothMarker(driverLat, driverLng, 2000);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: apiKey,
    libraries
  });

  const [mapFailed, setMapFailed] = useState(false);
  const [mapTilesLoaded, setMapTilesLoaded] = useState(false);
  const [driverRoute, setDriverRoute] = useState<google.maps.DirectionsResult | null>(null);
  const [mapLayerMode, setMapLayerMode] = useState<'roadmap' | 'hybrid'>('roadmap');
  const mapRef = useRef<google.maps.Map | null>(null);

  useEffect(() => {
    if (window.google && window.google.maps) {
      const directionsService = new window.google.maps.DirectionsService();
      directionsService.route(
        {
          origin: initialDriverCoords,
          destination: pickupCoords || { lat: 19.9975, lng: 73.7898 },
          travelMode: window.google.maps.TravelMode.DRIVING,
        },
        (result, status) => {
          if (status === window.google.maps.DirectionsStatus.OK && result) {
            setDriverRoute(result);
          }
        }
      );
    }
  }, [initialDriverCoords, pickupCoords, isLoaded]);

  useEffect(() => {
    const previousAuthFailure = (window as any).gm_authFailure;
    (window as any).gm_authFailure = () => {
      setMapFailed(true);
      if (typeof previousAuthFailure === 'function') {
        previousAuthFailure();
      }
    };
    return () => {
      (window as any).gm_authFailure = previousAuthFailure;
    };
  }, []);

  // Set the map center tracking the driver
  const mapCenter = animatedPosition;

  // Real-time ride tracking via Socket.io
  useEffect(() => {
    let hasArrived = false;
    const socket = io(import.meta.env.VITE_BACKEND_URL || '');

    socket.on('connect', () => {
      console.log('🔗 Connected to Live Tracking');
      // Using driver id as trip id for this demo
      socket.emit('join-trip', driver.id);
    });

    socket.on('tripUpdate', (data) => {
      console.log('📍 Live location update:', data);
      setDriverLat(Number(data.lat));
      setDriverLng(Number(data.lng));
      
      setStage(prev => {
        if (prev === 'driver_assigned') {
          setDriverEta(e => {
            const newEta = Math.max(0, e - 1);
            if (newEta <= 1) return 1; // triggers arriving
            return newEta;
          });
          if (driverEta <= 1) return 'driver_arriving';
          return prev;
        }
        if (prev === 'driver_arriving') {
          return 'driver_arrived';
        }
        if (prev === 'driver_arrived') {
          if (!hasArrived) {
            hasArrived = true;
            ttsService.speak("Your cab has arrived at the pickup point.");
            setTimeout(() => {
              alert("Your cab has arrived at the pickup point!");
            }, 300);
          }
          return 'driver_arrived';
        }
        return prev;
      });
    });

    return () => { 
      socket.disconnect();
    };
  }, [driver.id, driverEta]);

  const stageInfo: Record<RideStage, { label: string; color: string; description: string }> = {
    driver_assigned: { label: 'Driver Assigned', color: 'bg-primary', description: `${driver.name} is on the way` },
    driver_arriving: { label: 'Driver Nearby', color: 'bg-primary', description: 'Your driver is almost there' },
    driver_arrived: { label: 'Arrived at Pickup', color: 'bg-primary', description: 'The ride is arrived in pick up destination.' },
    ride_started: { label: 'Ride in Progress', color: 'bg-primary', description: `${Math.round(rideProgress)}% completed` },
    ride_completed: { label: 'Ride Completed', color: 'bg-primary', description: 'You have reached your destination!' },
  };

  const regenerateOtp = () => {
    setOtp(Math.floor(1000 + Math.random() * 9000).toString());
  };

  const shareOtp = () => {
    const text = `Hi ${driver.name}, my ride OTP is ${otp}.`;
    window.open(`https://wa.me/${driver.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const current = stageInfo[stage];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card w-[95vw] md:w-[85vw] max-w-[950px] h-[85vh] md:h-[650px] max-h-[750px] rounded-[2rem] shadow-2xl overflow-hidden border border-border/50 flex flex-col md:flex-row font-sans">
        
        {/* Left Side: Map */}
        <div className="w-full md:w-[55%] h-[40%] md:h-full relative border-b md:border-b-0 md:border-r border-border/50 bg-muted flex flex-col">
          {/* Header Overlay */}
          <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/90 via-black/60 to-transparent p-5 md:p-6 text-white pointer-events-none">
            <div className="flex items-center gap-2 mb-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${current.color} animate-pulse shadow-[0_0_10px_rgba(0,0,0,0.5)]`} />
              <span className="text-xs font-bold uppercase tracking-widest text-white/90 drop-shadow-md">{current.label}</span>
            </div>
            <p className="text-white/80 text-xs font-medium drop-shadow-md">{current.description}</p>
          </div>
          
          <div className="flex-1 relative w-full block overflow-hidden rounded-bl-[2rem] md:rounded-bl-none">
            {/* Fallback iframe */}
            <iframe
              title="Google map fallback"
              src={`https://maps.google.com/maps?saddr=${initialDriverCoords.lat},${initialDriverCoords.lng}&daddr=${pickupCoords?.lat ?? 19.9975},${pickupCoords?.lng ?? 73.7898}&z=13&output=embed`}
              className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
                isLoaded && mapTilesLoaded && !mapFailed ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />

            {isLoaded && !mapFailed && (
              <div className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${
                mapTilesLoaded ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}>
                <ErrorBoundary>
                  <GoogleMap
                    mapContainerStyle={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
                    center={animatedPosition}
                    zoom={16}
                    onLoad={(map) => {
                      mapRef.current = map;
                      google.maps.event.addListenerOnce(map, 'tilesloaded', () => {
                        setMapTilesLoaded(true);
                      });
                    }}
                    options={{
                      disableDefaultUI: true,
                      mapTypeId: mapLayerMode,
                      styles: mapLayerMode === 'roadmap' ? [
                        { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
                        { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
                        { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
                        { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
                        { featureType: 'poi', stylers: [{ visibility: 'off' }] },
                        { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
                        { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#212a37' }] },
                        { featureType: 'transit', stylers: [{ visibility: 'off' }] },
                        { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
                      ] : undefined
                    }}
                  >
                    <GMarker 
                      position={animatedPosition} 
                      icon={{
                        url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(getTopDownCarSvg(vehicleType?.id || 'sedan', bearing))}`,
                        scaledSize: window.google ? new window.google.maps.Size(40, 80) : undefined,
                        anchor: window.google ? new window.google.maps.Point(20, 40) : undefined,
                      }} 
                    />
                    <GMarker 
                      position={{ lat: pickupCoords?.lat ?? 19.9975, lng: pickupCoords?.lng ?? 73.7898 }} 
                      icon={{
                        path: window.google ? window.google.maps.SymbolPath.CIRCLE : '',
                        scale: 6,
                        fillColor: "#10b981",
                        fillOpacity: 1,
                        strokeWeight: 2,
                        strokeColor: "#ffffff"
                      }} 
                    />
                    {driverRoute && (
                      <DirectionsRenderer
                        directions={driverRoute}
                        options={{
                          suppressMarkers: true,
                          polylineOptions: {
                            strokeColor: "#3b82f6", // Blue color
                            strokeOpacity: 0.8,
                            strokeWeight: 5,
                          },
                        }}
                      />
                    )}
                  </GoogleMap>
                </ErrorBoundary>
              </div>
            )}
            
            {/* Custom Map Type Control */}
            {isLoaded && !mapFailed && (
              <div className="absolute bottom-[4.5rem] left-4 z-30">
                <button
                  type="button"
                  onClick={() => {
                    const newMode = mapLayerMode === 'hybrid' ? 'roadmap' : 'hybrid';
                    setMapLayerMode(newMode);
                    if (mapRef.current) {
                      mapRef.current.setMapTypeId(newMode);
                    }
                  }}
                  className="group relative w-[3.25rem] h-[3.25rem] rounded-[14px] overflow-hidden shadow-lg border-2 border-white bg-white hover:scale-105 transition-transform duration-200"
                  title={mapLayerMode === 'hybrid' ? "Switch to Map" : "Switch to Satellite"}
                >
                  <div 
                    className="absolute inset-0 bg-cover bg-center transition-all duration-300"
                    style={{ 
                      backgroundImage: mapLayerMode === 'hybrid' 
                        ? "url('https://mt0.google.com/vt/lyrs=m&x=5775&y=3655&z=13')"
                        : "url('https://mt0.google.com/vt/lyrs=s&x=5775&y=3655&z=13')"
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/80 to-transparent" />
                  <span className="absolute bottom-1 left-0 right-0 text-[10px] font-bold text-white tracking-wide text-center drop-shadow-md pb-[2px]">
                    {mapLayerMode === 'hybrid' ? 'Map' : 'Satellite'}
                  </span>
                </button>
              </div>
            )}
            
            {loadError && (
               <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-20">
                 <span className="text-red-500 text-sm font-medium bg-card px-3 py-1 rounded">Error loading Maps API</span>
               </div>
            )}
          </div>
          <div className="absolute bottom-3 right-3 bg-black/40 backdrop-blur-md rounded-full px-4 py-1.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(0,0,0,0.5)] z-10 flex items-center gap-2 border border-white/10">
            <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
            Live Tracking
          </div>
        </div>

        {/* Right Side: Details */}
        <div className="w-full md:w-[45%] h-[60%] md:h-full overflow-y-auto p-5 md:p-6 relative flex flex-col bg-card/95 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <button onClick={onClose} className="absolute top-5 right-5 text-muted-foreground hover:text-foreground transition-all z-20 bg-muted/50 rounded-full p-1.5 hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
          
          <div className="flex-1 mt-2">
            {/* Driver Card */}
            <div className="flex items-center gap-4 mb-5 bg-muted/20 p-3 rounded-2xl border border-border/30">
              <div className="relative shrink-0">
                <img
                  src={driver.avatar}
                  alt={driver.name}
                  className="h-14 w-14 rounded-full object-cover border-2 border-card shadow-sm"
                />
                <div className={`absolute bottom-0 right-0 h-5 w-5 rounded-full border-2 border-card flex items-center justify-center text-[10px] font-bold ${
                  driver.gender === 'male' ? 'bg-blue-500 text-white' : 'bg-pink-500 text-white'
                }`}>
                  {driver.gender === 'male' ? '♂' : '♀'}
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-foreground tracking-tight">{driver.name}</h3>
                <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                  <span className="flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-md font-bold">
                    <Star className="h-3 w-3 fill-primary text-primary" />
                    {driver.rating}
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">{driver.totalRides} rides</span>
                  <span className="text-xs font-medium text-muted-foreground">{driver.experience} yrs exp</span>
                </div>
              </div>
            </div>

            {/* Vehicle Details */}
            <div className="bg-muted/40 rounded-xl p-4 mb-5 flex gap-5 items-center border border-border/40">
              {vehicleType && (
                <div className="w-16 h-16 shrink-0 flex items-center justify-center bg-card rounded-xl border border-border/50 p-2 hidden sm:flex shadow-sm">
                  <img 
                    src={`/vehicle_details/${vehicleType.id}.png`} 
                    alt={vehicleType.name} 
                    className="w-full h-full object-contain drop-shadow-sm" 
                  />
                </div>
              )}
              <div className="flex-1 grid grid-cols-2 gap-y-4 gap-x-3">
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-1">Vehicle</p>
                  <p className="text-xs font-semibold text-foreground truncate">{driver.vehicleName}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-1">Number Plate</p>
                  <p className="text-xs font-bold text-foreground tracking-wider bg-muted inline-block px-1.5 py-0.5 rounded border border-border/50">{driver.vehicleNumber}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-1">Color</p>
                  <p className="text-xs font-semibold text-foreground">{driver.vehicleColor}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-1">Contact</p>
                  <p className="text-xs font-semibold text-foreground">{driver.phone}</p>
                </div>
              </div>
            </div>

            {/* Trip Details */}
            <div className="space-y-3 mb-5 bg-card rounded-xl p-4 border border-border/50 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="flex flex-col items-center gap-1 mt-1 shrink-0">
                  <div className="h-2.5 w-2.5 rounded-full bg-primary/20 flex items-center justify-center">
                    <div className="h-1 w-1 rounded-full bg-primary" />
                  </div>
                  <div className="w-[2px] h-6 bg-border" />
                  <div className="h-2.5 w-2.5 rounded-full bg-emerald/20 flex items-center justify-center">
                    <div className="h-1 w-1 rounded-full bg-emerald" />
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">{pickup}</p>
                  <p className="text-sm text-muted-foreground mt-3">{destination}</p>
                </div>
              </div>
            </div>

            {/* Fare & Stats */}
            <div className="flex items-center justify-between bg-primary/5 rounded-xl p-4 mb-5 border border-primary/10">
              <div>
                <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-1">Total Fare</p>
                <p className="text-xl font-bold text-foreground">₹{fare}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium text-muted-foreground mb-1.5">{distanceKm} km · ~{durationHrs}h</p>
                {stage !== 'driver_arrived' && (
                  <p className="text-xs font-bold text-primary animate-pulse bg-primary/10 px-2 py-0.5 rounded-full inline-block">ETA: {driverEta} min</p>
                )}
                {stage === 'driver_arrived' && (
                  <p className="text-xs font-bold text-emerald bg-emerald/10 px-2 py-0.5 rounded-full inline-block">Arrived</p>
                )}
              </div>
            </div>

            {/* OTP Section (Only shows when arrived) */}
            {stage === 'driver_arrived' && (
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-5 text-center shadow-sm">
                <p className="text-[11px] font-bold text-primary mb-2 uppercase tracking-[0.15em]">Share OTP to Start Ride</p>
                <div className="text-3xl font-black text-foreground tracking-[0.2em] mb-3 font-mono">
                  {otp}
                </div>
                <div className="flex gap-3 justify-center">
                  <button 
                    onClick={regenerateOtp}
                    className="px-4 py-2 text-[11px] font-bold rounded-lg bg-card border border-border hover:bg-muted transition-colors text-foreground"
                  >
                    Re-generate
                  </button>
                  <button 
                    onClick={shareOtp}
                    className="px-4 py-2 text-[11px] font-bold rounded-lg bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90 transition-colors flex items-center gap-1.5"
                  >
                    Share OTP <MessageSquare className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons Fixed at Bottom */}
          <div className="flex gap-3 pt-4 border-t border-border/50 mt-auto shrink-0 bg-card/95">
            <a href={`tel:${driver.phone.replace(/[^0-9+]/g, '')}`} className="flex-1 flex items-center justify-center gap-1.5 bg-foreground text-background font-bold py-2.5 rounded-lg hover:bg-foreground/90 transition-colors text-xs sm:text-sm">
              <Phone className="h-3.5 w-3.5" /> Call Driver
            </a>
            <a 
              href={`https://wa.me/${driver.phone.replace(/[^0-9]/g, '')}?text=Hi%20${encodeURIComponent(driver.name)},%20I%20am%20waiting%20at%20${encodeURIComponent(pickup)}.`}
              target="_blank" 
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 bg-[#25D366]/10 text-[#25D366] font-bold py-2.5 rounded-lg hover:bg-[#25D366]/20 transition-colors text-xs sm:text-sm border border-[#25D366]/20"
            >
              <MessageSquare className="h-3.5 w-3.5" /> Message
            </a>
          </div>
        </div>

      </div>
    </div>
  );
};

export default RideTracker;
