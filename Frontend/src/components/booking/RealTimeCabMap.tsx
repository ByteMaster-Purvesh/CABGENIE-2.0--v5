import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Car, RefreshCw, MapPin, AlertCircle, Clock } from 'lucide-react';

interface CabLocation {
  id: string;
  provider: string;
  type: string;
  lat: number;
  lng: number;
  distance: number;
  eta: number;
  status: 'available' | 'busy' | 'enroute';
  driverName?: string;
  rating?: number;
}

interface RealTimeCabMapProps {
  pickupLocation?: { lat: number; lng: number };
  radius?: number;
  onCabSelect?: (cab: CabLocation) => void;
  aiAgentMode?: boolean;
  destination?: { lat: number; lng: number } | null;
}

const RealTimeCabMap: React.FC<RealTimeCabMapProps> = ({
  pickupLocation,
  radius = 5,
  onCabSelect,
  aiAgentMode = false,
  destination
}) => {
  const [availableCabs, setAvailableCabs] = useState<CabLocation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [selectedCab, setSelectedCab] = useState<string | null>(null);
  const [mapUrl, setMapUrl] = useState('');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const generateMockCabs = useCallback((center: { lat: number; lng: number }, radiusKm: number): CabLocation[] => {
    const providers = ['Uber', 'Ola', 'Meru', 'Mega', 'CABGENIE'];
    const types = ['Mini', 'Sedan', 'SUV', 'Micro', 'Premium'];
    const cabs: CabLocation[] = [];

    for (let i = 0; i < 10; i++) {
      let randomLat: number, randomLng: number;

      if (destination && aiAgentMode) {
        const routeProgress = Math.random();
        randomLat = center.lat + (destination.lat - center.lat) * routeProgress * 0.3;
        randomLng = center.lng + (destination.lng - center.lng) * routeProgress * 0.3;
        randomLat += (Math.random() - 0.5) * 0.01;
        randomLng += (Math.random() - 0.5) * 0.01;
      } else {
        randomLat = center.lat + (Math.random() - 0.5) * (radiusKm * 0.02);
        randomLng = center.lng + (Math.random() - 0.5) * (radiusKm * 0.02);
      }

      const distance = Math.sqrt(
        Math.pow(randomLat - center.lat, 2) + Math.pow(randomLng - center.lng, 2)
      ) * 111;

      if (distance <= radiusKm) {
        cabs.push({
          id: `cab_${i + 1}`,
          provider: providers[Math.floor(Math.random() * providers.length)],
          type: types[Math.floor(Math.random() * types.length)],
          lat: randomLat,
          lng: randomLng,
          distance: Math.round(distance * 100) / 100,
          eta: Math.round((distance * 2 + Math.random() * 5) * 10) / 10,
          status: Math.random() > 0.3 ? 'available' : 'busy',
          driverName: `Driver ${i + 1}`,
          rating: Math.round((4 + Math.random()) * 10) / 10
        });
      }
    }
    return cabs;
  }, [destination, aiAgentMode]);

  const generateMapUrl = (center: { lat: number; lng: number }) => {
    return `https://maps.google.com/maps?q=${center.lat},${center.lng}&t=m&z=14&output=embed`;
  };

  const fetchAvailableCabs = useCallback(async () => {
    if (!pickupLocation) return;
    setIsLoading(true);
    setError(null);

    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const cabs = generateMockCabs(pickupLocation, radius);
      setAvailableCabs(cabs);
      setMapUrl(generateMapUrl(pickupLocation));
      setLastUpdated(new Date());
    } catch {
      setError('Failed to fetch available cabs. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [pickupLocation, radius, generateMockCabs]);

  useEffect(() => {
    if (pickupLocation) {
      fetchAvailableCabs();
    }
  }, [pickupLocation, fetchAvailableCabs]);

  useEffect(() => {
    if (pickupLocation && aiAgentMode) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => fetchAvailableCabs(), 30000);
      return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
  }, [pickupLocation, aiAgentMode, fetchAvailableCabs]);

  const handleCabClick = (cab: CabLocation) => {
    setSelectedCab(cab.id);
    if (onCabSelect) onCabSelect(cab);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'text-green-600 bg-green-100';
      case 'busy': return 'text-red-600 bg-red-100';
      case 'enroute': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  if (!pickupLocation) {
    return (
      <div className="bg-muted rounded-lg p-8 text-center">
        <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
        <h3 className="text-lg font-medium text-foreground">No Pickup Location</h3>
        <p className="text-muted-foreground">Please select a pickup location to see available cabs nearby.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Map */}
      <div className="rounded-lg overflow-hidden border border-border" style={{ height: '300px' }}>
        {isLoading ? (
          <div className="flex items-center justify-center h-full bg-muted">
            <RefreshCw className="h-8 w-8 animate-spin text-primary-500" />
            <span className="ml-2 text-muted-foreground">Loading map...</span>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full bg-muted">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <span className="ml-2 text-destructive">{error}</span>
          </div>
        ) : (
          <iframe
            src={mapUrl}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            title="Cab Map"
          />
        )}
      </div>

      {/* Cab List */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">
          Nearby Cabs ({availableCabs.filter(c => c.status === 'available').length} available)
        </h4>
        <div className="flex items-center space-x-2 text-xs text-muted-foreground">
          {lastUpdated && (
            <>
              <Clock className="h-3 w-3" />
              <span>Updated {lastUpdated.toLocaleTimeString()}</span>
            </>
          )}
          <button onClick={fetchAvailableCabs} className="text-primary-500 hover:text-primary-600">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {availableCabs.slice(0, 6).map((cab) => (
          <button
            key={cab.id}
            onClick={() => handleCabClick(cab)}
            className={`p-3 rounded-lg border text-left transition-colors ${
              selectedCab === cab.id ? 'border-primary-500 bg-primary-50' : 'border-border hover:border-primary-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Car className="h-4 w-4 text-primary-500" />
                <span className="text-sm font-medium text-foreground">{cab.provider} {cab.type}</span>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(cab.status)}`}>
                {cab.status}
              </span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {cab.distance} km away • {cab.eta} min ETA • ★{cab.rating}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default RealTimeCabMap;
