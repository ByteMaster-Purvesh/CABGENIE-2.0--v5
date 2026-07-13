import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useAppMode } from '../../contexts/AppModeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Menu, X, User, LogOut, MapPin, Car, ChevronDown, Sparkles, Shield, Copy, Check, Mail, MessageSquare, Send } from 'lucide-react';

const isSafetyHours = () => {
  const hour = new Date().getHours();
  return hour >= 20 || hour < 6;
};

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { mode, toggleMode } = useAppMode();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isSafetyMenuOpen, setIsSafetyMenuOpen] = useState(false);
  const [isSafetyActive, setIsSafetyActive] = useState(isSafetyHours());
  const [isLocationShareOpen, setIsLocationShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userCoords, setUserCoords] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    if (isLocationShareOpen && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        (err) => console.error("Error getting location", err),
        { enableHighAccuracy: true }
      );
    }
  }, [isLocationShareOpen]);

  const shareLink = userCoords 
    ? `https://cabgenie.com/track/live?lat=${userCoords.lat}&lng=${userCoords.lng}&userId=${user?.id || 'guest'}`
    : `https://cabgenie.com/track/live?userId=${user?.id || 'guest'}`;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsProfileMenuOpen(false);
  };

  const isActive = (path: string) => location.pathname === path;

  const handleToggleMode = () => {
    toggleMode();
  };

  const showModeSwitch = !['/help', '/drive', '/business', '/about', '/login', '/register'].includes(location.pathname);
  const isHomePage = location.pathname === '/';
  const isAiModeActive = mode === 'ai' && showModeSwitch;
  const isTransparent = !scrolled && isHomePage;

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
      !isTransparent
        ? 'bg-background/95 dark:bg-[#1A1A1A]/95 backdrop-blur-xl shadow-lg border-b border-border dark:border-white/10'
        : 'bg-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <div className="flex items-center gap-6 lg:gap-10">
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="relative">
                <div className="h-10 w-10 bg-gradient-gold rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow">
                  <Car className="h-5 w-5 text-white" />
                </div>
              </div>
              <div>
                <span className="text-xl font-display font-bold tracking-wide text-foreground">CABGENIE</span>
                <span className="block text-[10px] font-body tracking-[0.2em] uppercase -mt-1 text-muted-foreground">Premium Rides</span>
              </div>
            </Link>

            {/* Desktop Navigation - Left */}
            <div className="hidden md:flex items-center space-x-1">
              {[
                { path: '/', label: t('nav_ride') },
                { path: '/drive', label: t('nav_drive') },
                { path: '/business', label: t('nav_business') },
                { path: '/about', label: t('nav_about') },
              ].map(link => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative px-4 py-2 rounded-lg text-sm font-body font-semibold transition-all duration-300 ${
                    isActive(link.path)
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive(link.path) && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-primary rounded-full" />
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* Desktop Navigation - Right */}
          <div className="hidden md:flex items-center space-x-2">
            
            {showModeSwitch && (
              <button 
                onClick={handleToggleMode}
                className={`flex items-center space-x-1.5 text-sm font-semibold px-3 py-1.5 rounded-full border transition-all ${
                  mode === 'ai' 
                    ? 'border-primary/50 bg-primary/10 text-primary hover:bg-primary/20' 
                    : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {mode === 'ai' ? <Sparkles className="h-4 w-4" /> : <Car className="h-4 w-4" />}
                <span>{mode === 'ai' ? 'AI Mode' : 'Standard'}</span>
              </button>
            )}

            {/* Safety Hub */}
            {isAiModeActive && location.pathname === '/' && (
              <div className="relative ml-1">
              <button
                onClick={() => setIsSafetyMenuOpen(!isSafetyMenuOpen)}
                className="flex items-center space-x-1.5 text-sm font-semibold px-3 py-1.5 rounded-full border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
              >
                <Shield className="h-4 w-4" />
                <span>Safety Hub</span>
                {isSafetyActive && <span className="h-1.5 w-1.5 bg-primary rounded-full ml-0.5 animate-pulse" />}
              </button>

              {isSafetyMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-card rounded-xl shadow-2xl border border-border py-2 overflow-hidden z-50">
                  <div className="px-5 py-3 border-b border-border">
                    <p className="text-sm font-semibold text-card-foreground">Safety Controls</p>
                  </div>
                  <div className="px-5 py-4 space-y-5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-foreground font-medium">Women's Safety</span>
                      <button 
                        onClick={() => setIsSafetyActive(!isSafetyActive)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${isSafetyActive ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                      >
                        <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${isSafetyActive ? 'translate-x-5' : 'translate-x-1'}`} />
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground mb-4 leading-relaxed">
                      Enable specialized monitoring and instantly share your live trip status with trusted contacts for enhanced security during your ride.
                    </p>
                    <div>
                      <button 
                        onClick={() => setIsLocationShareOpen(!isLocationShareOpen)}
                        className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-red-500/5 to-rose-500/5 hover:from-red-500/10 hover:to-rose-500/10 border border-red-500/20 rounded-lg text-sm font-semibold text-foreground transition-all duration-300"
                      >
                        <img src="https://upload.wikimedia.org/wikipedia/commons/a/aa/Google_Maps_icon_%282020%29.svg" alt="Google Maps" className="w-5 h-5 object-contain drop-shadow-sm" />
                        <span>Track Me <span className="text-muted-foreground font-normal">(Share Location)</span></span>
                      </button>

                      {isLocationShareOpen && (
                        <div className="mt-3 p-4 bg-muted/20 border border-border rounded-xl space-y-5 animate-in fade-in slide-in-from-top-2 duration-200">
                          <div className="space-y-2.5">
                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Share Link</span>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-background px-3 py-2 rounded-md text-xs text-muted-foreground truncate border border-border shadow-sm">
                                {shareLink}
                              </div>
                              <button 
                                onClick={handleCopyLink}
                                className="p-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-md transition-colors flex-shrink-0"
                                title="Copy Link"
                              >
                                {copied ? <Check className="h-4 w-4 text-emerald" /> : <Copy className="h-4 w-4" />}
                              </button>
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Share Via App</span>
                            <div className="grid grid-cols-4 gap-2">
                              <a href={`mailto:?subject=Track my CABGENIE ride&body=Track my ride here: ${shareLink}`} className="flex flex-col items-center gap-2 p-2 hover:bg-muted rounded-lg transition-colors group">
                                <div className="w-10 h-10 flex items-center justify-center group-hover:scale-110 transition-transform">
                                  <img src="https://upload.wikimedia.org/wikipedia/commons/7/7e/Gmail_icon_%282020%29.svg" alt="Gmail" className="w-8 h-8 object-contain" />
                                </div>
                                <span className="text-[10px] sm:text-xs font-medium text-foreground">Gmail</span>
                              </a>
                              <a href={`https://wa.me/?text=Track%20my%20CABGENIE%20ride:%20${encodeURIComponent(shareLink)}`} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 p-2 hover:bg-muted rounded-lg transition-colors group">
                                <div className="w-10 h-10 flex items-center justify-center group-hover:scale-110 transition-transform">
                                  <img src="https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg" alt="WhatsApp" className="w-8 h-8 object-contain" />
                                </div>
                                <span className="text-[10px] sm:text-xs font-medium text-foreground">WhatsApp</span>
                              </a>
                              <a href={`https://t.me/share/url?url=${encodeURIComponent(shareLink)}&text=Track%20my%20CABGENIE%20ride`} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 p-2 hover:bg-muted rounded-lg transition-colors group">
                                <div className="w-10 h-10 flex items-center justify-center group-hover:scale-110 transition-transform">
                                  <img src="https://upload.wikimedia.org/wikipedia/commons/8/82/Telegram_logo.svg" alt="Telegram" className="w-8 h-8 object-contain" />
                                </div>
                                <span className="text-[10px] sm:text-xs font-medium text-foreground">Telegram</span>
                              </a>
                              <a href={`sms:?&body=Track%20my%20CABGENIE%20ride:%20${encodeURIComponent(shareLink)}`} className="flex flex-col items-center gap-2 p-2 hover:bg-muted rounded-lg transition-colors group">
                                <div className="w-10 h-10 flex items-center justify-center group-hover:scale-110 transition-transform">
                                  <img src="https://raw.githubusercontent.com/walkxcode/dashboard-icons/main/svg/google-messages.svg" alt="Message" className="w-8 h-8 object-contain" />
                                </div>
                                <span className="text-[10px] sm:text-xs font-medium text-foreground">Message</span>
                              </a>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
              </div>
            )}

            <Link to="/help" className="text-sm font-semibold transition-colors px-3 py-2 text-muted-foreground hover:text-foreground">
              {t('nav_help')}
            </Link>

            {user ? (
              <div className="relative ml-2">
                <button
                  onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                  className="flex items-center space-x-2 bg-muted hover:bg-accent px-3 py-2 rounded-xl transition-colors"
                >
                  <div className="h-8 w-8 bg-gradient-gold rounded-full flex items-center justify-center text-white text-sm font-bold">
                    {(user.profile?.firstName?.[0] || 'U').toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-foreground">{user.profile?.firstName || 'User'}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>

                {isProfileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-card rounded-xl shadow-2xl border border-border py-2 overflow-hidden">
                    <div className="px-4 py-3 border-b border-border">
                      <p className="text-sm font-semibold text-card-foreground">{user.profile?.firstName} {user.profile?.lastName}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                    <Link to="/dashboard" className="flex items-center gap-3 px-4 py-2.5 text-sm text-card-foreground hover:bg-muted transition-colors" onClick={() => setIsProfileMenuOpen(false)}>
                      <MapPin className="h-4 w-4 text-primary" /> Dashboard
                    </Link>
                    <Link to="/profile" className="flex items-center gap-3 px-4 py-2.5 text-sm text-card-foreground hover:bg-muted transition-colors" onClick={() => setIsProfileMenuOpen(false)}>
                      <User className="h-4 w-4 text-primary" /> Profile
                    </Link>
                    <div className="border-t border-border mt-1 pt-1">
                      <button onClick={handleLogout} className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-primary hover:bg-primary/10 transition-colors">
                        <LogOut className="h-4 w-4" /> Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-3 ml-2">
                <Link to="/login" className="text-sm font-semibold transition-colors px-4 py-2 text-muted-foreground hover:text-foreground">
                  {t('nav_signin')}
                </Link>
                <Link to="/register" className="bg-gradient-gold text-white font-semibold px-5 py-2.5 rounded-xl text-sm hover:shadow-lg hover:shadow-primary/25 transition-all">
                  {t('nav_getstarted')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 rounded-lg hover:bg-muted transition-colors text-foreground">
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-card/95 backdrop-blur-xl border-t border-border">
          <div className="px-4 py-4 space-y-1">
            {showModeSwitch && (
              <button
                onClick={() => { handleToggleMode(); setIsMenuOpen(false); }}
                className={`w-full px-4 py-3 rounded-xl font-medium flex items-center justify-between mb-2 ${
                  mode === 'ai' ? 'bg-primary/10 text-primary' : 'bg-muted/50 text-foreground'
                }`}
              >
                <span>{mode === 'ai' ? 'Switch to Standard View' : 'Try AI Mode'}</span>
                {mode === 'ai' ? <Car className="h-5 w-5" /> : <Sparkles className="h-5 w-5 text-primary" />}
              </button>
            )}

            <Link to="/" className="block px-4 py-3 rounded-xl text-foreground hover:bg-muted font-medium" onClick={() => setIsMenuOpen(false)}>Home</Link>
            <Link to="/booking" className="block px-4 py-3 rounded-xl text-foreground hover:bg-muted font-medium" onClick={() => setIsMenuOpen(false)}>Book a Ride</Link>
            {user ? (
              <>
                <Link to="/dashboard" className="block px-4 py-3 rounded-xl text-foreground hover:bg-muted font-medium" onClick={() => setIsMenuOpen(false)}>Dashboard</Link>
                <Link to="/profile" className="block px-4 py-3 rounded-xl text-foreground hover:bg-muted font-medium" onClick={() => setIsMenuOpen(false)}>Profile</Link>
                <button onClick={() => { handleLogout(); setIsMenuOpen(false); }} className="block w-full text-left px-4 py-3 rounded-xl text-primary hover:bg-primary/10 font-medium">Logout</button>
              </>
            ) : (
              <div className="pt-2 space-y-2">
                <Link to="/login" className="block px-4 py-3 rounded-xl text-foreground hover:bg-muted font-medium text-center" onClick={() => setIsMenuOpen(false)}>Sign in</Link>
                <Link to="/register" className="block px-4 py-3 rounded-xl bg-gradient-gold text-white font-semibold text-center" onClick={() => setIsMenuOpen(false)}>Get Started</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
