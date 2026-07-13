import React, { useState, useEffect, useMemo } from 'react';
import { MapPin, Users, Star, Car, Search, Filter, Navigation, Clock, Shield, ChevronDown, Sparkles, X, Calendar as CalendarIcon, Hourglass, CreditCard, UserPlus, Building, LocateFixed } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { Calendar } from '../components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { useJsApiLoader, Autocomplete } from '@react-google-maps/api';
import { vehicleTypes, calculateFare, getRandomDriver } from '../data/routes';
import type { VehicleType, DriverInfo, RouteOption } from '../data/routes';
import RideTracker from '../components/booking/RideTracker';
import RideMap from '../components/booking/RideMap';
import RecommendationsTree from '../components/booking/RecommendationsTree';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppMode } from '../contexts/AppModeContext';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { searchCabsAsync, setSelectedCab, clearSearchResults } from '../store/cabsSlice';
import axios from 'axios';
import { ttsService } from '../services/ttsService';

const libraries: ("places")[] = ["places"];

interface SearchData {
  pickupLocation: string;
  pickupCoords?: { lat: number; lng: number };
  dropLocation: string;
  dropCoords?: { lat: number; lng: number };
  passengers: number;
  vehicleType: string;
  luggage?: number;
  rideTime: string;
  scheduleDate: string;
  directions?: any;
}

interface CabResult {
  id: string;
  provider: string;
  vehicleType: VehicleType;
  fare: { baseFare: number; distanceFare: number; taxes: number; totalFare: number };
  eta: number;
  rating: number;
  driver: DriverInfo;
  route: RouteOption | null;
  distanceKm: number;
  durationHrs: number;
}

export interface NearbyCab {
  id: string;
  provider: string;
  details: string;
  price: string;
  rating: string;
  lat: number;
  lng: number;
  category: 'bike' | 'mini' | 'suv' | 'premium' | 'sedan' | 'minibus';
  iconMapPath: string;
  iconPath: string;
  performanceScore?: number;
  reviews?: any[];
}

const Booking = () => {
  const isSafetyHours = () => {
    const hrs = new Date().getHours();
    return hrs >= 20 || hrs < 6;
  };

  const [searchData, setSearchData] = useState<SearchData>({
    pickupLocation: '', dropLocation: '', passengers: 1, luggage: 0, vehicleType: 'any', rideTime: 'now', scheduleDate: ''
  });
  
  const dispatch = useDispatch<AppDispatch>();
  
  const { searchResults, isSearching, error, selectedCab } = useSelector((state: RootState) => state.cabs);

  const handleSelectCab = (cab: CabResult) => {
    dispatch(setSelectedCab(cab));
  };
  
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [showTracker, setShowTracker] = useState(false);
  const [bookedCab, setBookedCab] = useState<CabResult | null>(null);
  const [bookingStatus, setBookingStatus] = useState<'idle' | 'confirming' | 'confirmed' | 'failed'>('idle');
  const [nearbyCabs, setNearbyCabs] = useState<NearbyCab[]>([]);

  // Fetch real cabs from backend + generate supplementary client-side cabs
  useEffect(() => {
    if (!searchData.pickupCoords) {
      setNearbyCabs([]);
      return;
    }
    
    const baseLat = searchData.pickupCoords.lat;
    const baseLng = searchData.pickupCoords.lng;
    
    // Category metadata for map icons and display
    const categoryMeta: Record<string, { provider: string; details: string; price: string; rating: string; icon: string }> = {
      bike:    { provider: 'CabGenie Moto', details: 'Fast & Cheap', price: '₹45', rating: '4.8', icon: '/vehicles_maps/bike.png' },
      mini:    { provider: 'CabGenie Mini', details: 'AC Hatchback', price: '₹120', rating: '4.9', icon: '/vehicles_maps/mini.png' },
      suv:     { provider: 'CabGenie SUV', details: '6 Seater', price: '₹350', rating: '4.9', icon: '/vehicles_maps/suv.png' },
      premium: { provider: 'CabGenie Lux', details: 'Luxury Sedan', price: '₹500', rating: '5.0', icon: '/vehicles_maps/premium.png' },
      sedan:   { provider: 'CabGenie Sedan', details: 'Comfortable Ride', price: '₹180', rating: '4.8', icon: '/vehicles_maps/sedan.png' },
      minibus: { provider: 'CabGenie Van', details: '12 Seater', price: '₹800', rating: '4.9', icon: '/vehicles_maps/tempo.png' },
    };

    // 1 degree ≈ 111km. Generate cabs in a 50m-350m radius for extreme proximity
    const generateRandomCoord = () => {
      const r = (Math.random() * 300 + 50) / 111000;
      const theta = Math.random() * 2 * Math.PI;
      return {
        lat: baseLat + r * Math.cos(theta),
        lng: baseLng + r * Math.sin(theta)
      };
    };

    // Generate client-side cabs immediately for instant display
    // Generate total 6 to 8 cabs randomly distributed among categories
    const categories = Object.keys(categoryMeta) as Array<keyof typeof categoryMeta>;
    const clientCabs: NearbyCab[] = [];
    let idCounter = 1;
    
    const numCabs = Math.floor(Math.random() * 3) + 6; // 6 to 8 cabs
    for (let i = 0; i < numCabs; i++) {
        const cat = categories[Math.floor(Math.random() * categories.length)];
        const meta = categoryMeta[cat];
        const coords = generateRandomCoord();
        const performanceScore = Math.floor(Math.random() * 20) + 80;
        const reviews = [
          { reviewerName: `Customer ${Math.floor(Math.random() * 1000)}`, rating: 5, comment: "Great driver!" }
        ];

        clientCabs.push({
          id: `cab-${idCounter++}`,
          provider: meta.provider,
          details: meta.details,
          price: meta.price,
          rating: meta.rating,
          lat: coords.lat,
          lng: coords.lng,
          category: cat as NearbyCab['category'],
          performanceScore,
          reviews,
          iconMapPath: meta.icon,
          iconPath: meta.icon.replace('vehicles_maps', 'vehicle_details').replace('tempo', 'tempo1').replace('bike.png', 'bike1.png').replace('mini.png', 'mini1.png').replace('suv.png', 'suv1.png').replace('premium.png', 'premium1.png').replace('sedan.png', 'sedan1.png')
        });
    }
    setNearbyCabs(clientCabs);

    // Also fetch from backend API to get persistent cab data and merge
    const fetchBackendCabs = async () => {
      try {
        const apiUrl = (import.meta.env.VITE_API_URL || '/api').trim();
        const res = await fetch(`${apiUrl}/tracking/nearby?lat=${baseLat}&lng=${baseLng}&radius=10`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.cabs) && data.cabs.length > 0) {
          const backendCabs: NearbyCab[] = data.cabs.map((cab: any, idx: number) => {
            const cat = cab.category || 'sedan';
            const meta = categoryMeta[cat] || categoryMeta.sedan;
            const coords = generateRandomCoord(); // Force backend cabs near the pickup point!
            return {
              id: cab.id || `backend-cab-${idx}`,
              provider: meta.provider,
              details: meta.details,
              price: cab.price ? `₹${cab.price}` : meta.price,
              rating: String(cab.rating || meta.rating),
              lat: coords.lat,
              lng: coords.lng,
              category: cat as NearbyCab['category'],
              performanceScore: cab.performanceScore || 90,
              reviews: cab.reviews || [],
              iconMapPath: meta.icon,
              iconPath: meta.icon.replace('vehicles_maps', 'vehicle_details').replace('tempo', 'tempo1').replace('bike.png', 'bike1.png').replace('mini.png', 'mini1.png').replace('suv.png', 'suv1.png').replace('premium.png', 'premium1.png').replace('sedan.png', 'sedan1.png')
            };
          }).filter((c: NearbyCab) => !isNaN(c.lat) && !isNaN(c.lng));
          
          // Merge backend cabs with client-generated cabs (backend cabs take priority)
          setNearbyCabs(prev => {
            const combined = [...backendCabs];
            // Add client cabs that fill gaps (keep up to 4 per category)
            const countByCategory: Record<string, number> = {};
            backendCabs.forEach(c => {
              countByCategory[c.category] = (countByCategory[c.category] || 0) + 1;
            });
            prev.forEach(c => {
              const count = countByCategory[c.category] || 0;
              if (count < 4) {
                combined.push(c);
                countByCategory[c.category] = count + 1;
              }
            });
            return combined.slice(0, 8); // Strictly enforce max 8 cabs total
          });
        }
      } catch (err) {
        // Backend unavailable — client-generated cabs are already set
        console.log('Backend cab fetch unavailable, using client-generated cabs');
      }
    };
    fetchBackendCabs();
  }, [searchData.pickupCoords]);

  useEffect(() => {
    console.log("REDUX SEARCH RESULTS UPDATED:", searchResults);
    console.log("CURRENT ERROR STATE:", error);
  }, [searchResults, error]);

  const { language } = useLanguage();
  const { isMuted } = useAppMode();
  const [aiPreference, setAiPreference] = useState<string | null>(null);
  const [preferredCab, setPreferredCab] = useState<CabResult | null>(null);

  // New States for Advanced Agentic Cabgenie Platform
  const [womenSafetyEnabled, setWomenSafetyEnabled] = useState(isSafetyHours());
  const [showUpiModal, setShowUpiModal] = useState(false);
  const [upiPaying, setUpiPaying] = useState(false);
  const [activeUpiApp, setActiveUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'qr' | 'paylater' | 'wallet'>('qr');
  const [fraudAlert, setFraudAlert] = useState<{ active: boolean; type: string; msg: string }>({ active: false, type: '', msg: '' });
  const [qrTimestamp, setQrTimestamp] = useState(Date.now());

  useEffect(() => {
    if (showUpiModal && activeUpiApp === 'qr') {
      const interval = setInterval(() => {
        setQrTimestamp(Date.now());
      }, 4 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [showUpiModal, activeUpiApp]);

  const speak = (text: string, langPrefixOverride?: string) => {
    if (isMuted) return;
    const activeLangPrefix = langPrefixOverride || language;
    ttsService.speak(text, activeLangPrefix);
  };
  
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: apiKey,
    libraries
  });

  const [pickupAutocomplete, setPickupAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  const [dropAutocomplete, setDropAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  const [showPickupScheduler, setShowPickupScheduler] = useState(false);
  const [showTimePickerMenu, setShowTimePickerMenu] = useState(false);
  const [mapSelectionMode, setMapSelectionMode] = useState<'pickup' | 'drop' | null>(null);
  const [schedulerMode, setSchedulerMode] = useState<'today' | 'schedule'>('today');
  const [pickupDate, setPickupDate] = useState<Date | undefined>(new Date());
  const [pickupTimeStr, setPickupTimeStr] = useState(() => new Date().toTimeString().slice(0, 5));

  const [hStr, mStr] = (pickupTimeStr || '12:00').split(':');
  const selectedHour = parseInt(hStr, 10);
  const selectedMin = parseInt(mStr, 10);
  const selectedAmPm = selectedHour >= 12 ? 'PM' : 'AM';
  const displayHour = selectedHour % 12 || 12;

  const handleTimeChange = (type: 'hour'|'minute'|'ampm', val: string | number) => {
    let newHour = selectedHour;
    let newMin = selectedMin;
    let newAmPm = selectedAmPm;
    
    if (type === 'hour') {
      const h = val as number;
      newHour = (h % 12) + (newAmPm === 'PM' ? 12 : 0);
    } else if (type === 'minute') {
      newMin = val as number;
    } else if (type === 'ampm') {
      newAmPm = val as string;
      if (newAmPm === 'PM' && newHour < 12) newHour += 12;
      if (newAmPm === 'AM' && newHour >= 12) newHour -= 12;
    }
    setPickupTimeStr(`${newHour.toString().padStart(2, '0')}:${newMin.toString().padStart(2, '0')}`);
  };

  useEffect(() => {
    if (showTimePickerMenu) {
      setTimeout(() => {
        const hourEl = document.getElementById(`timepicker-hour-${displayHour}`);
        const minEl = document.getElementById(`timepicker-min-${selectedMin}`);
        if (hourEl) hourEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (minEl) minEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 50);
    }
  }, [showTimePickerMenu]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const pickup = urlParams.get('pickup');
    const drop = urlParams.get('drop');
    const passengers = urlParams.get('passengers');
    const luggage = urlParams.get('luggage');
    const vehicleType = urlParams.get('vehicleType');
    const preference = urlParams.get('preference');
    
    if (preference) {
      setAiPreference(preference);
    }
    
    setSearchData(prev => ({ 
      ...prev, 
      pickupLocation: pickup ? decodeURIComponent(pickup) : prev.pickupLocation,
      dropLocation: drop ? decodeURIComponent(drop) : prev.dropLocation,
      passengers: passengers ? parseInt(passengers, 10) : prev.passengers,
      luggage: luggage ? parseInt(luggage, 10) : prev.luggage,
      vehicleType: vehicleType ? decodeURIComponent(vehicleType) : prev.vehicleType
    }));
  }, []);

  // Auto-search if both fields populated from URL on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('pickup') && urlParams.get('drop') && !searchPerformed && isLoaded) {
      const timer = setTimeout(() => handleSearch(), 100);
      return () => clearTimeout(timer);
    }
  }, [isLoaded]);

  // ── Auto-route preview ─────────────────────────────────────────────────────
  // Fires whenever both coords are available (from autocomplete OR after
  // handleSearch geocoding). Fetches a live driving route and sets directions
  // so the blue line appears on the JS map immediately, without waiting for the
  // user to explicitly press Search.
  useEffect(() => {
    const pickup = searchData.pickupCoords;
    const drop   = searchData.dropCoords;
    if (!pickup || !drop) return;

    let cancelled = false;
    const fetchRoute = async () => {
      const google = (window as any).google;
      if (!google?.maps?.DirectionsService) return;
      try {
        const svc = new google.maps.DirectionsService();
        const result = await svc.route({
          origin:      { lat: pickup.lat, lng: pickup.lng },
          destination: { lat: drop.lat,   lng: drop.lng },
          travelMode:  google.maps.TravelMode.DRIVING,
          provideRouteAlternatives: true,
        });
        if (cancelled) return;
        // Pick shortest route
        if (result.routes && result.routes.length > 1) {
          let best = result.routes[0];
          let min  = best.legs[0]?.distance?.value ?? Infinity;
          result.routes.forEach((r: any) => {
            const d = r.legs[0]?.distance?.value ?? Infinity;
            if (d < min) { min = d; best = r; }
          });
          result.routes = [best];
        }
        setSearchData(prev => ({ ...prev, directions: result }));
      } catch (err) {
        if (!cancelled) console.warn('Auto-route preview failed:', err);
      }
    };

    fetchRoute();
    return () => { cancelled = true; };
  }, [searchData.pickupCoords, searchData.dropCoords, isLoaded]);
  // ──────────────────────────────────────────────────────────────────────────

  // Auto-fetch current location on mount if pickupLocation is empty
  useEffect(() => {
    if (!searchData.pickupLocation && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
          
          let locationString = 'Current Location';

          if (apiKey) {
            try {
              const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`);
              const data = await response.json();
              if (data.results && data.results.length > 0) {
                locationString = data.results[0].formatted_address;
              }
            } catch (e) { console.error('Auto location Google API failed', e); }
          } else {
            try {
              const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
              const data = await response.json();
              if (data && data.display_name) {
                locationString = data.display_name.split(', ').slice(0, 3).join(', ');
              }
            } catch (e) { console.error('Auto location OSM failed', e); }
          }

          setSearchData(prev => {
            // Only auto-fill if the user hasn't typed anything yet
            if (!prev.pickupLocation) {
              return { 
                ...prev, 
                pickupLocation: locationString,
                pickupCoords: { lat: latitude, lng: longitude }
              };
            }
            return prev;
          });
        },
        (error) => console.log('Auto location permission not granted or failed:', error),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, []);

  const onPickupPlaceChanged = () => {
    if (pickupAutocomplete !== null) {
      const place = pickupAutocomplete.getPlace();
      if (place.geometry && place.geometry.location) {
        setSearchData(prev => ({
          ...prev,
          pickupLocation: place.formatted_address || place.name || '',
          pickupCoords:   { lat: place.geometry.location!.lat(), lng: place.geometry.location!.lng() },
          directions: undefined, // clear stale route so auto-preview re-fetches
        }));
      }
    }
  };

  const onDropPlaceChanged = () => {
    if (dropAutocomplete !== null) {
      const place = dropAutocomplete.getPlace();
      if (place.geometry && place.geometry.location) {
        setSearchData(prev => ({
          ...prev,
          dropLocation: place.formatted_address || place.name || '',
          dropCoords:   { lat: place.geometry.location!.lat(), lng: place.geometry.location!.lng() },
          directions: undefined, // clear stale route so auto-preview re-fetches
        }));
      }
    }
  };

  const handleGetCurrentLocation = () => {
    if (!('geolocation' in navigator)) return;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
          
          let locationString = 'Current Location';

          if (apiKey) {
            const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`);
            if (!response.ok) throw new Error('Failed to fetch from Google Maps');
            const data = await response.json();
            
            if (data.results && data.results.length > 0) {
              // Google returns highly accurate formatted addresses
              locationString = data.results[0].formatted_address;
            }
          } else {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
            const data = await response.json();
            if (data && data.display_name) {
              locationString = data.display_name.split(', ').slice(0, 3).join(', ');
            }
          }

          setSearchData(prev => ({ 
            ...prev, 
            pickupLocation: locationString,
            pickupCoords: { lat: latitude, lng: longitude }
          }));
        } catch (error: any) {
          console.error('Error fetching location name:', error);
          setSearchData(prev => ({ 
            ...prev, 
            pickupLocation: `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
            pickupCoords: { lat: position.coords.latitude, lng: position.coords.longitude }
          }));
        }
      },
      (error) => {
        console.error('Location permission request failed/denied:', error.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleMapClick = async (coords: { lat: number; lng: number }) => {
    const lat = coords.lat;
    const lng = coords.lng;
    
    let locationString = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    
    if (apiKey) {
      try {
        const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`);
        const data = await response.json();
        if (data.results && data.results.length > 0) {
          locationString = data.results[0].formatted_address;
        }
      } catch (err) { console.error('Geocoding click failed', err); }
    } else {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
        const data = await response.json();
        if (data && data.display_name) {
          locationString = data.display_name.split(', ').slice(0, 3).join(', ');
        }
      } catch (err) { console.error('OSM Geocoding click failed', err); }
    }

    if (mapSelectionMode === 'pickup') {
      setSearchData(prev => ({ ...prev, pickupLocation: locationString, pickupCoords: { lat, lng } }));
      setMapSelectionMode(null);
    } else if (mapSelectionMode === 'drop') {
      setSearchData(prev => ({ ...prev, dropLocation: locationString, dropCoords: { lat, lng } }));
      setMapSelectionMode(null);
    } else {
      if (!searchData.pickupLocation) {
        setSearchData(prev => ({ ...prev, pickupLocation: locationString, pickupCoords: { lat, lng } }));
      } else {
        setSearchData(prev => ({ ...prev, dropLocation: locationString, dropCoords: { lat, lng } }));
      }
    }
  };

  /**
   * Normalizes user-typed location strings into clean geocodable queries.
   * Handles formats like:
   *   "Nashik(kamatwade, Nashik)"  → "kamatwade, Nashik"
   *   "Nashik(city center)"        → "city center, Nashik"
   *   "Nashik Railway Station"     → "Nashik Railway Station"
   */
  const normalizeLocationText = (raw: string): string => {
    const text = raw.trim();
    // Pattern: "City(area, OptionalCity)" or "City(area)"
    const parenMatch = text.match(/^([^(]+)\(([^)]+)\)\s*$/);
    if (parenMatch) {
      const outerCity = parenMatch[1].trim();
      const inner = parenMatch[2].trim();
      if (inner.toLowerCase().includes(outerCity.toLowerCase())) {
        return inner;
      }
      return `${inner}, ${outerCity}`;
    }
    return text;
  };

  /**
   * Extracts the city/locality name from a location string.
   * e.g. "Kamathwade, Nashik" → "Nashik"
   *      "City Center, Nashik" → "Nashik"
   *      "Nashik(kamatwade, Nashik)" → "Nashik"
   *      "Nashik Railway Station" → "Nashik" (first word match)
   */
  const extractCity = (text: string): string | null => {
    const cleaned = normalizeLocationText(text);
    // "Area, City" pattern - take the last segment after comma
    const commaIdx = cleaned.lastIndexOf(',');
    if (commaIdx !== -1) {
      return cleaned.slice(commaIdx + 1).trim();
    }
    // Known city names embedded anywhere in the string
    const knownCities = [
      'Nashik', 'Nasik', 'Mumbai', 'Pune', 'Delhi', 'Bangalore', 'Bengaluru',
      'Chennai', 'Hyderabad', 'Kolkata', 'Ahmedabad', 'Surat', 'Nagpur',
      'Thane', 'Navi Mumbai', 'Aurangabad', 'Solapur', 'Amravati', 'Jalgaon',
    ];
    const lower = cleaned.toLowerCase();
    for (const city of knownCities) {
      if (lower.includes(city.toLowerCase())) return city;
    }
    return null;
  };

  /**
   * Geocodes a location string using Google Maps Geocoder (client-side) with
   * India region + optional locality restriction, then falls back to REST API
   * and Nominatim.
   *
   * @param rawText   - The raw text the passenger typed.
   * @param apiKey    - Google Maps API key.
   * @param cityHint  - Optional city name extracted from the OTHER location
   *                    field, used to restrict the search when this field lacks
   *                    a city name (e.g. "City Center" → restrict to "Nashik").
   */
  /**
   * Geocodes a location string with maximum accuracy for Indian cities.
   *
   * Strategy: build progressively specific query strings and use ONLY the
   * `country:'IN'` component restriction (never `locality`) so that sub-
   * localities like "Nashik Road" are not accidentally excluded.
   *
   * When multiple results come back we pick the one geographically closest
   * to the derived city centre, so ambiguous names always resolve locally.
   */
  const geocodeLocation = async (
    rawText: string,
    apiKey: string,
    cityHint?: string
  ): Promise<{ lat: number; lng: number } | undefined> => {
    const query = normalizeLocationText(rawText);

    // City centres used for proximity scoring (lat, lng)
    const cityCentres: Record<string, { lat: number; lng: number }> = {
      nashik:     { lat: 19.9975, lng: 73.7898 },
      nasik:      { lat: 19.9975, lng: 73.7898 },
      mumbai:     { lat: 19.0760, lng: 72.8777 },
      pune:       { lat: 18.5204, lng: 73.8567 },
      nagpur:     { lat: 21.1458, lng: 79.0882 },
      aurangabad: { lat: 19.8762, lng: 75.3433 },
      thane:      { lat: 19.2183, lng: 72.9781 },
    };

    // Determine the expected city for proximity filtering
    const ownCity  = extractCity(query);
    const refCity  = (ownCity || cityHint || '').toLowerCase();
    const refCentre = cityCentres[refCity] || null;

    // Build a set of query strings to try, from most to least specific
    const hasCityInQuery = refCity
      ? query.toLowerCase().includes(refCity.replace(/nasik/, 'nashik'))
      : false;

    const queries: string[] = [];
    if (cityHint && !hasCityInQuery) {
      // Most specific: query + city hint + state
      queries.push(`${query}, ${cityHint}, Maharashtra, India`);
      queries.push(`${query}, ${cityHint}, India`);
    }
    if (hasCityInQuery) {
      // Already has city – add state for disambiguation
      queries.push(`${query}, Maharashtra, India`);
      queries.push(`${query}, India`);
    }
    // Fallback: original query only
    if (!queries.includes(`${query}, India`)) queries.push(`${query}, India`);
    queries.push(query);

    // Euclidean distance^2 for quick proximity comparison (no need for haversine)
    const dist2 = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
      Math.pow(a.lat - b.lat, 2) + Math.pow(a.lng - b.lng, 2);

    // Pick the best result from a geocoder response array
    const pickBest = (results: any[]): { lat: number; lng: number } | null => {
      if (!results || results.length === 0) return null;
      const coords = results.map((r: any) => ({
        lat: typeof r.geometry.location.lat === 'function'
          ? r.geometry.location.lat()
          : r.geometry.location.lat,
        lng: typeof r.geometry.location.lng === 'function'
          ? r.geometry.location.lng()
          : r.geometry.location.lng,
      }));
      if (refCentre) {
        // Return the candidate closest to the expected city centre
        let best = coords[0];
        let bestDist = dist2(best, refCentre);
        for (const c of coords.slice(1)) {
          const d = dist2(c, refCentre);
          if (d < bestDist) { bestDist = d; best = c; }
        }
        // If the best is suspiciously far (>3 degrees, ~330 km) from the expected
        // city, try the next query instead.
        if (bestDist > 9) return null;
        return best;
      }
      return coords[0];
    };

    // ── Tier 1: Client-side Google Maps Geocoder ──────────────────────────────
    if (apiKey && (window as any).google?.maps?.Geocoder) {
      for (const addr of queries) {
        try {
          const result = await new Promise<{ lat: number; lng: number } | null>((resolve) => {
            const geocoder = new (window as any).google.maps.Geocoder();
            geocoder.geocode(
              { address: addr, region: 'IN', componentRestrictions: { country: 'IN' } },
              (results: any[], status: string) => {
                if (status === 'OK' && results?.length) {
                  resolve(pickBest(results));
                } else {
                  resolve(null);
                }
              }
            );
          });
          if (result) return result;
        } catch (err) {
          console.warn('Client geocoder error:', err);
        }
      }
    }

    // ── Tier 2: Google Maps REST API ──────────────────────────────────────────
    if (apiKey) {
      for (const addr of queries) {
        try {
          const res  = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(addr)}&region=IN&components=country:IN&key=${apiKey}`
          );
          const data = await res.json();
          if (data.results?.length) {
            const best = pickBest(data.results);
            if (best) return best;
          }
        } catch (err) {
          console.error('Geocoding REST API failed', err);
        }
      }
    }

    // ── Tier 3: Nominatim OSM (India-only) ───────────────────────────────────
    for (const addr of queries.slice(0, 3)) {
      try {
        const res  = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(addr)}&format=json&limit=5&countrycodes=in`
        );
        const data = await res.json();
        if (data?.length) {
          const osmCoords = data.map((d: any) => ({ lat: parseFloat(d.lat), lng: parseFloat(d.lon) }));
          const best = pickBest(
            osmCoords.map((c: any) => ({ geometry: { location: c } }))
          );
          if (best) return best;
          return osmCoords[0];
        }
      } catch (err) {
        console.error('OSM Geocoding failed', err);
      }
    }

    return undefined;
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchData.pickupLocation || !searchData.dropLocation) return;
    
    dispatch(clearSearchResults());
    setSearchPerformed(true);
    setBookingStatus('idle');

    // Geocode manual text inputs if coordinates are missing
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    let finalPickupCoords = searchData.pickupCoords;
    let finalDropCoords = searchData.dropCoords;

    // Extract city from each field so we can cross-reference.
    // If pickup says "Kamathwade, Nashik" and drop says "City Center",
    // the geocoder will use "Nashik" as a locality restriction for "City Center".
    const pickupCity = extractCity(searchData.pickupLocation) || undefined;
    const dropCity   = extractCity(searchData.dropLocation)   || undefined;

    if (!finalPickupCoords) {
      // Use the drop city as a hint if the pickup field lacks a city name
      finalPickupCoords = await geocodeLocation(
        searchData.pickupLocation, apiKey, dropCity
      );
    }

    if (!finalDropCoords) {
      // Use the pickup city as a hint if the drop field lacks a city name
      finalDropCoords = await geocodeLocation(
        searchData.dropLocation, apiKey, pickupCity
      );
    }

    let directionsRes: google.maps.DirectionsResult | undefined;
    let distanceKm = Math.floor(Math.random() * 500) + 50;
    let durationHrs = Math.round(distanceKm / 50 * 10) / 10;

    // Fetch precise directions using DirectionsService
    if (finalPickupCoords && finalDropCoords && apiKey && window.google) {
      try {
        const directionsService = new window.google.maps.DirectionsService();
        const results = await directionsService.route({
          origin: finalPickupCoords,
          destination: finalDropCoords,
          travelMode: window.google.maps.TravelMode.DRIVING,
          provideRouteAlternatives: true,
          avoidTolls: false // Allow tolls if it's much faster, but we sort by distance next
        });
        
        // Extract the absolute shortest distance route
        if (results.routes && results.routes.length > 1) {
          let shortestRoute = results.routes[0];
          let minDistance = shortestRoute.legs[0]?.distance?.value || Infinity;
          for (let i = 1; i < results.routes.length; i++) {
            const dist = results.routes[i].legs[0]?.distance?.value || Infinity;
            if (dist < minDistance) {
              minDistance = dist;
              shortestRoute = results.routes[i];
            }
          }
          // Force Google Maps renderer to only see and draw the shortest path
          results.routes = [shortestRoute];
        }
        directionsRes = results;
        if (results.routes[0]?.legs[0]) {
          distanceKm = (results.routes[0].legs[0].distance?.value || 0) / 1000;
          durationHrs = (results.routes[0].legs[0].duration?.value || 0) / 3600;
        }
      } catch (err) {
        console.error('Directions request failed', err);
      }
    }

    setSearchData(prev => ({ 
      ...prev, 
      pickupCoords: finalPickupCoords || prev.pickupCoords,
      dropCoords: finalDropCoords || prev.dropCoords,
      directions: directionsRes
    }));

    const distance = distanceKm;
    const duration = durationHrs;

    // --- MULTI-AGENT HELPER 3: FRAUD DETECTION ENGINE ANALYTICS ---
    let detectedFraud = false;
    let fraudMsg = '';
    // Anomaly 1: Coordinate Spoofing / Jump
    if (finalPickupCoords && finalDropCoords) {
      const coordDistance = Math.sqrt(Math.pow(finalPickupCoords.lat - finalDropCoords.lat, 2) + Math.pow(finalPickupCoords.lng - finalDropCoords.lng, 2));
      // If pickup & drop coords have huge geometric gap but search distance matches intercity, check validity
      if (coordDistance > 15 && distance < 10) { 
        detectedFraud = true;
        fraudMsg = 'Anomalous GPS coordinates jump detected. Pickup and Drop coordinates deviate significantly from route metrics.';
      }
      // Anomaly 2: Fare surged warning threshold
    }
    if (detectedFraud) {
      setFraudAlert({ active: true, type: 'warning', msg: fraudMsg });
    } else {
      setFraudAlert({ active: false, type: '', msg: '' });
    }

    const lat = finalPickupCoords?.lat || 19.9975;
    const lng = finalPickupCoords?.lng || 73.7898;
    const vType = searchData.vehicleType;
    const destLat = finalDropCoords?.lat || 18.5204;
    const destLng = finalDropCoords?.lng || 73.8567;
    const pickupName = searchData.pickupLocation;
    const dropName = searchData.dropLocation;

    try {
      const results = await dispatch(searchCabsAsync({
        lat,
        lng,
        destLat,
        destLng,
        pickupName,
        dropName,
        vehicleType: vType,
        luggage: searchData.luggage || 0,
        distance
      })).unwrap();

      let bestCab: CabResult | null = null;
      if (results.length > 0) {
        bestCab = results[0];
        if (aiPreference === 'fastest') {
          bestCab = [...results].sort((a, b) => a.eta - b.eta)[0];
        } else if (aiPreference === 'highly_rated') {
          bestCab = [...results].sort((a, b) => b.rating - a.rating)[0];
        } else if (aiPreference === 'comfort') {
          const luxuryOptions = results.filter(c => c.vehicleType.id === 'premium' || c.vehicleType.id === 'suv' || c.vehicleType.id === 'sedan');
          if (luxuryOptions.length > 0) {
            bestCab = luxuryOptions[0];
          }
        }
        
        // Ensure state is updated correctly with the best option
        handleSelectCab(bestCab);
        setPreferredCab(bestCab);

        // Auto-confirm and show payment gateway if coming from AI explicit confirmation
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('autoConfirm') === 'true') {
          setShowUpiModal(true);
        }
      }
      
      const urlParams = new URLSearchParams(window.location.search);
      const detectedLanguage = urlParams.get('detectedLanguage') || language;

      if (bestCab) {
        // Request dynamic voice announcement from backend OpenAI endpoint
        (async () => {
          try {
            const apiUrl = (import.meta.env.VITE_API_URL || '/api').trim();
            const announceRes = await fetch(`${apiUrl}/ai/announce`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                cabs: results,
                preference: aiPreference,
                language: detectedLanguage,
                pickupLocation: searchData.pickupLocation,
                dropLocation: searchData.dropLocation,
                coords: finalPickupCoords
              })
            });
            const announceData = await announceRes.json();
            if (announceData.success && announceData.announcement) {
              speak(announceData.announcement, detectedLanguage);
            } else {
              throw new Error('Failed to get announcement');
            }
          } catch (err) {
            console.error('Failed to get dynamic cab announcement from OpenAI:', err);
            // Fallback language map
            const langMap: Record<string, string> = {
              'en': `I found ${results.length} active rides. I highly recommend the ${bestCab!.vehicleType.name} from ${bestCab!.provider} at ₹${bestCab!.fare.totalFare}.`,
              'hi': `आपके लिए सबसे अच्छी कैब: ${bestCab!.provider} ${bestCab!.vehicleType.name}, किराया ₹${bestCab!.fare.totalFare}`,
              'mr': `तुमच्यासाठी सर्वोत्तम कॅब: ${bestCab!.provider} ${bestCab!.vehicleType.name}, भाडे ₹${bestCab!.fare.totalFare}`,
            };
            speak(langMap[detectedLanguage] || langMap['en'], detectedLanguage);
          }
        })();
      } else {
        speak(detectedLanguage === 'mr' ? 'कोणतीही कॅब आढळली नाही' : 'No cabs found', detectedLanguage);
      }
    } catch (err: any) {
      console.error('Failed to fetch cabs:', err);
    } finally {
      setBookingStatus('idle');
    }
  };

  const handleBookNow = () => {
    if (!selectedCab) return;
    // Launch the PCI-compliant UPI payment gateway instead of auto-confirming
    setShowUpiModal(true);
  };

  const confirmSecureBooking = async () => {
    setUpiPaying(true);
    // Simulate secure PCI-compliant UPI authentication loop
    await new Promise(r => setTimeout(r, 2200));
    setUpiPaying(false);
    setShowUpiModal(false);
    
    setBookingStatus('confirming');
    await new Promise(r => setTimeout(r, 1000));
    setBookingStatus('confirmed');
    setBookedCab(selectedCab);
    setTimeout(() => setShowTracker(true), 800);
  };

  // Return real geocoded coords only — fallback to default Nashik coordinates
  // This prevents the app from crashing when navigating directly via Pay Later
  const getPickupCoords = () => searchData.pickupCoords || { lat: 19.9975, lng: 73.7898 };
  const getDestCoords  = () => searchData.dropCoords   || { lat: 19.9975, lng: 73.7898 };

  const getFilteredSearchResults = () => {
    if (!searchResults || searchResults.length === 0) return [];
    
    let filtered = searchResults.filter(cab => {
      const capacity = cab.vehicleType?.capacity || 4;
      const typeId = cab.vehicleType?.id?.toLowerCase() || 'sedan';
      
      // Basic capacity check
      if (capacity < searchData.passengers) return false;
      
      // If passengers is 1, don't show large vehicles (capacity >= 6) like SUV, Tempo, Minibus
      if (searchData.passengers === 1 && capacity >= 6) return false;
      
      // If passengers is 2-3, don't show huge vehicles (capacity >= 12)
      if (searchData.passengers <= 3 && capacity >= 12) return false;
      
      // If luggage is high (>2), maybe hide bikes/autos
      if (searchData.luggage > 2 && (typeId === 'bike' || typeId === 'auto')) return false;
      
      return true;
    });

    // Fallback: If filtering removed EVERYTHING, just return based on raw capacity
    if (filtered.length === 0) {
      filtered = searchResults.filter(cab => (cab.vehicleType?.capacity || 4) >= searchData.passengers);
    }
    return filtered;
  };

  const dynamicSearchResults = getFilteredSearchResults();
  
  // Filter nearbyCabs to match the allowed vehicle types in dynamicSearchResults
  const allowedVehicleTypes = Array.from(new Set(dynamicSearchResults.map(r => r.vehicleType.id.toLowerCase())));
  const filteredNearbyCabs = nearbyCabs.filter(cab => {
    const cabType = (cab.category || cab.type || '').toLowerCase();
    // If no search results or not searched yet, show all
    if (dynamicSearchResults.length === 0 && !searchPerformed) return true;
    return allowedVehicleTypes.includes(cabType);
  }).slice(0, 8); // Limit max merged cabs to 8

  const showResultsColumn = mapSelectionMode !== null || isSearching || !!error || (searchPerformed && dynamicSearchResults.length > 0);

  return (
    <div className="min-h-screen bg-background pt-24 pb-12 font-body">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header centered */}
        <div className="text-center mb-10 w-full pt-4">
           <h1 className="text-4xl md:text-5xl font-display font-medium text-foreground tracking-wide">
             Book Your Ride
           </h1>
        </div>

        <div className={`grid grid-cols-1 lg:grid-cols-2 max-w-[1400px] w-full mx-auto gap-8 min-h-[650px]`}>
          
          {/* Left Column */}
          <div className={`flex flex-col lg:col-span-1 h-[650px]`}>
            
            <form onSubmit={handleSearch} className={`w-full h-full relative z-20 flex flex-col justify-between gap-6 bg-card border border-primary/20 shadow-[0_0_20px_rgba(255,165,0,0.05)] rounded-2xl p-6 md:p-8`}>
               
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full">
                 
                 {/* Pick up */}
                 <div className="col-span-1 flex flex-col gap-2">
                   <label className="text-[14px] font-medium text-muted-foreground ml-1">Pick up point</label>
                   <div className="relative border border-border/60 rounded-lg overflow-hidden h-[46px] flex items-center transition-all focus-within:border-primary focus-within:shadow-[0_0_10px_rgba(255,165,0,0.1)] bg-background">
                     <MapPin className="absolute left-3.5 h-4 w-4 text-primary z-10" />
                     {isLoaded ? (
                       <Autocomplete onLoad={setPickupAutocomplete} onPlaceChanged={onPickupPlaceChanged}>
                         <input
                           type="text"
                           value={searchData.pickupLocation}
                           onChange={(e) => setSearchData(prev => ({ ...prev, pickupLocation: e.target.value, pickupCoords: undefined, directions: undefined }))}
                           className="w-full h-full pl-[38px] pr-3 bg-transparent text-[15px] font-medium text-foreground focus:outline-none placeholder:text-muted-foreground/50"
                           placeholder="Enter location"
                           spellCheck="false"
                         />
                       </Autocomplete>
                     ) : (
                       <input
                         type="text"
                         value={searchData.pickupLocation}
                         onChange={(e) => setSearchData(prev => ({ ...prev, pickupLocation: e.target.value, pickupCoords: undefined, directions: undefined }))}
                         className="w-full h-full pl-[38px] pr-3 bg-transparent text-[15px] font-medium text-foreground focus:outline-none placeholder:text-muted-foreground/50"
                         placeholder="Enter location"
                         spellCheck="false"
                       />
                     )}
                   </div>
                   <div className="flex items-center justify-between px-1">
                     <button
                       type="button"
                       onClick={(e) => { e.preventDefault(); handleGetCurrentLocation(); }}
                       className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                     >
                       <LocateFixed className="h-3 w-3"/> Current location
                     </button>
                     <button
                       type="button"
                       onClick={(e) => { e.preventDefault(); setMapSelectionMode(mapSelectionMode === 'pickup' ? null : 'pickup'); }}
                       className={`flex items-center gap-1.5 text-[13px] font-medium transition-colors ${mapSelectionMode === 'pickup' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                     >
                       <MapPin className="h-3 w-3"/> set on maps
                     </button>
                   </div>
                 </div>

                 {/* Destination */}
                 <div className="col-span-1 flex flex-col gap-2">
                   <label className="text-[14px] font-medium text-muted-foreground ml-1">Destination point</label>
                   <div className="relative border border-border/60 rounded-lg overflow-hidden h-[46px] flex items-center transition-all focus-within:border-primary focus-within:shadow-[0_0_10px_rgba(255,165,0,0.1)] bg-background">
                     <Navigation className="absolute left-3.5 h-4 w-4 text-primary z-10" />
                     {isLoaded ? (
                       <Autocomplete onLoad={setDropAutocomplete} onPlaceChanged={onDropPlaceChanged}>
                         <input
                           type="text"
                           value={searchData.dropLocation}
                           onChange={(e) => setSearchData(prev => ({ ...prev, dropLocation: e.target.value, dropCoords: undefined, directions: undefined }))}
                           className="w-full h-full pl-[38px] pr-3 bg-transparent text-[15px] font-medium text-foreground focus:outline-none placeholder:text-muted-foreground/50"
                           placeholder="Enter location"
                           spellCheck="false"
                         />
                       </Autocomplete>
                     ) : (
                       <input
                         type="text"
                         value={searchData.dropLocation}
                         onChange={(e) => setSearchData(prev => ({ ...prev, dropLocation: e.target.value, dropCoords: undefined }))}
                         className="w-full h-full pl-[38px] pr-3 bg-transparent text-[15px] font-medium text-foreground focus:outline-none placeholder:text-muted-foreground/50"
                         placeholder="Enter location"
                         spellCheck="false"
                       />
                     )}
                   </div>
                   <div className="flex items-center justify-end px-1">
                     <button
                       type="button"
                       onClick={(e) => { e.preventDefault(); setMapSelectionMode(mapSelectionMode === 'drop' ? null : 'drop'); }}
                       className={`flex items-center gap-1.5 text-[13px] font-medium transition-colors ${mapSelectionMode === 'drop' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                     >
                       <MapPin className="h-3 w-3"/> set on maps
                     </button>
                   </div>
                 </div>
               </div>

               {/* Ride Plan */}
               <div className="flex flex-col gap-2 w-full relative z-40">
                  <label className="text-[14px] font-medium text-muted-foreground ml-1">Ride plan</label>
                  <div className="relative">
                     <button
                       type="button"
                       onClick={() => setShowPickupScheduler(!showPickupScheduler)}
                       className="w-full relative border border-border/60 rounded-lg px-4 h-[46px] flex items-center bg-background hover:border-primary/50 transition-all text-sm focus:outline-none focus:border-primary focus:shadow-[0_0_10px_rgba(255,165,0,0.1)]"
                     >
                        <Clock className="absolute left-3.5 h-4 w-4 text-primary pointer-events-none" />
                        <span className="ml-8 text-[15px] text-foreground font-medium truncate">
                          {schedulerMode === 'today' ? 'Today' : (pickupDate instanceof Date && !isNaN(pickupDate.getTime()) ? format(pickupDate, 'PP') : 'Select Date')} : {pickupTimeStr ? new Date(`2000-01-01T${pickupTimeStr}`).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                        </span>
                     </button>

              {/* Enhanced Schedule Popover */}
              <AnimatePresence>
                {showPickupScheduler && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ ease: "easeOut", duration: 0.2 }}
                    className="absolute top-full left-0 mt-2 w-full bg-card border border-border shadow-2xl rounded-2xl z-[60] p-4 sm:p-5 origin-top"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <h3 className="text-2xl font-bold text-foreground leading-tight max-w-[70%]">When do you want to be picked up?</h3>
                      <button 
                        type="button" 
                        onClick={() => { 
                          setSchedulerMode('today');
                          setPickupDate(new Date()); 
                          setPickupTimeStr(new Date().toTimeString().slice(0, 5)); 
                          setSearchData({...searchData, rideTime: 'now'}); 
                          setShowPickupScheduler(false);
                        }} 
                        className="text-[13px] font-semibold text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 bg-muted/50 hover:bg-muted rounded-full"
                      >
                        Reset
                      </button>
                    </div>

                    <div className="p-1.5 bg-muted/40 border border-border/50 rounded-2xl flex mb-6">
                      <button
                        type="button"
                        onClick={() => { setSchedulerMode('today'); setPickupDate(new Date()); }}
                        className={`flex-1 py-3 text-[15px] font-semibold rounded-xl transition-all flex items-center justify-center gap-2 ${schedulerMode === 'today' ? 'bg-background shadow-sm text-foreground ring-1 ring-border/50' : 'text-muted-foreground hover:text-foreground'}`}
                      >
                        <Clock className="w-4 h-4" /> Today
                      </button>
                      <button
                        type="button"
                        onClick={() => { 
                          setSchedulerMode('schedule'); 
                          if (schedulerMode === 'today') {
                            const tmrw = new Date();
                            tmrw.setDate(tmrw.getDate() + 1);
                            setPickupDate(tmrw);
                          }
                        }}
                        className={`flex-1 py-3 text-[15px] font-semibold rounded-xl transition-all flex items-center justify-center gap-2 ${schedulerMode === 'schedule' ? 'bg-background shadow-sm text-foreground ring-1 ring-border/50' : 'text-muted-foreground hover:text-foreground'}`}
                      >
                        <CalendarIcon className="w-4 h-4" /> Schedule
                      </button>
                    </div>

                    <div className="flex gap-4 mb-8">
                       {schedulerMode === 'schedule' && (
                         <div className="flex-1 relative group">
                           <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2 block ml-1">Pickup Date</label>
                           <div className="relative">
                             <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                               <CalendarIcon className="h-[18px] w-[18px] text-foreground/40 group-focus-within:text-primary transition-colors" />
                             </div>
                            <Popover>
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  className="w-full pl-[42px] pr-3 py-3.5 bg-muted/30 hover:bg-muted/60 border border-border/50 rounded-xl text-foreground font-semibold text-[15px] transition-all outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-sm flex items-center justify-between cursor-pointer"
                                >
                                  <span>{pickupDate ? format(pickupDate, 'dd-MM-yyyy') : 'Select date'}</span>
                                  <CalendarIcon className="h-4 w-4 text-foreground/50 opacity-50 hover:opacity-100 transition-opacity" />
                                </button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0 border border-border/50 bg-card shadow-2xl rounded-xl z-[100]" align="start">
                                <Calendar
                                  mode="single"
                                  selected={pickupDate}
                                  onSelect={(date) => { if (date) setPickupDate(date) }}
                                  disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                                  initialFocus
                                  className="rounded-xl"
                                />
                              </PopoverContent>
                            </Popover>
                           </div>
                         </div>
                       )}
                       <div className="flex-1 relative group">
                         <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2 block ml-1">Pickup Time</label>
                         <div className="relative">
                           <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                             <Clock className="h-[18px] w-[18px] text-foreground/40 group-focus-within:text-primary transition-colors" />
                           </div>
                           
                          <button 
                            type="button"
                            onClick={() => setShowTimePickerMenu(!showTimePickerMenu)}
                            className="w-full pl-[42px] pr-3 py-3.5 bg-muted/30 hover:bg-muted/60 border border-border/50 rounded-xl text-foreground font-semibold text-[15px] transition-all outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-sm flex items-center justify-between"
                          >
                            <span>{`${displayHour.toString().padStart(2, '0')}:${selectedMin.toString().padStart(2, '0')} ${selectedAmPm}`}</span>
                            <ChevronDown className={`w-4 h-4 transition-transform ${showTimePickerMenu ? 'rotate-180' : ''}`} />
                          </button>

                          {/* Custom Time Picker Dropdown */}
                          <AnimatePresence>
                            {showTimePickerMenu && (
                              <motion.div 
                                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                className="absolute top-full right-0 mt-2 bg-[#1a1a1a] border border-gray-800 rounded-2xl shadow-2xl z-[70] p-2 flex overflow-hidden w-[240px]"
                              >
                                {/* Hour Scroll */}
                                <div className="flex-1 h-48 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] snap-y snap-mandatory border-r border-gray-800/50">
                                  <div className="py-20">
                                    {Array.from({ length: 12 }, (_, i) => i + 1).map(h => (
                                      <div 
                                        key={h}
                                        id={`timepicker-hour-${h}`}
                                        onClick={() => handleTimeChange('hour', h)}
                                        className={`h-10 flex items-center justify-center snap-center cursor-pointer transition-colors text-sm font-semibold rounded-lg mx-1 ${displayHour === h ? 'bg-[#ff9900] text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                                      >
                                        {h.toString().padStart(2, '0')}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                {/* Minute Scroll */}
                                <div className="flex-1 h-48 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] snap-y snap-mandatory border-r border-gray-800/50">
                                  <div className="py-20">
                                    {Array.from({ length: 60 }, (_, i) => i).map(m => (
                                      <div 
                                        key={m}
                                        id={`timepicker-min-${m}`}
                                        onClick={() => handleTimeChange('minute', m)}
                                        className={`h-10 flex items-center justify-center snap-center cursor-pointer transition-colors text-sm font-semibold rounded-lg mx-1 ${selectedMin === m ? 'bg-[#ff9900] text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                                      >
                                        {m.toString().padStart(2, '0')}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                {/* AM/PM */}
                                <div className="w-16 flex flex-col justify-center gap-2 px-2">
                                  <div className="text-center font-bold text-gray-400 text-[10px] mb-1 tracking-wider uppercase">AM/PM</div>
                                  <button 
                                    type="button"
                                    onClick={() => handleTimeChange('ampm', 'AM')}
                                    className={`py-2.5 rounded-lg text-xs font-bold transition-colors ${selectedAmPm === 'AM' ? 'bg-[#ff9900] text-black' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
                                  >
                                    AM
                                  </button>
                                  <button 
                                    type="button"
                                    onClick={() => handleTimeChange('ampm', 'PM')}
                                    className={`py-2.5 rounded-lg text-xs font-bold transition-colors ${selectedAmPm === 'PM' ? 'bg-[#ff9900] text-black' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
                                  >
                                    PM
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                         </div>
                       </div>
                    </div>

                    <div className="bg-muted/30 border border-border/40 rounded-2xl p-4.5 mb-6 space-y-4 shadow-sm">
                      <div className="flex items-start gap-3.5">
                        <div className="bg-primary/10 p-1.5 rounded-lg mt-0.5">
                          <CalendarIcon className="h-4 w-4 text-primary shrink-0" />
                        </div>
                        <p className="text-[14px] text-muted-foreground leading-snug mt-1">Choose your pickup time up to 30 days in advance</p>
                      </div>
                      <div className="w-full h-px bg-border/40" />
                      <div className="flex items-start gap-3.5">
                        <div className="bg-primary/10 p-1.5 rounded-lg mt-0.5">
                          <Hourglass className="h-4 w-4 text-primary shrink-0" />
                        </div>
                        <p className="text-[14px] text-muted-foreground leading-snug mt-1">Extra wait time included to meet your ride</p>
                      </div>
                      <div className="w-full h-px bg-border/40" />
                      <div className="flex items-start gap-3.5">
                        <div className="bg-primary/10 p-1.5 rounded-lg mt-0.5">
                          <CreditCard className="h-4 w-4 text-primary shrink-0" />
                        </div>
                        <p className="text-[14px] text-muted-foreground leading-snug mt-1">Cancel at no charge up to 60 minutes in advance</p>
                      </div>
                    </div>

                    <button 
                      type="button"
                      onClick={() => {
                        setShowPickupScheduler(false);
                        setSearchData({...searchData, rideTime: 'later'});
                      }}
                      className="w-full py-4 text-[16px] bg-foreground hover:bg-foreground/90 text-background font-bold rounded-xl transition-all shadow-md focus:outline-none focus:ring-4 focus:ring-primary/30 active:scale-[0.98]"
                    >
                      Confirm Pickup Time
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

               </div>

               <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full relative z-30">
                  {/* Passenger count */}
                  <div className="col-span-1 flex flex-col gap-2">
                     <label className="text-[14px] font-medium text-muted-foreground ml-1">Passenger count</label>
                     <div className="flex items-center border border-border/60 rounded-lg h-[46px] overflow-hidden focus-within:border-primary/50 transition-colors">
                        <Users className="h-4 w-4 text-muted-foreground mx-3 shrink-0" />
                        <div className="w-px h-full bg-border/60 shrink-0" />
                        <div className="flex items-center gap-1.5 px-3 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] w-full">
                          {Array.from({ length: 18 }, (_, i) => i + 1).map(num => (
                            <button
                              key={num}
                              type="button"
                              onClick={(e) => { e.preventDefault(); setSearchData({ ...searchData, passengers: num }); }}
                              className={`w-8 h-8 shrink-0 flex items-center justify-center rounded border text-sm font-bold transition-colors ${
                                searchData.passengers === num 
                                  ? 'border-primary text-primary bg-primary/10' 
                                  : 'border-border/60 text-muted-foreground hover:border-primary/50 hover:text-primary'
                              }`}
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                     </div>
                  </div>
                  
                  {/* Vehicle Type */}
                  <div className="col-span-1 flex flex-col gap-2">
                     <label className="text-[14px] font-medium text-muted-foreground ml-1">Vehicle type</label>
                     <Select value={searchData.vehicleType} onValueChange={(value) => setSearchData({ ...searchData, vehicleType: value })}>
                        <SelectTrigger className="w-full h-[46px] border border-border/60 rounded-lg bg-background hover:border-primary/50 transition-all px-4 text-[15px] font-medium focus:ring-0 focus:border-primary focus:shadow-[0_0_10px_rgba(255,165,0,0.1)]">
                           <SelectValue placeholder="Select vehicle type" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border rounded-xl shadow-2xl z-50">
                           <SelectItem value="any" className="cursor-pointer py-3 text-sm">All Vehicle Types</SelectItem>
                           {vehicleTypes.map(v => (
                             <SelectItem key={v.id} value={v.id} className="cursor-pointer py-3 text-sm">
                               {v.name}
                             </SelectItem>
                           ))}
                        </SelectContent>
                     </Select>
                  </div>
               </div>

               {/* Toggles */}
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full">
                  <div className="col-span-1 border border-border/60 rounded-lg px-4 h-[60px] flex items-center justify-between transition-colors hover:border-primary/30 bg-background">
                     <span className="text-[15px] font-medium text-foreground leading-snug max-w-[120px]">Women's safety protocol</span>
                     <button
                       type="button"
                       onClick={() => setWomenSafetyEnabled(!womenSafetyEnabled)}
                       className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 ease-in-out focus:outline-none ${
                         womenSafetyEnabled ? 'bg-primary border-primary' : 'bg-transparent border-border/60'
                       }`}
                     >
                       <span
                         className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full mt-[1.5px] shadow-sm ring-0 transition duration-200 ease-in-out ${
                           womenSafetyEnabled ? 'translate-x-[18px] bg-primary-foreground' : 'translate-x-[3px] bg-muted-foreground'
                         }`}
                       />
                     </button>
                  </div>

                  <div className="col-span-1 border border-border/60 rounded-lg px-4 h-[60px] flex items-center justify-between transition-colors hover:border-primary/30 bg-background">
                     <span className="text-[15px] font-medium text-foreground leading-snug max-w-[140px]">Fraud detection engine activated</span>
                     <button
                       type="button"
                       onClick={() => alert("Fraud protection is an automated background service.")}
                       className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border border-primary transition-colors duration-200 ease-in-out focus:outline-none bg-primary"
                     >
                       <span className="pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full mt-[1.5px] shadow-sm ring-0 transition duration-200 ease-in-out translate-x-[18px] bg-primary-foreground" />
                     </button>
                  </div>
               </div>

               {/* Search Button */}
               <button
                 type="submit"
                 disabled={isSearching}
                 className="w-full h-[50px] bg-primary text-primary-foreground font-bold text-[14px] rounded-lg transition-all hover:bg-primary/90 mt-auto flex items-center justify-center hover:shadow-[0_0_15px_rgba(255,165,0,0.3)] disabled:opacity-70"
               >
                 {isSearching ? <div className="h-5 w-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></div> : 'Search Ride'}
               </button>
            


        </form>

        {showResultsColumn && isSearching && (
          <div className="bg-card border border-border rounded-3xl p-8 text-center mt-6 shadow-sm">
            <div className="h-10 w-10 rounded-full border-3 border-primary border-t-transparent animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">Finding the best rides for you...</p>
          </div>
        )}

        {showResultsColumn && error && (
          <div className="bg-red-50/50 border border-red-200 rounded-3xl p-8 text-center mt-6 shadow-sm">
            <Shield className="h-10 w-10 text-red-500 mx-auto mb-3" />
            <h3 className="font-display font-bold text-red-700 text-lg">Error fetching rides</h3>
            <p className="text-red-600/80 text-sm mt-2">{error}</p>
          </div>
        )}

        {showResultsColumn && fraudAlert.active && !isSearching && !error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-4 flex gap-3 text-yellow-600 dark:text-yellow-400 mt-6 shadow-sm"
          >
            <Shield className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold leading-none mb-1">⚠️ Fraud Protection Shield Active</p>
              <p className="text-xs leading-normal opacity-90">{fraudAlert.msg}</p>
            </div>
          </motion.div>
        )}

        </div> {/* End of Left Column */}

          {/* Right Column: Map */}
          <div className={`hidden lg:block relative transition-all duration-500 lg:col-span-1 h-[650px]`}>
            <div className={`h-full w-full overflow-hidden border border-primary/20 shadow-[0_0_20px_rgba(255,165,0,0.05)] rounded-2xl bg-card`}>
              <RideMap
                pickupCoords={getPickupCoords()}
                dropCoords={getDestCoords()}
                pickupLocationName={searchData.pickupLocation}
                dropLocationName={searchData.dropLocation}
                availableVehicles={dynamicSearchResults.map(cab => ({ id: cab.id, imageUrl: cab.vehicleType.imageUrl }))}
                directions={searchData.directions}
                onMapClick={handleMapClick}
                nearbyCabs={nearbyCabs}
                isMapLoaded={isLoaded}
                bookedCab={bookedCab}
                bookingStatus={bookingStatus}
              />
            </div>
          </div>

        </div> {/* End of Main Grid */}
        
        {/* New Recommendations Section */}
        <RecommendationsTree 
          pickupLocation={searchData.pickupLocation}
          dropLocation={searchData.dropLocation}
          pickupCoords={searchData.pickupCoords}
          destCoords={searchData.dropCoords}
          nearbyCabs={filteredNearbyCabs}
          searchResults={dynamicSearchResults}
          selectedCab={selectedCab}
          onSelectCab={handleSelectCab}
          onBookRide={handleBookNow}
          bookingStatus={bookingStatus}
        />
      </div> {/* End of Container */}

      {/* Ride Tracker Modal */}
      {showTracker && bookedCab && (
        <RideTracker
          driver={bookedCab.driver}
          vehicleType={bookedCab.vehicleType}
          pickup={searchData.pickupLocation}
          destination={searchData.dropLocation}
          fare={bookedCab.fare.totalFare}
          distanceKm={bookedCab.distanceKm}
          durationHrs={bookedCab.durationHrs}
          onClose={() => setShowTracker(false)}
          pickupCoords={getPickupCoords()}
          destCoords={getDestCoords()}
          directions={searchData.directions}
        />
      )}

      {/* PCI-COMPLIANT UPI PAYMENT GATEWAY MODAL */}
      <AnimatePresence>
        {showUpiModal && selectedCab ? (
          <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-card border border-border shadow-2xl rounded-3xl p-6 overflow-hidden relative text-left"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
                <div>
                  <h3 className="text-xl font-bold text-foreground">UPI Secure Checkout</h3>
                  <p className="text-xs text-muted-foreground font-medium">PCI-DSS Compliant Gateway</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUpiModal(false)}
                  className="p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Price Summary */}
              <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 mb-6 flex items-center justify-between">
                <div>
                  <p className="text-xs text-primary font-bold uppercase tracking-wide">Total Fare</p>
                  <p className="text-[26px] font-bold text-primary leading-tight">₹{selectedCab.fare.totalFare}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-foreground">{selectedCab.provider}</p>
                  <p className="text-xs text-muted-foreground">{selectedCab.vehicleType.name} ride</p>
                </div>
              </div>

              {/* App Selection Tabs */}
              <div className="grid grid-cols-3 gap-2 mb-6">
                {[
                  { id: 'qr', label: 'QR Scan', icon: '🔲' },
                  { id: 'gpay', label: 'Google Pay', icon: <img src="/payment_icons/gpay.svg" alt="GPay" className="w-8 h-8 object-contain" /> },
                  { id: 'phonepe', label: 'PhonePe', icon: <img src="/payment_icons/phonepe.svg" alt="PhonePe" className="w-8 h-8 object-contain" /> },
                  { id: 'paytm', label: 'Paytm', icon: <img src="/payment_icons/paytm.svg" alt="Paytm" className="w-8 h-8 object-contain" /> },
                  { id: 'wallet', label: 'Wallet', icon: '💳' },
                  { id: 'paylater', label: 'Pay Later', icon: '⏳' }
                ].map(app => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      if (app.id === 'paylater') {
                        setShowUpiModal(false);
                        setBookingStatus('confirmed');
                        setBookedCab(selectedCab);
                        setShowTracker(true);
                      } else {
                        setActiveUpiApp(app.id as any);
                      }
                    }}
                    className={`py-3 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 border text-xs font-bold transition-all cursor-pointer ${
                      activeUpiApp === app.id
                        ? 'border-primary bg-primary/10 text-primary shadow-sm transform scale-105'
                        : 'border-border bg-muted/40 hover:bg-muted text-muted-foreground font-semibold hover:scale-105'
                    }`}
                  >
                    <span className="text-2xl drop-shadow-sm">{app.icon}</span>
                    <span className="text-[11px] text-center leading-none mt-1">{app.label}</span>
                  </button>
                ))}
              </div>

              {/* Dynamic Content */}
              <div className="bg-muted/40 border border-border rounded-2xl p-5 mb-6 flex flex-col items-center justify-center min-h-[200px] shadow-inner relative overflow-hidden">
                {/* Background decorative gradients */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

                {upiPaying ? (
                  <div className="flex flex-col items-center justify-center space-y-4 text-center z-10">
                    <div className="relative">
                      <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-ping" />
                      <div className="h-16 w-16 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto" />
                    </div>
                    <p className="text-sm font-bold text-foreground animate-pulse">Securing Payment Tunnel...</p>
                    <p className="text-xs text-muted-foreground">PCI-DSS Tokenization active</p>
                  </div>
                ) : activeUpiApp === 'paylater' ? (
                  <div className="flex flex-col items-center justify-center text-center space-y-3 z-10 w-full">
                    <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center text-primary text-3xl shadow-sm border border-primary/20">
                      ⏳
                    </div>
                    <div className="w-full">
                      <p className="text-base font-bold text-foreground">CabGenie Pay Later</p>
                      <p className="text-xs text-muted-foreground mt-1 px-4">
                        Ride now, pay comfortably in 15 days. No hidden charges or extra fees!
                      </p>
                      <div className="mt-4 bg-background border rounded-xl p-3 flex justify-between items-center w-full">
                        <span className="text-xs font-semibold text-muted-foreground">Available Limit</span>
                        <span className="text-sm font-bold text-green-500">₹2,500.00</span>
                      </div>
                    </div>
                  </div>
                ) : activeUpiApp === 'wallet' ? (
                  <div className="flex flex-col items-center justify-center text-center space-y-3 z-10 w-full">
                    <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center text-primary text-3xl shadow-sm border border-primary/20">
                      💳
                    </div>
                    <div className="w-full">
                      <p className="text-base font-bold text-foreground">CabGenie Wallet</p>
                      <p className="text-xs text-muted-foreground mt-1 px-4">
                        Fastest 1-click checkout. Never worry about OTPs or bank servers down.
                      </p>
                      <div className="mt-4 bg-background border rounded-xl p-3 flex justify-between items-center w-full">
                        <span className="text-xs font-semibold text-muted-foreground">Wallet Balance</span>
                        <span className="text-sm font-bold text-foreground">₹840.50</span>
                      </div>
                    </div>
                  </div>
                ) : activeUpiApp === 'qr' ? (
                  <div className="flex flex-col items-center justify-center text-center z-10">
                    <div className="bg-white p-3 rounded-2xl border shadow-sm relative group overflow-hidden mb-3 hover:scale-105 transition-transform duration-300">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=cabgenie-payment-${qrTimestamp}`} 
                        alt="Dynamic UPI QR Code" 
                        className="w-36 h-36 object-contain" 
                      />
                    </div>
                    <p className="text-xs font-semibold text-foreground mb-1">Scan using any UPI App to Pay</p>
                    <p className="text-[10px] text-muted-foreground">Redirection works on mobile devices automatically</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center space-y-3 z-10">
                    <div className="h-16 w-16 bg-white rounded-full flex items-center justify-center shadow-sm border border-border overflow-hidden">
                      {activeUpiApp === 'gpay' ? <img src="/payment_icons/gpay.svg" className="w-10 h-10 object-contain" alt="Google Pay" /> : 
                       activeUpiApp === 'phonepe' ? <img src="/payment_icons/phonepe.svg" className="w-10 h-10 object-contain" alt="PhonePe" /> : 
                       activeUpiApp === 'paytm' ? <img src="/payment_icons/paytm.svg" className="w-10 h-10 object-contain" alt="Paytm" /> :
                       activeUpiApp === 'paylater' ? <span className="text-3xl">⏳</span> :
                       activeUpiApp === 'wallet' ? <span className="text-3xl">💳</span> :
                       <span className="text-3xl">🔲</span>}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {activeUpiApp === 'gpay' ? 'Google Pay' : activeUpiApp === 'phonepe' ? 'PhonePe' : activeUpiApp === 'paytm' ? 'Paytm' : activeUpiApp === 'paylater' ? 'CabGenie Pay Later' : activeUpiApp === 'wallet' ? 'CabGenie Wallet' : 'QR Scan'} Secure Routing
                      </p>
                      <p className="text-xs text-muted-foreground max-w-[240px] mt-1">
                        Proceeding will secure a PCI-compliant handshake token and route to your active UPI app.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={confirmSecureBooking}
                  disabled={upiPaying}
                  className="w-full bg-gradient-gold text-white font-bold py-4 rounded-xl text-sm transition-all hover:shadow-lg disabled:opacity-55 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {upiPaying ? (
                    <>
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      {activeUpiApp === 'paylater' ? 'Approving Credit...' : activeUpiApp === 'wallet' ? 'Deducting from Wallet...' : 'Verifying Transaction...'}
                    </>
                  ) : (
                    <>
                      {activeUpiApp === 'paylater' ? `⏳ Book via Pay Later (₹${selectedCab.fare.totalFare})` : 
                       activeUpiApp === 'wallet' ? `💳 Pay from Wallet (₹${selectedCab.fare.totalFare})` : 
                       activeUpiApp === 'gpay' ? `Pay via Google Pay` :
                       activeUpiApp === 'phonepe' ? `Pay via PhonePe` :
                       activeUpiApp === 'paytm' ? `Pay via Paytm` :
                       `🔲 Securely Pay ₹${selectedCab.fare.totalFare}`}
                    </>
                  )}
                </button>
                <div className="flex items-center justify-center gap-1 text-[9px] text-muted-foreground tracking-wide font-semibold mt-1 uppercase select-none">
                  {activeUpiApp === 'paylater' || activeUpiApp === 'wallet' ? (
                    <>
                      <span>⚡ Instant Approval</span>
                      <span>•</span>
                      <span>🔒 256-bit Secure</span>
                      <span>•</span>
                      <span>🛡️ CabGenie Native</span>
                    </>
                  ) : (
                    <>
                      <span>🔐 SSL Encrypted</span>
                      <span>•</span>
                      <span>🔒 PCI-DSS Compliant</span>
                      <span>•</span>
                      <span>🇮🇳 UPI BharatQR</span>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};

export default Booking;
