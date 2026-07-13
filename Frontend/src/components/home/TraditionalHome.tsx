import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Shield, Clock, Users, Star, Car, ArrowRight, MapPin, Sparkles, Navigation, ChevronRight, LocateFixed, Loader2, History, Building, UserPlus, ChevronDown, Mic, Home, Briefcase, Utensils, MoreHorizontal, Coffee, ShoppingBag, Hotel, Landmark, ShoppingCart, X, Beer, Music, Film, Library, MonitorSmartphone, CarFront, Store } from 'lucide-react';
import { motion } from 'framer-motion';
import { popularRoutes, getCategoryLabel, destinations } from '../../data/routes';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAppMode } from '../../contexts/AppModeContext';
import ParticleSphere from './ParticleSphere';

const TraditionalHome: React.FC = () => {
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropLocation, setDropLocation] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [showPickupDropdown, setShowPickupDropdown] = useState(false);
  const [showDropDropdown, setShowDropDropdown] = useState(false);
  const [isSphereHovered, setIsSphereHovered] = useState(false);
  const { t } = useLanguage();
  const { toggleMode } = useAppMode();
  const [userCity, setUserCity] = useState('Mumbai');
  const navigate = useNavigate();
  const [showMoreCategories, setShowMoreCategories] = useState(false);

  // Typing effect state
  const typeWords = ['Destinations', 'Pilgrimages', 'Getaways', 'Journeys'];
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const word = typeWords[currentWordIndex];
    let timeout: NodeJS.Timeout;

    if (!isDeleting && currentText === word) {
      timeout = setTimeout(() => setIsDeleting(true), 2000);
    } else if (isDeleting && currentText === '') {
      setIsDeleting(false);
      setCurrentWordIndex((prev) => (prev + 1) % typeWords.length);
    } else {
      const nextText = isDeleting 
        ? word.substring(0, currentText.length - 1)
        : word.substring(0, currentText.length + 1);
        
      timeout = setTimeout(() => setCurrentText(nextText), isDeleting ? 50 : 120);
    }

    return () => clearTimeout(timeout);
  }, [currentText, isDeleting, currentWordIndex]);

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          console.log('Location permission granted', position.coords);
          try {
            const { latitude, longitude } = position.coords;
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
            if (response.ok) {
              const data = await response.json();
              const city = data.address?.city || data.address?.town || data.address?.village || data.address?.state;
              if (city) setUserCity(city);
            }
          } catch (error) {
            console.error('Error fetching city for suggestions:', error);
          }
        },
        (error) => {
          console.error('Location permission request failed/denied:', error.message);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
  }, []);

  const getSuggestionsForCity = (city: string) => {
    const normalizedCity = city.toLowerCase();
    if (normalizedCity.includes('mumbai')) {
      return [
        { id: 1, title: 'Mumbai Airport', subtitle: 'Chhatrapati Shivaji Maharaj International Airport, Mumbai', type: 'Recent', isRecent: true },
        { id: 2, title: 'CST Station', subtitle: 'Chhatrapati Shivaji Terminus, Mumbai', type: 'Popular', isRecent: false },
        { id: 3, title: 'Gateway of India', subtitle: 'Gateway of India, Apollo Bandar, Mumbai', type: 'Popular', isRecent: false },
      ];
    }
    return [
      { id: 1, title: `${city} Airport`, subtitle: `Main International Airport, ${city}`, type: 'Recent', isRecent: true },
      { id: 2, title: `${city} Railway Station`, subtitle: `Central Railway Station, ${city}`, type: 'Popular', isRecent: false },
      { id: 3, title: 'City Center', subtitle: `Downtown area, ${city}`, type: 'Popular', isRecent: false },
    ];
  };

  const suggestions = getSuggestionsForCity(userCity);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (pickupLocation && dropLocation) {
      navigate(`/booking?pickup=${encodeURIComponent(pickupLocation)}&drop=${encodeURIComponent(dropLocation)}`);
    }
  };

  const handleRouteClick = (from: string, to: string) => {
    navigate(`/booking?pickup=${encodeURIComponent(from)}&drop=${encodeURIComponent(to)}`);
  };

  const handleGetCurrentLocation = () => {
    if (!('geolocation' in navigator)) return;

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          if (!response.ok) throw new Error('Failed to fetch');
          const data = await response.json();

          const address = data.address || {};
          const landmark = address.amenity || address.road || address.neighbourhood || address.suburb;
          const city = address.city || address.town || address.village || address.county || address.state;

          let locationString = 'Current Location';
          if (landmark && city && landmark !== city) {
            locationString = `${landmark}, ${city}`;
          } else if (landmark) {
            locationString = landmark;
          } else if (city) {
            locationString = city;
          }

          setPickupLocation(locationString);
          if (city) setUserCity(city);
        } catch (error) {
          console.error('Error fetching location name:', error);
          setPickupLocation(`${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`);
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        console.error('Location permission request failed/denied:', error.message);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSphereHover = () => {
    setIsSphereHovered(true);
    
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      
      const scripts = [
        "Experience our new voice-based AI Agent. I can search, sort, and recommend the best travel options based on your expectations. I also handle automated bookings and seamless payments through our built-in wallet and U P I, fully secured by biometric authentication.",
        "Welcome to AI Mode. Simply use your voice to find, sort, and book rides that match your exact needs. Enjoy fast payment automation via our built-in wallet and U P I, featuring secure biometric login.",
        "Let your voice do the work! Our AI Agentic feature provides smart recommendations and instant bookings. Checkout is a breeze with automated U P I and wallet payments, protected by a secure biometric scanner.",
        "Say hello to your new AI Travel Assistant. Speak naturally to search and sort rides. Complete your bookings seamlessly using our automated U P I payment system, secured by advanced biometrics."
      ];
      
      const randomScript = scripts[Math.floor(Math.random() * scripts.length)];
      const utterance = new SpeechSynthesisUtterance(randomScript);
      
      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(v => v.name.includes('Female') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Zira')) || voices[0];
      if (femaleVoice) utterance.voice = femaleVoice;
      
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSphereLeave = () => {
    setIsSphereHovered(false);
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  const features = [
    { icon: Shield, title: 'Verified Drivers', desc: 'Background-checked drivers with real-time tracking for your safety', color: 'text-yellow-500 dark:text-emerald' },
    { icon: Navigation, title: 'Real-Time Tracking', desc: 'Track your ride live on map with driver details and ETA updates', color: 'text-primary' },
    { icon: Users, title: 'Multiple Providers', desc: 'Compare fares across Uber, Ola, Meru and more in one search', color: 'text-secondary' },
    { icon: Sparkles, title: 'AI-Powered', desc: 'Smart recommendations based on route, weather, and your preferences', color: 'text-primary' },
  ];

  const stats = [
    { value: '1L+', label: 'Happy Travelers' },
    { value: '5L+', label: 'Rides Completed' },
    { value: '4.8★', label: 'Average Rating' },
    { value: '500+', label: 'Cities & Towns' },
  ];

  const featuredRoutes = popularRoutes.slice(0, 6);
  const pilgrimageDestinations = destinations.filter(d => ['jyotirlinga', 'char_dham', 'shakti_peeth'].includes(d.category)).slice(0, 8);

  return (
    <div className="min-h-screen overflow-hidden font-body bg-background">
      {/* Hero Section */}
      <div className="relative bg-muted dark:bg-gradient-luxury text-foreground dark:text-white overflow-hidden min-h-[90vh] flex items-center">
        {/* Ambient glow */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full bg-primary/5 blur-[100px]" />

        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.08] dark:opacity-[0.03]" style={{
          backgroundImage: `linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }} />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 w-full">
          <div className="text-center max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-8">
                <Sparkles className="h-4 w-4" />
                India's Premium Cab Booking Platform
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className="text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-5 leading-[1.1] tracking-tight text-foreground dark:text-white"
            >
              Travel to Sacred
              <br />
              <span className="text-gradient-gold relative">
                {currentText}
                <span className="absolute -right-2 top-[10%] bottom-[10%] w-[4px] bg-primary animate-[pulse_1s_ease-in-out_infinite]" />
              </span>
              <br />
              in Luxury
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-base md:text-lg text-muted-foreground dark:text-white/60 mb-10 max-w-xl mx-auto leading-relaxed"
            >
              From Jyotirlingas to Char Dham, Shakti Peeths to heritage monuments — book verified cabs with transparent pricing across India
            </motion.p>

            <motion.form
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              onSubmit={handleSearch}
              className="bg-card dark:glass-card rounded-2xl p-5 max-w-xl mx-auto border border-border dark:border-white/10 shadow-xl dark:shadow-2xl"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary z-10" />
                    <input
                      type="text"
                      placeholder={t('where_from')}
                      value={pickupLocation}
                      onChange={(e) => setPickupLocation(e.target.value)}
                      onFocus={() => setShowPickupDropdown(true)}
                      onBlur={() => setTimeout(() => setShowPickupDropdown(false), 200)}
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-background border border-border shadow-sm text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-body relative z-10 hover:border-primary/50 focus:shadow-md"
                      required
                    />

                  {/* Dropdown Menu */}
                  {showPickupDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute top-full left-0 right-0 mt-2 bg-card rounded-xl shadow-2xl border border-border overflow-hidden z-50 text-left max-h-[400px] overflow-y-auto"
                    >
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleGetCurrentLocation();
                          setShowPickupDropdown(false);
                        }}
                        className="w-full flex items-start gap-4 p-4 hover:bg-muted transition-colors text-left border-b border-border group"
                      >
                        <div className="bg-primary/10 text-primary p-2.5 rounded-full shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                          <LocateFixed className="h-5 w-5" />
                        </div>
                        <div className="flex flex-col justify-center min-h-[40px]">
                          <div className="font-semibold text-foreground text-[16px]">Your location</div>
                          <div className="text-muted-foreground text-[14px]">Use your current location as pickup address</div>
                        </div>
                      </button>


                      <div className="p-4 bg-muted/30 border-t border-border">
                        <h4 className="text-[13px] font-semibold text-muted-foreground mb-3 px-2">Suggested Locations</h4>
                        <div className="space-y-1">
                          {suggestions.map((item) => (
                            <button
                              key={`pickup-${item.id}`}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setPickupLocation(item.title);
                                setShowPickupDropdown(false);
                              }}
                              className="w-full flex items-start gap-4 p-3 hover:bg-muted transition-colors rounded-xl text-left group cursor-pointer"
                            >
                              <div className="mt-0.5">
                                {item.isRecent ? (
                                  <History className="h-5 w-5 text-yellow-500 dark:text-emerald" />
                                ) : (
                                  <MapPin className="h-5 w-5 text-primary" />
                                )}
                              </div>
                              <div className="flex flex-col flex-1 overflow-hidden">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="font-semibold text-foreground text-[15px] group-hover:text-primary transition-colors">{item.title}</span>
                                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-border text-muted-foreground">{item.type}</span>
                                </div>
                                <span className="text-muted-foreground text-[13px] truncate block">{item.subtitle}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
                <div className="relative">
                  <Navigation className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-yellow-500 dark:text-emerald z-10" />
                  <input
                    type="text"
                    placeholder="Where to? (e.g. Shirdi)"
                    value={dropLocation}
                    onChange={(e) => setDropLocation(e.target.value)}
                    onFocus={() => setShowDropDropdown(true)}
                    onBlur={() => setTimeout(() => setShowDropDropdown(false), 200)}
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-background border border-border shadow-sm text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-body relative z-10 hover:border-primary/50 focus:shadow-md"
                    required
                  />

                  {/* Dropdown Menu for Drop Location */}
                  {showDropDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute top-full left-0 right-0 mt-2 bg-card rounded-xl shadow-2xl border border-border overflow-hidden z-50 text-left max-h-[400px] overflow-y-auto"
                    >
                      <div className="p-4">
                        <h4 className="text-[13px] font-semibold text-muted-foreground mb-3 px-2">Suggested Locations</h4>
                        <div className="space-y-1">
                          {suggestions.map((item) => (
                            <button
                              key={`drop-${item.id}`}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setDropLocation(item.title);
                                setShowDropDropdown(false);
                              }}
                              className="w-full flex items-start gap-4 p-3 hover:bg-muted transition-colors rounded-xl text-left group cursor-pointer"
                            >
                              <div className="mt-0.5">
                                {item.isRecent ? (
                                  <History className="h-5 w-5 text-yellow-500 dark:text-emerald" />
                                ) : (
                                  <MapPin className="h-5 w-5 text-primary" />
                                )}
                              </div>
                              <div className="flex flex-col flex-1 overflow-hidden">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="font-semibold text-foreground text-[15px] group-hover:text-primary transition-colors">{item.title}</span>
                                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-border text-muted-foreground">{item.type}</span>
                                </div>
                                <span className="text-muted-foreground text-[13px] truncate block">{item.subtitle}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
              
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit"
                className="w-full bg-gradient-gold text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2 text-base shadow-lg hover:shadow-xl hover:shadow-primary/20 font-body mb-5"
              >
                <Search className="h-5 w-5" />
                Search Available Cabs
              </motion.button>

              {/* Quick Categories */}
              <div className="flex items-center justify-center gap-3 flex-wrap pt-2 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setDropLocation('Home')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-muted/50 hover:bg-primary/10 text-foreground hover:text-primary transition-colors text-sm font-medium border border-border group"
                >
                  <Home className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" /> Home
                </button>
                <button
                  type="button"
                  onClick={() => setDropLocation('Work')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-muted/50 hover:bg-primary/10 text-foreground hover:text-primary transition-colors text-sm font-medium border border-border group"
                >
                  <Briefcase className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" /> Work
                </button>
                <button
                  type="button"
                  onClick={() => setDropLocation('Restaurants')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-muted/50 hover:bg-primary/10 text-foreground hover:text-primary transition-colors text-sm font-medium border border-border group"
                >
                  <Utensils className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" /> Restaurants
                </button>
                <button
                  type="button"
                  onClick={() => setShowMoreCategories(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-muted/50 hover:bg-primary/10 text-foreground hover:text-primary transition-colors text-sm font-medium border border-border group"
                >
                  <MoreHorizontal className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" /> More
                </button>
              </div>
            </motion.form>

            {/* Quick stats */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.5 }}
              className="flex flex-wrap justify-center gap-8 mt-12"
            >
              {stats.map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="text-2xl md:text-3xl font-display font-bold text-foreground dark:text-white">{stat.value}</div>
                  <div className="text-xs text-muted-foreground dark:text-white/40 mt-1 font-body">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* AI Mode Banner Section */}
      <div className="py-20 bg-muted dark:bg-[#050505] relative overflow-hidden border-y border-border dark:border-white/5">
        {/* Ambient glows for the full section */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute -top-[200px] -left-[100px] w-[600px] h-[600px] bg-primary/20 rounded-full blur-[120px]" />
          <div className="absolute -bottom-[200px] -right-[100px] w-[600px] h-[600px] bg-yellow-400/20 dark:bg-emerald/20 rounded-full blur-[120px]" />
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-12">
          <div className="flex-1 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-background dark:bg-white/5 border border-border dark:border-white/10 text-primary text-xs font-semibold uppercase tracking-wider mb-6 font-body backdrop-blur-sm shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Experience the Future
            </div>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-bold text-foreground dark:text-white mb-6 leading-tight">
              Meet your new <br className="hidden md:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-yellow-400 dark:via-emerald to-primary animate-gradient-x">AI Travel Assistant</span>
            </h2>
            <p className="text-muted-foreground dark:text-white/70 text-lg font-body max-w-xl mb-8 leading-relaxed">
              Skip the typing. Just speak naturally to book your cab, plan outstation trips, or find the perfect vehicle. The smart AI understands your preferences instantly.
            </p>
            
            <div className="flex flex-wrap gap-6 text-sm text-muted-foreground dark:text-white/60 font-body mb-10">
              <div className="flex items-center gap-2 font-medium text-foreground dark:text-white/80"><Mic className="h-5 w-5 text-primary" /> Voice Booking</div>
              <div className="flex items-center gap-2 font-medium text-foreground dark:text-white/80"><Car className="h-5 w-5 text-yellow-500 dark:text-emerald" /> Smart Matching</div>
              <div className="flex items-center gap-2 font-medium text-foreground dark:text-white/80"><Sparkles className="h-5 w-5 text-primary" /> Instant Results</div>
            </div>
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => toggleMode()}
              className="bg-card dark:bg-white text-foreground dark:text-[#131314] font-bold py-4 px-8 rounded-xl flex items-center justify-center gap-3 hover:bg-muted dark:hover:bg-gray-100 transition-colors shadow-lg dark:shadow-[0_0_30px_rgba(255,255,255,0.15)] text-[17px] w-full sm:w-auto border border-border dark:border-none"
            >
              <Mic className="h-5 w-5 text-primary" />
              Try AI Mode Now
            </motion.button>
          </div>
          
          <div className="flex-shrink-0 relative hidden lg:block">
            {/* Visual AI Representation - Blended Particle Sphere & Mic */}
            <div className="relative w-[320px] h-[320px] flex items-center justify-center">
              <button 
                onClick={() => {
                  toggleMode();
                  if (window.speechSynthesis) window.speechSynthesis.cancel();
                }}
                onMouseEnter={handleSphereHover}
                onMouseLeave={handleSphereLeave}
                className="relative w-full h-full hover:scale-105 transition-transform duration-500 cursor-pointer group flex items-center justify-center"
              >
                {/* The Rotating Particle Sphere */}
                <div className="absolute inset-0 pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity duration-300">
                  <ParticleSphere isSpeaking={false} isHovered={isSphereHovered} />
                </div>
                
                {/* Center Mic Icon */}
                <div className="relative w-28 h-28 rounded-full flex items-center justify-center z-10 transition-all duration-500 group-hover:opacity-0 group-hover:scale-75 group-hover:blur-sm">
                   <Mic className="h-12 w-12 text-foreground dark:text-white relative z-10 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Routes */}
      <div className="py-24 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-primary text-sm font-semibold uppercase tracking-[0.15em] font-body">Popular Routes</span>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground mt-3">
              Most Booked Journeys
            </h2>
            <p className="text-muted-foreground mt-3 max-w-xl mx-auto font-body">
              Pre-calculated fares, verified routes, and instant booking
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredRoutes.map((route, index) => (
              <motion.button
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -4 }}
                onClick={() => handleRouteClick(route.from, route.to)}
                className="bg-card border border-border rounded-2xl p-6 text-left hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all group"
              >
                <div className="flex items-start justify-between mb-4">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-accent text-accent-foreground font-medium font-body">
                    {getCategoryLabel(route.category)}
                  </span>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex flex-col items-center gap-1">
                    <div className="h-2.5 w-2.5 rounded-full bg-primary" />
                    <div className="w-px h-6 bg-border" />
                    <div className="h-2.5 w-2.5 rounded-full bg-yellow-500 dark:bg-emerald" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground font-body">{route.from}</p>
                    <p className="text-sm text-muted-foreground font-body mt-2">{route.to}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                  <span className="text-xs text-muted-foreground font-body">{route.distanceKm} km · {route.durationHrs}h</span>
                  <span className="text-sm font-bold text-primary font-body">from ₹{Math.round(route.distanceKm * route.baseFare)}</span>
                </div>
              </motion.button>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link
              to="/booking"
              className="inline-flex items-center gap-2 text-primary hover:text-primary/80 font-semibold transition-colors font-body"
            >
              View all routes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Sacred Destinations */}
      <div className="py-24 bg-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-primary text-sm font-semibold uppercase tracking-[0.15em] font-body">Sacred India</span>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground mt-3">
              Pilgrimage Destinations
            </h2>
            <p className="text-muted-foreground mt-3 max-w-xl mx-auto font-body">
              12 Jyotirlingas · 4 Dham · 51 Shakti Peeths — all accessible with CABGENIE
            </p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {pilgrimageDestinations.map((dest, index) => (
              <motion.div
                key={dest.id}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -4 }}
                onClick={() => navigate(`/booking?drop=${encodeURIComponent(dest.name + ', ' + dest.city)}`)}
                className="bg-card border border-border rounded-2xl p-5 cursor-pointer hover:border-primary/30 hover:shadow-lg transition-all group"
              >
                <div className="text-2xl mb-3">
                  {getCategoryLabel(dest.category).split(' ')[0]}
                </div>
                <h3 className="text-sm font-semibold text-foreground font-body leading-tight">{dest.name}</h3>
                <p className="text-xs text-muted-foreground mt-1 font-body">{dest.city}, {dest.state}</p>
                <p className="text-[11px] text-muted-foreground/70 mt-2 font-body line-clamp-2">{dest.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="py-24 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-primary text-sm font-semibold uppercase tracking-[0.15em] font-body">Why CABGENIE</span>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground mt-3">
              A Premium Experience
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -6 }}
                className="bg-card border border-border rounded-2xl p-7 hover:shadow-xl hover:shadow-primary/5 transition-all"
              >
                <div className="h-12 w-12 rounded-xl bg-accent flex items-center justify-center mb-5">
                  <feature.icon className={`h-6 w-6 ${feature.color}`} />
                </div>
                <h3 className="text-lg font-display font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground font-body leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="py-24 bg-muted dark:bg-gradient-luxury relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5" />
        <div className="absolute top-0 left-1/3 w-96 h-96 bg-primary/10 rounded-full blur-[120px]" />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative max-w-3xl mx-auto px-4 text-center"
        >
          <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground dark:text-white mb-6">
            Ready to begin your <span className="text-gradient-gold">journey</span>?
          </h2>
          <p className="text-lg text-muted-foreground dark:text-white/50 mb-10 font-body">
            Join over 1 lakh travelers who trust CABGENIE for safe, premium rides across India
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/booking"
                className="inline-flex items-center gap-2 bg-gradient-gold text-white font-semibold py-4 px-10 rounded-xl text-lg shadow-xl hover:shadow-2xl hover:shadow-primary/30 transition-all font-body"
              >
                <Car className="h-5 w-5" />
                Book a Ride
                <ArrowRight className="h-5 w-5" />
              </Link>
            </motion.div>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 text-foreground dark:text-white/70 hover:text-primary dark:hover:text-white font-medium py-4 px-8 rounded-xl border border-border dark:border-white/10 bg-card dark:bg-transparent hover:border-primary/30 transition-all font-body"
            >
              Create Free Account
            </Link>
          </div>
        </motion.div>
      </div>

      {/* More Categories Modal */}
      {showMoreCategories && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-card w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
          >
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
              <h2 className="text-xl font-display font-bold text-foreground pl-2">More categories</h2>
              <button onClick={() => setShowMoreCategories(false)} className="p-2 rounded-full hover:bg-muted text-muted-foreground transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="overflow-y-auto p-6 space-y-8 bg-background">
              {/* Food & drink */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-4 uppercase tracking-wider">Food & drink</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <button type="button" onClick={() => { setDropLocation('Restaurants'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><Utensils className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Restaurants</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Bars'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><Beer className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Bars</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Coffee'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><Coffee className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Coffee</span>
                  </button>
                </div>
              </div>

              {/* Things to do */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-4 uppercase tracking-wider">Things to do</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <button type="button" onClick={() => { setDropLocation('Attractions'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><Landmark className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Attractions</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Hotels'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><Hotel className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Hotels</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Live music'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><Music className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Live music</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Films'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><Film className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Films</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Libraries'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><Library className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Libraries</span>
                  </button>
                </div>
              </div>

              {/* Shopping */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-4 uppercase tracking-wider">Shopping</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <button type="button" onClick={() => { setDropLocation('Groceries'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><ShoppingCart className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Groceries</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Shopping centres'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><ShoppingBag className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Shopping centres</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Electronics'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><MonitorSmartphone className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Electronics</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Car dealers'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><CarFront className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Car dealers</span>
                  </button>
                  <button type="button" onClick={() => { setDropLocation('Convenience shops'); setShowMoreCategories(false); }} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left group">
                    <div className="bg-primary/10 text-primary p-2 rounded-full group-hover:scale-110 transition-transform"><Store className="h-4 w-4" /></div>
                    <span className="text-sm font-medium text-foreground">Convenience shops</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default TraditionalHome;
