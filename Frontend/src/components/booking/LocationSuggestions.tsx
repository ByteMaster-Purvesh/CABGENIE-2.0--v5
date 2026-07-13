import React, { useState, useEffect } from 'react';
import { MapPin, Target, Trash2, RefreshCw } from 'lucide-react';

interface LocationSuggestionsProps {
  onLocationSelect: (location: string, coordinates?: { lat: number; lng: number }) => void;
  currentLocation: string;
  onClearData: () => void;
  onClose: () => void;
}

interface SuggestedLocation {
  name: string;
  address: string;
  coordinates?: { lat: number; lng: number };
  type: 'current' | 'recent' | 'popular';
}

const LocationSuggestions: React.FC<LocationSuggestionsProps> = ({
  onLocationSelect,
  currentLocation,
  onClearData,
  onClose
}) => {
  const [hasLocationAccess, setHasLocationAccess] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [suggestedLocations, setSuggestedLocations] = useState<SuggestedLocation[]>([]);

  useEffect(() => {
    checkLocationPermission();
    loadSuggestedLocations();
  }, [hasLocationAccess]);

  const checkLocationPermission = async () => {
    if ('permissions' in navigator) {
      try {
        const permissionStatus = await navigator.permissions.query({ name: 'geolocation' });
        setHasLocationAccess(permissionStatus.state === 'granted');
        permissionStatus.addEventListener('change', () => {
          setHasLocationAccess(permissionStatus.state === 'granted');
        });
      } catch {
        const savedLocation = localStorage.getItem('userLocation');
        setHasLocationAccess(!!savedLocation);
      }
    }
  };

  const loadSuggestedLocations = () => {
    const locations: SuggestedLocation[] = [];

    if (hasLocationAccess) {
      locations.push({ name: 'Current Location', address: 'Your current position', type: 'current' });
    }

    const recentLocations = JSON.parse(localStorage.getItem('recentLocations') || '[]');
    recentLocations.forEach((loc: {name?: string, address: string, coordinates?: {lat: number, lng: number}}) => {
      locations.push({ name: loc.name || loc.address, address: loc.address, coordinates: loc.coordinates, type: 'recent' });
    });

    const popularLocations = [
      { name: 'Mumbai Airport', address: 'Chhatrapati Shivaji Maharaj International Airport, Mumbai' },
      { name: 'CST Station', address: 'Chhatrapati Shivaji Terminus, Mumbai' },
      { name: 'Gateway of India', address: 'Gateway of India, Apollo Bandar, Mumbai' },
      { name: 'Bandra Station', address: 'Bandra Railway Station, Mumbai' }
    ];

    popularLocations.forEach(loc => {
      if (!locations.some(existing => existing.address === loc.address)) {
        locations.push({ name: loc.name, address: loc.address, type: 'popular' });
      }
    });

    setSuggestedLocations(locations);
  };

  const getCurrentLocation = async () => {
    setIsGettingLocation(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      setIsGettingLocation(false);
      return;
    }

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true, timeout: 10000, maximumAge: 300000
        });
      });

      const { latitude, longitude } = position.coords;
      localStorage.setItem('userLocation', JSON.stringify({ latitude, longitude, timestamp: Date.now() }));

      const locationName = `Current Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
      onLocationSelect(locationName, { lat: latitude, lng: longitude });
      onClose();
      setHasLocationAccess(true);
    } catch {
      setLocationError('Unable to get your current location. Please check your browser permissions.');
    } finally {
      setIsGettingLocation(false);
    }
  };

  const handleLocationSelect = (location: SuggestedLocation) => {
    onLocationSelect(location.address, location.coordinates);
    onClose();
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'current': return <Target className="h-5 w-5 text-primary-500" />;
      case 'recent': return <RefreshCw className="h-5 w-5 text-muted-foreground" />;
      case 'popular': return <MapPin className="h-5 w-5 text-destructive" />;
      default: return <MapPin className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'current': return 'Current Location';
      case 'recent': return 'Recent';
      case 'popular': return 'Popular';
      default: return 'Location';
    }
  };

  return (
    <div className="absolute top-full left-0 right-0 bg-card border border-border rounded-md shadow-lg z-50 mt-1 p-4">
      {hasLocationAccess && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-card-foreground mb-2">Quick Location Access</h4>
          <button
            onClick={getCurrentLocation}
            className="flex items-center space-x-2 w-full p-2 hover:bg-muted rounded-md transition-colors"
          >
            {isGettingLocation ? (
              <>
                <RefreshCw className="h-5 w-5 animate-spin text-primary-500" />
                <span className="text-sm text-muted-foreground">Getting location...</span>
              </>
            ) : (
              <>
                <Target className="h-5 w-5 text-primary-500" />
                <span className="text-sm text-card-foreground">Use Current Location</span>
              </>
            )}
          </button>
          {locationError && (
            <p className="text-sm text-destructive mt-1">{locationError}</p>
          )}
        </div>
      )}

      {suggestedLocations.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-card-foreground mb-2">Suggested Locations</h4>
          {suggestedLocations.map((location, index) => (
            <button
              key={index}
              onClick={() => handleLocationSelect(location)}
              className="w-full flex items-start space-x-3 p-2 hover:bg-muted rounded-md transition-colors text-left"
            >
              <div className="mt-0.5">{getIcon(location.type)}</div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium text-card-foreground">{location.name}</span>
                  <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{getTypeLabel(location.type)}</span>
                </div>
                <p className="text-xs text-muted-foreground">{location.address}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="border-t border-border pt-3">
        <h4 className="text-sm font-semibold text-card-foreground mb-2">Data Management</h4>
        {currentLocation && (
          <button onClick={() => onLocationSelect('', undefined)} className="flex items-center space-x-2 text-sm text-muted-foreground hover:text-card-foreground mb-1">
            <Trash2 className="h-4 w-4" /><span>Clear Current Input</span>
          </button>
        )}
        <button onClick={onClearData} className="flex items-center space-x-2 text-sm text-destructive hover:text-destructive/80">
          <Trash2 className="h-4 w-4" /><span>Clear All Search Data</span>
        </button>
      </div>
    </div>
  );
};

export default LocationSuggestions;
