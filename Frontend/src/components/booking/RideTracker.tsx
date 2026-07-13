import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Phone, Star, MapPin, Navigation, Clock, Shield, X, MessageSquare, AlertTriangle } from 'lucide-react';
import { GoogleMap, Marker as GMarker, DirectionsRenderer } from '@react-google-maps/api';
import { ErrorBoundary } from './ErrorBoundary';
import { DriverInfo, VehicleType } from '../../data/routes';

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
  directions?: google.maps.DirectionsResult;
}

type RideStage = 'driver_assigned' | 'driver_arriving' | 'driver_arrived' | 'ride_started' | 'ride_completed';

const RideTracker: React.FC<RideTrackerProps> = ({
  driver, vehicleType, pickup, destination, fare, distanceKm, durationHrs, onClose, pickupCoords, destCoords, directions
}) => {
  const [stage, setStage] = useState<RideStage>('driver_assigned');
  const [driverEta, setDriverEta] = useState(Math.floor(Math.random() * 10) + 5);
  const [rideProgress, setRideProgress] = useState(0);
  const [driverLat, setDriverLat] = useState(pickupCoords.lat + (Math.random() - 0.5) * 0.05);
  const [driverLng, setDriverLng] = useState(pickupCoords.lng + (Math.random() - 0.5) * 0.05);
  const [mapUrl, setMapUrl] = useState('');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Set the map center tracking the driver
  const mapCenter = { lat: driverLat, lng: driverLng };

  // Simulate ride progression
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setStage(prev => {
        if (prev === 'driver_assigned') {
          setDriverEta(e => Math.max(0, e - 1));
          // Move driver toward pickup
          setDriverLat(lat => lat + (pickupCoords.lat - lat) * 0.15);
          setDriverLng(lng => lng + (pickupCoords.lng - lng) * 0.15);
          if (driverEta <= 1) return 'driver_arriving';
          return prev;
        }
        if (prev === 'driver_arriving') return 'driver_arrived';
        if (prev === 'driver_arrived') return 'ride_started';
        if (prev === 'ride_started') {
          setRideProgress(p => {
            const next = p + Math.random() * 8 + 2;
            // Move driver toward destination
            setDriverLat(lat => lat + (destCoords.lat - lat) * 0.08);
            setDriverLng(lng => lng + (destCoords.lng - lng) * 0.08);
            if (next >= 100) return 100;
            return next;
          });
          if (rideProgress >= 100) return 'ride_completed';
          return prev;
        }
        return prev;
      });
    }, 3000);

    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [driverEta, rideProgress, pickupCoords, destCoords]);

  const stageInfo: Record<RideStage, { label: string; color: string; description: string }> = {
    driver_assigned: { label: 'Driver Assigned', color: 'bg-primary', description: `${driver.name} is on the way` },
    driver_arriving: { label: 'Driver Nearby', color: 'bg-primary', description: 'Your driver is almost there' },
    driver_arrived: { label: 'Driver Arrived', color: 'bg-emerald', description: 'Your driver is waiting at pickup' },
    ride_started: { label: 'Ride in Progress', color: 'bg-emerald', description: `${Math.round(rideProgress)}% completed` },
    ride_completed: { label: 'Ride Completed', color: 'bg-primary', description: 'You have reached your destination!' },
  };

  const current = stageInfo[stage];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[95vh] overflow-y-auto border border-border">
        {/* Header */}
        <div className="bg-gradient-luxury p-6 text-white relative">
          <button onClick={onClose} className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors">
            <X className="h-6 w-6" />
          </button>
          <div className="flex items-center gap-2 mb-2">
            <span className={`h-2.5 w-2.5 rounded-full ${current.color} animate-pulse`} />
            <span className="text-sm font-semibold uppercase tracking-wider font-body">{current.label}</span>
          </div>
          <p className="text-white/70 text-sm font-body">{current.description}</p>
          
          {/* Progress bar */}
          {stage === 'ride_started' && (
            <div className="mt-4">
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-gold rounded-full transition-all duration-1000" style={{ width: `${rideProgress}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Map */}
        <div className="h-56 relative w-full border-b border-border">
          <ErrorBoundary>
            <GoogleMap
              mapContainerStyle={{ width: '100%', height: '100%' }}
              center={mapCenter}
              zoom={15}
              options={{
                disableDefaultUI: true,
                styles: [
                  { elementType: 'geometry', stylers: [{ color: '#f5f5f5' }] },
                  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
                  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#c9c9c9' }] }
                ]
              }}
            >
              {directions && (
                <DirectionsRenderer 
                  directions={directions} 
                  options={{
                    polylineOptions: { strokeColor: '#2563eb', strokeOpacity: 0.8, strokeWeight: 5 },
                    suppressMarkers: false
                  }}
                />
              )}
              <GMarker 
                position={{ lat: driverLat, lng: driverLng }} 
                icon={{
                  url: vehicleType ? `/vehicle_details/${vehicleType.id}.png` : 'https://maps.google.com/mapfiles/ms/icons/cabs.png',
                  scaledSize: window.google ? new window.google.maps.Size(40, 40) : undefined,
                }} 
              />
            </GoogleMap>
          </ErrorBoundary>
          <div className="absolute bottom-3 right-3 bg-card/90 backdrop-blur-sm rounded-lg px-3 py-1.5 text-xs font-medium text-foreground border border-border font-body shadow-md">
            📍 Live Tracking
          </div>
        </div>

        {/* Driver Card */}
        <div className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="relative">
              <img
                src={driver.avatar}
                alt={driver.name}
                className="h-16 w-16 rounded-2xl object-cover border-2 border-primary/20"
              />
              <div className={`absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-2 border-card flex items-center justify-center text-[10px] ${
                driver.gender === 'male' ? 'bg-blue-500 text-white' : 'bg-pink-500 text-white'
              }`}>
                {driver.gender === 'male' ? '♂' : '♀'}
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-display font-bold text-foreground">{driver.name}</h3>
              <div className="flex items-center gap-3 mt-1">
                <span className="flex items-center gap-1 text-sm text-primary font-semibold font-body">
                  <Star className="h-4 w-4 fill-primary text-primary" />
                  {driver.rating}
                </span>
                <span className="text-xs text-muted-foreground font-body">{driver.totalRides} rides</span>
                <span className="text-xs text-muted-foreground font-body">{driver.experience} yrs exp</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 font-body">Speaks: {driver.languages.join(', ')}</p>
            </div>
          </div>

          {/* Vehicle Details */}
          <div className="bg-muted rounded-2xl p-4 mb-6 flex gap-4 items-center">
            {vehicleType && (
              <div className="w-24 h-24 shrink-0 flex items-center justify-center bg-card rounded-xl border border-border p-2">
                <img 
                  src={`/vehicle_details/${vehicleType.id}.png`} 
                  alt={vehicleType.name} 
                  className="w-full h-full object-contain mix-blend-multiply" 
                />
              </div>
            )}
            <div className="flex-1 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground font-body">Vehicle</p>
                <p className="text-sm font-semibold text-foreground font-body">{driver.vehicleName}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-body">Number Plate</p>
                <p className="text-sm font-bold text-primary font-body tracking-wider">{driver.vehicleNumber}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-body">Color</p>
                <p className="text-sm font-semibold text-foreground font-body">{driver.vehicleColor}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-body">Contact</p>
                <p className="text-sm font-semibold text-foreground font-body">{driver.phone}</p>
              </div>
            </div>
          </div>

          {/* Trip Details */}
          <div className="space-y-3 mb-6">
            <div className="flex items-start gap-3">
              <div className="flex flex-col items-center gap-1 mt-1">
                <div className="h-3 w-3 rounded-full bg-primary" />
                <div className="w-px h-6 bg-border" />
                <div className="h-3 w-3 rounded-full bg-emerald" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground font-body">{pickup}</p>
                <p className="text-sm text-muted-foreground mt-3 font-body">{destination}</p>
              </div>
            </div>
          </div>

          {/* Fare & Stats */}
          <div className="flex items-center justify-between bg-accent rounded-2xl p-4 mb-6">
            <div>
              <p className="text-xs text-accent-foreground/60 font-body">Total Fare</p>
              <p className="text-2xl font-display font-bold text-accent-foreground">₹{fare}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-accent-foreground/60 font-body">{distanceKm} km · ~{durationHrs}h</p>
              {stage === 'driver_assigned' && (
                <p className="text-sm font-semibold text-primary font-body">ETA: {driverEta} min</p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <a href={`tel:${driver.phone}`} className="flex-1 flex items-center justify-center gap-2 bg-emerald text-white font-semibold py-3 rounded-xl hover:opacity-90 transition-opacity font-body">
              <Phone className="h-4 w-4" /> Call Driver
            </a>
            <button className="flex-1 flex items-center justify-center gap-2 bg-muted text-foreground font-semibold py-3 rounded-xl hover:bg-accent transition-colors font-body">
              <MessageSquare className="h-4 w-4" /> Message
            </button>
            <button className="flex items-center justify-center gap-2 bg-destructive/10 text-destructive font-semibold py-3 px-4 rounded-xl hover:bg-destructive/20 transition-colors font-body">
              <AlertTriangle className="h-4 w-4" /> SOS
            </button>
          </div>

          {stage === 'ride_completed' && (
            <button
              onClick={onClose}
              className="w-full mt-4 bg-gradient-gold text-white font-semibold py-4 rounded-xl text-lg font-body"
            >
              Rate & Complete Ride ⭐
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default RideTracker;
