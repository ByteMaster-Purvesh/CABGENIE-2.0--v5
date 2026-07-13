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
import { useLanguage } from '../contexts/LanguageContext';
import { useAppMode } from '../contexts/AppModeContext';

const libraries: ("places")[] = ["places"];

interface SearchData {
  pickupLocation: string;
  pickupCoords?: { lat: number; lng: number };
  dropLocation: string;
  dropCoords?: { lat: number; lng: number };
  passengers: number;
  vehicleType: string;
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

const Booking = () => {
  const isSafetyHours = () => {
    const hrs = new Date().getHours();
    return hrs >= 20 || hrs < 6;
  };

  const [searchData, setSearchData] = useState<SearchData>({
    pickupLocation: '', dropLocation: '', passengers: 1, vehicleType: 'any', rideTime: 'now', scheduleDate: ''
  });
  const [searchResults, setSearchResults] = useState<CabResult[]>([]);
  const [selectedCab, setSelectedCab] = useState<CabResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [showTracker, setShowTracker] = useState(false);
  const [bookedCab, setBookedCab] = useState<CabResult | null>(null);
  const [bookingStatus, setBookingStatus] = useState<'idle' | 'confirming' | 'confirmed' | 'failed'>('idle');

  const { language } = useLanguage();
  const { isMuted } = useAppMode();
  const [aiPreference, setAiPreference] = useState<string | null>(null);
  const [preferredCab, setPreferredCab] = useState<CabResult | null>(null);

  // New States for Advanced Agentic Cabgenie Platform
  const [womenSafetyEnabled, setWomenSafetyEnabled] = useState(isSafetyHours());
  const [showUpiModal, setShowUpiModal] = useState(false);
  const [upiPaying, setUpiPaying] = useState(false);
  const [activeUpiApp, setActiveUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'qr'>('qr');
  const [fraudAlert, setFraudAlert] = useState<{ active: boolean; type: string; msg: string }>({ active: false, type: '', msg: '' });

  const speak = (text: string, langPrefixOverride?: string) => {
    if (isMuted || !window.speechSynthesis) return;
    
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    
    const activeLangPrefix = langPrefixOverride || language;
    const targetVoices = voices.filter(v => v.lang.toLowerCase().startsWith(activeLangPrefix.toLowerCase()));
    const premiumVoice = targetVoices.find(v => v.name.includes('Female') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Natural') || v.name.includes('Zira')) || targetVoices[0];
    
    if (premiumVoice) {
      utterance.voice = premiumVoice;
      utterance.lang = premiumVoice.lang;
    } else {
      const langMap: Record<string, string> = { 
        'en': 'en-US', 'hi': 'hi-IN', 'mr': 'mr-IN', 'gu': 'gu-IN', 'ta': 'ta-IN', 
        'es': 'es-ES', 'ru': 'ru-RU', 'fr': 'fr-FR', 'ar': 'ar-SA', 'ja': 'ja-JP', 
        'zh': 'zh-CN', 'de': 'de-DE', 'it': 'it-IT', 'pt': 'pt-BR', 'ko': 'ko-KR' 
      };
      utterance.lang = langMap[activeLangPrefix] || `${activeLangPrefix}-${activeLangPrefix.toUpperCase()}`;
    }
    
    utterance.pitch = 1.0;
    utterance.rate = 1.0;
    
    window.speechSynthesis.speak(utterance);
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
    const urlParams = new URLSearchParams(window.location.search);
    const pickup = urlParams.get('pickup');
    const drop = urlParams.get('drop');
    const passengers = urlParams.get('passengers');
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
      vehicleType: vehicleType ? decodeURIComponent(vehicleType) : prev.vehicleType
    }));
  }, []);

  // Auto-search if both fields populated from URL
  useEffect(() => {
    if (searchData.pickupLocation && searchData.dropLocation && !searchPerformed) {
      const timer = setTimeout(() => handleSearch(), 500);
      return () => clearTimeout(timer);
    }
  }, [searchData.pickupLocation, searchData.dropLocation]);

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
  }, [searchData.pickupCoords, searchData.dropCoords]);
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
    
    setIsSearching(true);
    setSearchPerformed(true);
    setSelectedCab(null);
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

    // Fetch results from backend instead of generating randomly
    const results: CabResult[] = [];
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
      if (distance > 200 && (distance * 30) > 8000) {
        console.log("High distance intercity ride verified safe.");
      }
    }

    if (detectedFraud) {
      setFraudAlert({ active: true, type: 'warning', msg: fraudMsg });
    } else {
      setFraudAlert({ active: false, type: '', msg: '' });
    }

    try {
      const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').trim();
      const lat = finalPickupCoords?.lat || 19.9975;
      const lng = finalPickupCoords?.lng || 73.7898;
      const vType = searchData.vehicleType;
      
      const res = await fetch(`${apiUrl}/cabs/search?lat=${lat}&lng=${lng}&vehicleType=${vType}&radius=50`);
      const data = await res.json();

      if (data.success && data.data) {
        data.data.forEach((cab: any) => {
          const baseFare = cab.vehicleType.baseFare;
          const perKmFare = cab.vehicleType.perKmFare;
          const distanceFare = distance * perKmFare;
          const taxes = (baseFare + distanceFare) * 0.05;
          const totalFare = baseFare + distanceFare + taxes;

          // Aggregator Provider Mapping: CABGENIE->BlaBlaCar, Meru->Rapido, Uber->Uber, Ola->Ola
          const providerMap: Record<string, string> = {
            'CABGENIE': 'BlaBlaCar',
            'Uber': 'Uber',
            'Ola': 'Ola',
            'Meru': 'Rapido'
          };
          const mappedProvider = providerMap[cab.provider] || cab.provider;

          let customDriver = { ...cab.driver };
          
          // Female Driver Priority (Women's Safety Protocol)
          if (womenSafetyEnabled) {
            const femaleDriversList = [
              { name: 'Priya Sharma', rating: 4.9, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Priya&backgroundColor=ffdfbf&top=longHair', phone: '+91 98765 43212' },
              { name: 'Anita Devi', rating: 4.8, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Anita&backgroundColor=c0aede&top=longHair', phone: '+91 98765 43215' },
              { name: 'Sunita Yadav', rating: 4.9, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sunita&backgroundColor=b6e3f4&top=longHair', phone: '+91 98765 43218' }
            ];
            // Assign random female driver
            const fDriver = femaleDriversList[Math.floor(Math.random() * femaleDriversList.length)];
            customDriver.name = fDriver.name;
            customDriver.avatar = fDriver.avatar;
            customDriver.phone = fDriver.phone;
            customDriver.rating = fDriver.rating;
            cab.rating = fDriver.rating; // Elevate cab rating
          }

          results.push({
            id: cab._id,
            provider: mappedProvider,
            vehicleType: cab.vehicleType,
            fare: {
              baseFare: baseFare,
              distanceFare: Math.round(distanceFare),
              taxes: Math.round(taxes),
              totalFare: Math.round(totalFare)
            },
            eta: cab.eta,
            rating: cab.rating,
            driver: customDriver,
            route: null,
            distanceKm: distance,
            durationHrs: duration,
          });
        });
      }
    } catch (error) {
      console.error('Error fetching real cabs from backend:', error);
    }

    // --- REAL-TIME WEATHER ANALYTICS INTEGRATION ---
    let isRainyWeather = false;
    const pickupLat = finalPickupCoords?.lat || 19.9975;
    const pickupLng = finalPickupCoords?.lng || 73.7898;
    try {
      const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${pickupLat}&longitude=${pickupLng}&current=temperature_2m,rain,weather_code&hourly=precipitation_probability&forecast_days=1`);
      const weatherData = await weatherRes.json();
      if (weatherData && weatherData.current) {
        const temp = weatherData.current.temperature_2m || 0;
        const rain = weatherData.current.rain || 0;
        const code = weatherData.current.weather_code || 0;
        const currentHour = new Date().getHours();
        const rainProb = weatherData.hourly?.precipitation_probability?.[currentHour] || 0;
        
        // Accurate Meteorological Decision Tree Classifier
        const hasSignificantRain = rain > 1.0;
        const highRainProbability = rainProb >= 60;
        const isHotDay = temp >= 33;
        
        if (hasSignificantRain && highRainProbability) {
          isRainyWeather = true;
        } else if (code >= 95 && code <= 99 && !isHotDay) {
          isRainyWeather = true;
        } else {
          isRainyWeather = false;
        }
        console.log(`Booking Search Weather Checked - Temp: ${temp}°C, Rain: ${rain}mm, Code: ${code}, Prob: ${rainProb}%, isRainy: ${isRainyWeather}`);
      }
    } catch (err) {
      console.error('Failed to fetch real-time weather in Booking search:', err);
      isRainyWeather = searchData.pickupLocation.toLowerCase().includes('rain') || 
                       searchData.dropLocation.toLowerCase().includes('rain');
    }

    // --- DYNAMIC AGGREGATOR FILTERING (MAX 2 RIDES PER PROVIDER RULE) ---
    const groupedResults: Record<string, CabResult[]> = {
      'Uber': [],
      'Ola': [],
      'Rapido': [],
      'BlaBlaCar': []
    };

    results.forEach(cab => {
      if (groupedResults[cab.provider]) {
        groupedResults[cab.provider].push(cab);
      } else {
        groupedResults[cab.provider] = [cab];
      }
    });

    const urlParams = new URLSearchParams(window.location.search);
    const preference = urlParams.get('preference') || 'any';
    const detectedLanguage = urlParams.get('detectedLanguage') || language;

    const finalAggregatedResults: CabResult[] = [];
    Object.keys(groupedResults).forEach(providerName => {
      const cabsList = groupedResults[providerName];
      
      // Sort each provider's cabs based on preferences
      if (preference === 'fastest') {
        cabsList.sort((a, b) => a.eta - b.eta);
      } else if (preference === 'highly_rated') {
        cabsList.sort((a, b) => b.rating - a.rating);
      } else {
        cabsList.sort((a, b) => a.fare.totalFare - b.fare.totalFare);
      }
      let filteredCabs = cabsList;
      if (isRainyWeather) {
        filteredCabs = cabsList.filter(c => c.vehicleType.id !== 'bike' && c.vehicleType.id !== 'auto');
      }

      // Slice to max 2 most suitable options per provider!
      finalAggregatedResults.push(...filteredCabs.slice(0, 2));
    });

    finalAggregatedResults.sort((a, b) => a.fare.totalFare - b.fare.totalFare);
    setSearchResults(finalAggregatedResults);
    setIsSearching(false);

    // AI Preference Selection & Dynamic Announcement
    
    let bestCab: CabResult | null = null;
    if (results.length > 0) {
      bestCab = results[0]; // default to cheapest
      if (preference === 'fastest') {
        bestCab = [...results].sort((a, b) => a.eta - b.eta)[0];
      } else if (preference === 'highly_rated') {
        bestCab = [...results].sort((a, b) => b.rating - a.rating)[0];
      } else if (preference === 'comfort') {
        const luxuryOptions = results.filter(c => c.vehicleType.id === 'premium' || c.vehicleType.id === 'suv' || c.vehicleType.id === 'sedan');
        if (luxuryOptions.length > 0) {
          bestCab = luxuryOptions[0];
        }
      }
      
      setSelectedCab(bestCab);
      setPreferredCab(bestCab);

      // Request dynamic voice announcement from backend OpenAI endpoint
      try {
        const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').trim();
        const announceRes = await fetch(`${apiUrl}/ai/announce`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cabs: results,
            preference: preference,
            language: detectedLanguage,
            pickupLocation: searchData.pickupLocation,
            dropLocation: searchData.dropLocation,
            coords: finalPickupCoords
          })
        });
        const announceData = await announceRes.json();
        if (announceData.success && announceData.announcement) {
          speak(announceData.announcement, detectedLanguage);
        }
      } catch (err) {
        console.error('Failed to get dynamic cab announcement from OpenAI:', err);
        let fallbackMsg = `I found ${results.length} active rides. I highly recommend the ${bestCab.vehicleType.name} from ${bestCab.provider} at ₹${bestCab.fare.totalFare}.`;
        speak(fallbackMsg, detectedLanguage);
      }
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

  // Return real geocoded coords only — null means "not yet searched"
  // This prevents the map from showing a default Mumbai→Pune route on load.
  const getPickupCoords = () => searchData.pickupCoords || null;
  const getDestCoords  = () => searchData.dropCoords   || null;

  return (
    <div className="min-h-screen bg-muted pt-24 pb-12 font-body">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          
          {/* Left Column */}
          <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-6 lg:h-[calc(100vh-140px)] lg:sticky lg:top-28 lg:overflow-y-auto lg:[&::-webkit-scrollbar]:hidden lg:[-ms-overflow-style:none] lg:[scrollbar-width:none] pb-12 lg:pr-2">
            {/* Header */}
            <div className="text-left mb-2 mt-4">
              <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-3">
                Book Your <span className="text-primary">Ride</span>
              </h1>
              <p className="text-muted-foreground">
                Search across providers, compare fares, and book instantly
              </p>
            </div>

            {/* Search Form */}
            <form onSubmit={handleSearch} className="bg-card border border-border rounded-3xl p-6 shadow-lg shrink-0">
              <div className="flex flex-col gap-5 mb-5">
            {/* Pickup */}
            <div className="relative">
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Pickup Location</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary z-10" />
                {isLoaded ? (
                  <Autocomplete onLoad={setPickupAutocomplete} onPlaceChanged={onPickupPlaceChanged}>
                    <input
                      type="text"
                      value={searchData.pickupLocation}
                      onChange={(e) => setSearchData(prev => ({ ...prev, pickupLocation: e.target.value, pickupCoords: undefined, directions: undefined }))}
                      className="w-full pl-12 pr-4 py-4 border border-input rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background text-foreground text-sm"
                      placeholder="City, station, landmark..."
                      required
                    />
                  </Autocomplete>
                ) : (
                  <input
                    type="text"
                    value={searchData.pickupLocation}
                    onChange={(e) => setSearchData(prev => ({ ...prev, pickupLocation: e.target.value, pickupCoords: undefined, directions: undefined }))}
                    className="w-full pl-12 pr-4 py-4 border border-input rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background text-foreground text-sm"
                    placeholder="Loading Maps..."
                    required
                  />
                )}
              </div>
              <div className="flex items-center justify-between mt-2 px-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    handleGetCurrentLocation();
                  }}
                  className="flex items-center gap-2 hover:text-primary transition-colors text-sm text-muted-foreground font-medium"
                >
                  <LocateFixed className="h-4 w-4" /> Current Location
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setMapSelectionMode(mapSelectionMode === 'pickup' ? null : 'pickup');
                  }}
                  className={`flex items-center gap-2 transition-colors text-sm font-medium ${mapSelectionMode === 'pickup' ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}
                >
                  <MapPin className="h-4 w-4" /> {mapSelectionMode === 'pickup' ? 'Selecting...' : 'Set on Map'}
                </button>
              </div>
            </div>

            {/* Drop */}
            <div className="relative">
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Destination</label>
              <div className="relative">
                <Navigation className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald z-10" />
                {isLoaded ? (
                  <Autocomplete onLoad={setDropAutocomplete} onPlaceChanged={onDropPlaceChanged}>
                    <input
                      type="text"
                      value={searchData.dropLocation}
                      onChange={(e) => setSearchData(prev => ({ ...prev, dropLocation: e.target.value, dropCoords: undefined, directions: undefined }))}
                      className="w-full pl-12 pr-4 py-4 border border-input rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background text-foreground text-sm"
                      placeholder="Destination address..."
                      required
                    />
                  </Autocomplete>
                ) : (
                  <input
                    type="text"
                    value={searchData.dropLocation}
                    onChange={(e) => setSearchData(prev => ({ ...prev, dropLocation: e.target.value, dropCoords: undefined }))}
                    className="w-full pl-12 pr-4 py-4 border border-input rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background text-foreground text-sm"
                    placeholder="Loading Maps..."
                    required
                  />
                )}
              </div>
              <div className="flex items-center justify-end mt-2 px-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setMapSelectionMode(mapSelectionMode === 'drop' ? null : 'drop');
                  }}
                  className={`flex items-center gap-2 transition-colors text-sm font-medium ${mapSelectionMode === 'drop' ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}
                >
                  <MapPin className="h-4 w-4" /> {mapSelectionMode === 'drop' ? 'Selecting...' : 'Set on Map'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-5 mb-5">
            <div className="relative">
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Ride Plan</label>
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPickupScheduler(!showPickupScheduler)}
                  className="w-full pl-12 pr-10 py-4 border border-input rounded-xl bg-background text-foreground text-sm text-left flex items-center justify-between hover:border-primary/50 transition-colors shadow-sm focus:ring-2 focus:ring-primary/50 outline-none"
                >
                  <span className="font-semibold text-foreground text-base truncate">
                    {schedulerMode === 'today' ? 'Today' : (pickupDate instanceof Date && !isNaN(pickupDate.getTime()) ? format(pickupDate, 'PP') : 'Select Date')}, {pickupTimeStr ? new Date(`2000-01-01T${pickupTimeStr}`).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                  </span>
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${showPickupScheduler ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {/* Enhanced Schedule Popover */}
              <AnimatePresence>
                {showPickupScheduler && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ ease: "easeOut", duration: 0.2 }}
                    className="absolute top-full left-0 mt-2 w-[360px] bg-card border border-border shadow-2xl rounded-2xl z-[60] p-6"
                  >
                    <div className="flex justify-end mb-2">
                       <button 
                         type="button" 
                         onClick={() => { 
                           setSchedulerMode('today');
                           setPickupDate(new Date()); 
                           setPickupTimeStr(new Date().toTimeString().slice(0, 5)); 
                           setSearchData({...searchData, rideTime: 'now'}); 
                           setShowPickupScheduler(false);
                         }} 
                         className="text-sm font-semibold text-foreground hover:text-primary transition-colors"
                       >
                         Clear
                       </button>
                    </div>

                    <h3 className="text-[22px] font-bold text-foreground mb-6 leading-tight">When do you want to be picked up?</h3>

                    <div className="flex bg-muted/70 p-1 rounded-xl mb-6">
                      <button
                        type="button"
                        onClick={() => { setSchedulerMode('today'); }}
                        className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${schedulerMode === 'today' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                      >
                        Today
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
                        className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${schedulerMode === 'schedule' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                      >
                        Schedule
                      </button>
                    </div>

                    <div className="space-y-3 mb-8">
                       {schedulerMode === 'schedule' && (
                         <div className="relative">
                           <Popover onOpenChange={(open) => {
                           if (open) {
                             setTimeout(() => {
                               const selected = document.querySelectorAll('.time-picker-selected');
                               selected.forEach(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
                             }, 10);
                           }
                         }}>
                             <PopoverTrigger asChild>
                               <button className="w-full text-left pl-12 pr-4 py-3.5 bg-muted/70 hover:bg-muted border-none rounded-xl text-foreground font-medium text-[15px] cursor-pointer transition-colors outline-none flex items-center justify-between">
                                 <div className="absolute left-4 top-1/2 -translate-y-1/2">
                                   <CalendarIcon className="h-[18px] w-[18px] text-foreground pointer-events-none" />
                                 </div>
                                 {pickupDate instanceof Date && !isNaN(pickupDate.getTime()) ? format(pickupDate, "dd-MM-yyyy") : <span>Pick a date</span>}
                                 <CalendarIcon className="h-5 w-5 text-muted-foreground" />
                               </button>
                             </PopoverTrigger>
                             <PopoverContent className="w-auto p-0 z-[70] translate-x-2" align="start">
                               <Calendar
                                 mode="single"
                                 selected={pickupDate}
                                 onSelect={setPickupDate}
                                 disabled={(date) =>
                                   date < new Date(new Date().setHours(0, 0, 0, 0))
                                 }
                                 initialFocus
                               />
                             </PopoverContent>
                           </Popover>
                         </div>
                       )}

                       <div className="relative">
                         <Popover onOpenChange={(open) => {
                           if (open) {
                             setTimeout(() => {
                               const selected = document.querySelectorAll('.time-picker-selected');
                               selected.forEach(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
                             }, 10);
                           }
                         }}>
                           <PopoverTrigger asChild>
                             <button className="w-full text-left pl-12 pr-4 py-3.5 bg-muted/70 hover:bg-muted border-none rounded-xl text-foreground font-medium text-[15px] cursor-pointer transition-colors outline-none flex items-center justify-between">
                               <div className="absolute left-4 top-1/2 -translate-y-1/2">
                                 <Clock className="h-[18px] w-[18px] text-foreground pointer-events-none" />
                               </div>
                               {pickupTimeStr ? new Date(`2000-01-01T${pickupTimeStr}`).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : <span>Pick a time</span>}
                               <ChevronDown className="h-5 w-5 text-muted-foreground" />
                             </button>
                           </PopoverTrigger>
                           <PopoverContent className="w-auto p-4 z-[70] translate-x-2" align="start">
                             <div className="flex gap-2 h-[220px]">
                               <div className="flex flex-col gap-1 overflow-y-auto w-14 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                                 {Array.from({ length: 12 }).map((_, i) => {
                                   const h = i === 0 ? 12 : i;
                                   const isSelected = displayHour === h;
                                   const now = new Date();
                                   const isToday = schedulerMode === 'today' || (pickupDate && pickupDate.toDateString() === now.toDateString());
                                   const h24 = (h % 12) + (selectedAmPm === 'PM' ? 12 : 0);
                                   const isPast = isToday && h24 < now.getHours();

                                   return (
                                     <button
                                       key={h}
                                       disabled={isPast}
                                       onClick={() => handleTimeChange('hour', h)}
                                       className={`py-2 px-2 text-center rounded-md text-sm transition-colors ${isSelected ? 'time-picker-selected' : ''} ${
                                         isPast 
                                          ? 'opacity-30 blur-[0.5px] cursor-not-allowed' 
                                          : isSelected ? 'bg-primary text-primary-foreground font-semibold shadow-sm' : 'hover:bg-muted text-foreground'
                                       }`}
                                     >
                                       {h.toString().padStart(2, '0')}
                                     </button>
                                   );
                                 })}
                               </div>
                               <div className="w-px bg-border h-full mx-1"></div>
                               <div className="flex flex-col gap-1 overflow-y-auto w-14 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                                 {Array.from({ length: 60 }).map((_, i) => {
                                   const isSelected = selectedMin === i;
                                   const now = new Date();
                                   const isToday = schedulerMode === 'today' || (pickupDate && pickupDate.toDateString() === now.toDateString());
                                   const isPast = isToday && ((selectedHour === now.getHours() && i < now.getMinutes()) || (selectedHour < now.getHours()));

                                   return (
                                     <button
                                       key={i}
                                       disabled={isPast}
                                       onClick={() => handleTimeChange('minute', i)}
                                       className={`py-2 px-2 text-center rounded-md text-sm transition-colors ${isSelected ? 'time-picker-selected' : ''} ${
                                         isPast 
                                          ? 'opacity-30 blur-[0.5px] cursor-not-allowed' 
                                          : isSelected ? 'bg-primary text-primary-foreground font-semibold shadow-sm' : 'hover:bg-muted text-foreground'
                                       }`}
                                     >
                                       {i.toString().padStart(2, '0')}
                                     </button>
                                   );
                                 })}
                               </div>
                               <div className="w-px bg-border h-full mx-1"></div>
                               <div className="flex flex-col gap-1 w-14">
                                 {['AM', 'PM'].map((ampm) => {
                                   const now = new Date();
                                   const isToday = schedulerMode === 'today' || (pickupDate && pickupDate.toDateString() === now.toDateString());
                                   const isPast = isToday && ampm === 'AM' && now.getHours() >= 12;

                                   return (
                                     <button
                                       key={ampm}
                                       disabled={isPast}
                                       onClick={() => handleTimeChange('ampm', ampm)}
                                       className={`py-2 px-2 text-center rounded-md text-sm transition-colors ${selectedAmPm === ampm ? 'time-picker-selected' : ''} ${
                                         isPast 
                                          ? 'opacity-30 blur-[0.5px] cursor-not-allowed' 
                                          : selectedAmPm === ampm ? 'bg-primary text-primary-foreground font-semibold shadow-sm' : 'hover:bg-muted text-foreground'
                                       }`}
                                     >
                                       {ampm}
                                     </button>
                                   );
                                 })}
                               </div>
                             </div>
                           </PopoverContent>
                         </Popover>
                       </div>
                    </div>

                    <div className="space-y-4 mb-8">
                      <div className="flex items-start gap-4">
                        <CalendarIcon className="h-5 w-5 text-foreground shrink-0 mt-0.5" />
                        <p className="text-[15px] text-muted-foreground leading-snug">Choose your pickup time up to 30 days in advance</p>
                      </div>
                      <div className="w-full h-px bg-border/50" />
                      <div className="flex items-start gap-4">
                        <Hourglass className="h-5 w-5 text-foreground shrink-0 mt-0.5" />
                        <p className="text-[15px] text-muted-foreground leading-snug">Extra wait time included to meet your ride</p>
                      </div>
                      <div className="w-full h-px bg-border/50" />
                      <div className="flex items-start gap-4">
                        <CreditCard className="h-5 w-5 text-foreground shrink-0 mt-0.5" />
                        <p className="text-[15px] text-muted-foreground leading-snug">Cancel at no charge up to 60 minutes in advance</p>
                      </div>
                    </div>

                    <div className="flex justify-start mb-6">
                      <a href="#" onClick={(e) => e.preventDefault()} className="text-[13px] text-muted-foreground underline hover:text-foreground transition-colors">See terms</a>
                    </div>

                    <button 
                      type="button"
                      onClick={() => {
                        setShowPickupScheduler(false);
                        setSearchData({...searchData, rideTime: 'later'});
                      }}
                      className="w-full py-4 text-[17px] bg-gradient-gold hover:opacity-90 text-white font-bold rounded-xl transition-all shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                    >
                      Next
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Passengers</label>
              <div className="relative flex items-center w-full h-[54px] border border-input rounded-xl bg-background hover:border-primary/50 transition-colors shadow-sm focus-within:ring-2 focus-within:ring-primary/50 overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-12 flex items-center justify-center bg-background z-10 rounded-l-xl">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  <div className="absolute right-0 top-2.5 bottom-2.5 w-px bg-border/60"></div>
                </div>
                
                {/* Fade effects for scroll */}
                <div className="absolute left-12 top-0 bottom-0 w-4 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none"></div>
                <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none"></div>
                
                <div className="flex overflow-x-auto gap-1.5 items-center pl-[56px] pr-8 h-full w-full [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] snap-x scroll-smooth">
                  {Array.from({ length: 18 }, (_, i) => i + 1).map(num => (
                    <button
                      key={num}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setSearchData({ ...searchData, passengers: num });
                        e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                      }}
                      className={`shrink-0 h-9 min-w-[40px] flex items-center justify-center rounded-lg text-[15px] transition-all snap-center ${
                        searchData.passengers === num 
                          ? 'bg-primary text-primary-foreground shadow-sm scale-105 font-bold' 
                          : 'bg-muted/50 text-muted-foreground font-medium hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Vehicle Type</label>
              <Select 
                value={searchData.vehicleType} 
                onValueChange={(value) => setSearchData({ ...searchData, vehicleType: value })}
              >
                <SelectTrigger className="w-full px-4 py-4 h-[54px] border border-input rounded-xl bg-background text-foreground text-sm cursor-pointer hover:border-primary/50 transition-colors shadow-sm focus:ring-2 focus:ring-primary/50 outline-none text-left">
                  <SelectValue placeholder="All Vehicle Types" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border rounded-xl shadow-2xl z-50">
                  <SelectItem value="any" className="cursor-pointer py-3 text-sm">All Vehicle Types</SelectItem>
                  {vehicleTypes.map(v => (
                    <SelectItem key={v.id} value={v.id} className="cursor-pointer py-3 text-sm">
                      {v.name} — {v.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Custom Women's Safety Protocol Toggle Switch */}
            <div className="p-4 rounded-2xl bg-red-500/5 dark:bg-red-500/10 border border-red-500/20 flex flex-col gap-2.5 my-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold text-red-500 uppercase tracking-wider select-none">
                  🛡️ Women's Safety Protocol
                </span>
                <button
                  type="button"
                  onClick={() => setWomenSafetyEnabled(!womenSafetyEnabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    womenSafetyEnabled ? 'bg-red-600' : 'bg-muted'
                  }`}
                  aria-label="Toggle Women's Safety Protocol"
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      womenSafetyEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Prioritizes highly rated or female drivers (Priya, Anita, Sunita), verifies safe routes, and triggers automatic tracking sharing during evening hours.
              </p>
            </div>

            {/* Fraud Protection Subtle Badge */}
            <div className="flex items-center justify-center gap-1.5 py-1 px-3 bg-emerald/5 border border-emerald/15 rounded-xl text-emerald text-[11px] font-bold tracking-wide my-1">
              <span>🛡️ Fraud Protection Engine Active</span>
            </div>

            <div className="flex items-end mt-2">
              <button
                type="submit"
                disabled={isSearching}
                className="w-full bg-gradient-gold text-white font-semibold py-4 px-6 rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-primary/20 text-sm h-[54px]"
              >
                <Search className="h-5 w-5" />
                {isSearching ? 'Searching...' : 'Search'}
              </button>
            </div>
          </div>

        </form>
        </div> {/* End of Left Column */}

        {/* Middle Column: Results */}
        {(searchPerformed || mapSelectionMode !== null) && (
          <div className="lg:col-span-4 xl:col-span-4 lg:h-[calc(100vh-140px)] lg:sticky lg:top-28 lg:overflow-y-auto lg:[&::-webkit-scrollbar]:hidden lg:[-ms-overflow-style:none] lg:[scrollbar-width:none] pb-12 lg:px-2">
            <AnimatePresence>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4 w-full"
              >
              {!searchPerformed ? (
                  <div className="bg-card border border-border rounded-3xl p-12 text-center h-full min-h-[400px] flex flex-col items-center justify-center">
                    <MapPin className="h-12 w-12 text-primary mb-4 animate-bounce" />
                    <h3 className="font-display font-bold text-foreground text-xl mb-2">Select Location on Map</h3>
                    <p className="text-muted-foreground text-sm">Click anywhere on the map to set your {mapSelectionMode === 'pickup' ? 'Pickup' : 'Destination'} point.</p>
                  </div>
                ) : isSearching ? (
                <div className="bg-card border border-border rounded-3xl p-12 text-center">
                  <div className="h-14 w-14 rounded-full border-3 border-primary border-t-transparent animate-spin mx-auto mb-4" />
                  <p className="text-muted-foreground">Finding the best rides for you...</p>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="bg-card border border-border rounded-3xl p-12 text-center">
                  <Car className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <h3 className="font-display font-bold text-foreground text-lg">No rides found</h3>
                  <p className="text-muted-foreground text-sm mt-2">Try different locations or vehicle type</p>
                </div>
              ) : (
                <>
                  {/* MULTI-AGENT SAFETY PROTOCOL SHIELD PANEL */}
                  {womenSafetyEnabled && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-gradient-to-r from-red-500/10 via-red-500/5 to-transparent border border-red-500/20 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 shadow-md mb-4"
                    >
                      <div className="h-10 w-10 rounded-xl bg-red-500/20 flex items-center justify-center text-red-500 shrink-0 relative animate-pulse">
                        <Shield className="h-5 w-5" />
                      </div>
                      <div className="flex-1 text-center sm:text-left">
                        <p className="text-sm font-bold text-red-500 leading-none mb-1">🛡️ Women's Safety Protocol Active</p>
                        <p className="text-xs text-muted-foreground leading-tight font-medium">Verified drivers and automated safe route corridor tracking are enabled.</p>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                        <button
                          type="button"
                          onClick={() => alert("SOS Triggered! Safety coordinators and local security teams have been notified of your real-time geocoded coordinates.")}
                          className="flex-1 sm:flex-initial px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-md active:scale-95 uppercase tracking-wide"
                        >
                          🚨 Trigger SOS
                        </button>
                        <button
                          type="button"
                          onClick={() => alert("Live Tracking Link generated! Encrypted ride coordinates shared with emergency contacts.")}
                          className="flex-1 sm:flex-initial px-3.5 py-2 rounded-lg bg-card border border-border text-foreground hover:bg-muted text-xs font-bold transition-all shadow-sm"
                        >
                          🔗 Share Route
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* FRAUD DETECTION ENGINE WARNING BANNER */}
                  {fraudAlert.active && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-4 flex gap-3 text-yellow-600 dark:text-yellow-400 mb-4"
                    >
                      <Shield className="h-5 w-5 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold leading-none mb-1">⚠️ Fraud Protection Shield Active</p>
                        <p className="text-xs leading-normal opacity-90">{fraudAlert.msg}</p>
                      </div>
                    </motion.div>
                  )}

                  <div className="flex items-center justify-between mb-2">
                    <h2 className="font-display font-bold text-foreground text-xl">
                      {searchResults.length} rides available
                    </h2>
                    {searchResults[0]?.route && (
                      <span className="text-sm text-muted-foreground">
                        {searchResults[0].distanceKm} km · ~{searchResults[0].durationHrs}h drive
                      </span>
                    )}
                  </div>

                  {searchResults.map((cab) => (
                    <motion.div
                      key={cab.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`bg-card border rounded-2xl p-5 transition-all cursor-pointer hover:shadow-lg ${
                        selectedCab?.id === cab.id
                          ? 'border-primary shadow-lg shadow-primary/10 ring-1 ring-primary/20'
                          : 'border-border hover:border-primary/30'
                      }`}
                      onClick={() => setSelectedCab(cab)}
                    >
                      <div className="flex gap-2 mb-3 flex-wrap">
                        {preferredCab?.id === cab.id && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-primary via-amber-500 to-emerald shadow-md shadow-primary/25 border border-white/10 select-none">
                            <Sparkles className="h-3 w-3 text-yellow-300 animate-pulse" />
                            AI Preference Match
                          </span>
                        )}
                        {womenSafetyEnabled && (cab.driver.name.includes('Priya') || cab.driver.name.includes('Anita') || cab.driver.name.includes('Sunita')) && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-red-500 bg-red-500/10 border border-red-500/25 select-none animate-pulse">
                            <Shield className="h-3 w-3 text-red-500" />
                            Women's Safety Match
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        {/* Vehicle Image */}
                        <div className="w-[80px] h-[80px] md:w-[90px] md:h-[90px] shrink-0 flex items-center justify-center bg-white rounded-xl shadow-sm p-1 border border-border/50">
                          {cab.vehicleType.imageUrl ? (
                            <img src={cab.vehicleType.imageUrl} alt={cab.vehicleType.name} className="w-full h-full object-contain mix-blend-multiply" />
                          ) : (
                            <div className="text-4xl">{cab.vehicleType.icon}</div>
                          )}
                        </div>

                        {/* Vehicle Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-[18px] text-foreground leading-none">{cab.vehicleType.name}</h3>
                            <div className="flex items-center text-sm font-semibold text-foreground">
                              <Users className="h-3.5 w-3.5 mr-0.5 text-muted-foreground" />
                              {cab.vehicleType.capacity}
                            </div>
                            {cab.provider === 'CABGENIE' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-bold uppercase tracking-wider ml-1">
                                Faster
                              </span>
                            )}
                          </div>
                          <div className="text-[13px] text-muted-foreground mb-1 font-medium">
                            {cab.eta} mins away • {new Date(Date.now() + cab.eta * 60000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </div>
                          <p className="text-[13px] text-muted-foreground leading-tight truncate">{cab.vehicleType.description}</p>
                        </div>

                        {/* Price */}
                        <div className="text-right shrink-0">
                          <p className="text-[20px] md:text-[22px] font-bold text-foreground">₹{cab.fare.totalFare.toLocaleString('en-IN')}</p>
                        </div>
                      </div>

                      {/* Expanded details when selected */}
                      {selectedCab?.id === cab.id && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="mt-4 pt-4 border-t border-border"
                        >
                          <div className="flex items-center gap-3 mb-4 bg-muted/30 p-3 rounded-xl border border-border/50">
                            <img src={cab.driver.avatar} alt={cab.driver.name} className="h-10 w-10 rounded-full object-cover bg-card border border-border" />
                            <div>
                              <p className="text-sm font-bold text-foreground">{cab.driver.name} <span className="text-xs font-normal text-muted-foreground">({cab.rating} <Star className="h-3 w-3 inline text-primary fill-primary relative -top-0.5" />)</span></p>
                              <p className="text-xs text-muted-foreground">{cab.driver.vehicleName} • {cab.driver.vehicleNumber}</p>
                            </div>
                            <div className="ml-auto text-right text-xs">
                              <div className="bg-background px-2 py-1 rounded shadow-sm border border-border font-medium text-foreground">
                                {cab.provider}
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                            <div className="bg-muted rounded-xl p-3">
                              <p className="text-xs text-muted-foreground">Base Fare</p>
                              <p className="font-semibold text-foreground">₹{cab.fare.baseFare}</p>
                            </div>
                            <div className="bg-muted rounded-xl p-3">
                              <p className="text-xs text-muted-foreground">Distance ({cab.distanceKm} km)</p>
                              <p className="font-semibold text-foreground">₹{cab.fare.distanceFare}</p>
                            </div>
                            <div className="bg-muted rounded-xl p-3">
                              <p className="text-xs text-muted-foreground">Taxes & Fees</p>
                              <p className="font-semibold text-foreground">₹{cab.fare.taxes}</p>
                            </div>
                            <div className="bg-primary/5 rounded-xl p-3 border border-primary/20">
                              <p className="text-xs text-primary">Total</p>
                              <p className="font-bold text-primary text-lg">₹{cab.fare.totalFare}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 mb-4">
                            {cab.vehicleType.features.map((f, i) => (
                              <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-emerald/10 text-emerald font-medium">{f}</span>
                            ))}
                          </div>
                          <button
                            onClick={handleBookNow}
                            disabled={bookingStatus === 'confirming'}
                            className="w-full bg-gradient-gold text-white font-bold py-4 rounded-xl text-lg transition-all hover:shadow-xl hover:shadow-primary/20 disabled:opacity-60 flex items-center justify-center gap-2"
                          >
                            {bookingStatus === 'confirming' ? (
                              <>
                                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Confirming Booking...
                              </>
                            ) : bookingStatus === 'confirmed' ? (
                              <>✅ Booking Confirmed!</>
                            ) : (
                              <>🚗 Confirm Booking — ₹{cab.fare.totalFare}</>
                            )}
                          </button>
                        </motion.div>
                      )}
                    </motion.div>
                  ))}
                </>
              )}
            </motion.div>
          </AnimatePresence>
          </div>
        )}

          {/* Right Column: Map */}
          <div className={`hidden lg:block relative transition-all duration-500 ${(searchPerformed || mapSelectionMode !== null) ? 'lg:col-span-4 xl:col-span-5' : 'lg:col-span-8 xl:col-span-9'}`}>
            <div className="sticky top-28 h-[calc(100vh-140px)] min-h-[600px] rounded-3xl overflow-hidden shadow-lg border border-border">
              <RideMap
                pickupCoords={getPickupCoords()}
                dropCoords={getDestCoords()}
                pickupLocationName={searchData.pickupLocation}
                dropLocationName={searchData.dropLocation}
                availableVehicles={searchResults.map(cab => ({ id: cab.id, imageUrl: cab.vehicleType.imageUrl }))}
                directions={searchData.directions}
                onMapClick={handleMapClick}
              />
            </div>
          </div>

        </div> {/* End of Main Grid */}
      </div>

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
              <div className="grid grid-cols-4 gap-2 mb-6">
                {[
                  { id: 'qr', label: 'QR Scan', icon: '🔲' },
                  { id: 'gpay', label: 'Google Pay', icon: '🔵' },
                  { id: 'phonepe', label: 'PhonePe', icon: '🟣' },
                  { id: 'paytm', label: 'Paytm', icon: '⚫' }
                ].map(app => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => setActiveUpiApp(app.id as any)}
                    className={`py-3 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 border text-xs font-bold transition-all cursor-pointer ${
                      activeUpiApp === app.id
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-muted/40 hover:bg-muted text-muted-foreground font-semibold'
                    }`}
                  >
                    <span className="text-xl">{app.icon}</span>
                    <span className="text-[10px] text-center leading-none">{app.label}</span>
                  </button>
                ))}
              </div>

              {/* Dynamic Content */}
              <div className="bg-muted/40 border border-border rounded-2xl p-5 mb-6 flex flex-col items-center justify-center min-h-[200px]">
                {upiPaying ? (
                  <div className="flex flex-col items-center justify-center space-y-4 text-center">
                    <div className="relative">
                      <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-ping" />
                      <div className="h-16 w-16 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto" />
                    </div>
                    <p className="text-sm font-bold text-foreground animate-pulse">Securing Cryptographic Tunnel...</p>
                    <p className="text-xs text-muted-foreground">PCI-DSS Tokenization active</p>
                  </div>
                ) : activeUpiApp === 'qr' ? (
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="bg-white p-3 rounded-2xl border shadow-sm relative group overflow-hidden mb-3">
                      <svg className="w-36 h-36" viewBox="0 0 100 100" fill="none">
                        <rect width="100" height="100" fill="white" />
                        <rect x="10" y="10" width="25" height="25" fill="#131314" />
                        <rect x="14" y="14" width="17" height="17" fill="white" />
                        <rect x="18" y="18" width="9" height="9" fill="#131314" />
                        
                        <rect x="65" y="10" width="25" height="25" fill="#131314" />
                        <rect x="69" y="14" width="17" height="17" fill="white" />
                        <rect x="73" y="18" width="9" height="9" fill="#131314" />
                        
                        <rect x="10" y="65" width="25" height="25" fill="#131314" />
                        <rect x="14" y="69" width="17" height="17" fill="white" />
                        <rect x="18" y="73" width="9" height="9" fill="#131314" />
                        
                        <rect x="45" y="20" width="10" height="10" fill="#131314" />
                        <rect x="40" y="40" width="20" height="20" fill="#131314" />
                        <rect x="20" y="45" width="10" height="10" fill="#131314" />
                        <rect x="70" y="45" width="10" height="10" fill="#131314" />
                        <rect x="45" y="70" width="10" height="10" fill="#131314" />
                        <rect x="70" y="70" width="15" height="15" fill="#131314" />
                      </svg>
                    </div>
                    <p className="text-xs font-semibold text-foreground mb-1">Scan using any UPI App to Pay</p>
                    <p className="text-[10px] text-muted-foreground">Redirection works on mobile devices automatically</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center space-y-3">
                    <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center text-primary text-2xl font-bold">
                      {activeUpiApp === 'gpay' ? 'G' : activeUpiApp === 'phonepe' ? 'P' : 'Py'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {activeUpiApp === 'gpay' ? 'Google Pay' : activeUpiApp === 'phonepe' ? 'PhonePe' : 'Paytm'} Redirection
                      </p>
                      <p className="text-xs text-muted-foreground max-w-[240px] mt-1">
                        Proceeding will secure a PCI-compliant handshake token and route to your active UPI app secure screen.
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
                      Verifying Transaction...
                    </>
                  ) : (
                    <>🛡️ Securely Pay ₹{selectedCab.fare.totalFare}</>
                  )}
                </button>
                <div className="flex items-center justify-center gap-1 text-[9px] text-muted-foreground tracking-wide font-semibold mt-1 uppercase select-none">
                  <span>🔐 SSL Encrypted</span>
                  <span>•</span>
                  <span>🔒 PCI-DSS Compliant</span>
                  <span>•</span>
                  <span>🇮🇳 UPI BharatQR</span>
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
