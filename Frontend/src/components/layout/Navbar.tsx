import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useAppMode } from '../../contexts/AppModeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Menu, X, User, LogOut, MapPin, Car, ChevronDown, Sparkles, Shield } from 'lucide-react';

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
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
                {isSafetyActive && <span className="h-1.5 w-1.5 bg-emerald rounded-full ml-0.5 animate-pulse" />}
              </button>

              {isSafetyMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-card rounded-xl shadow-2xl border border-border py-2 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-border">
                    <p className="text-sm font-semibold text-card-foreground">Safety Controls</p>
                  </div>
                  <div className="px-4 py-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-foreground font-medium">Women's Safety</span>
                      <button 
                        onClick={() => setIsSafetyActive(!isSafetyActive)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${isSafetyActive ? 'bg-emerald' : 'bg-muted-foreground/30'}`}
                      >
                        <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${isSafetyActive ? 'translate-x-5' : 'translate-x-1'}`} />
                      </button>
                    </div>
                    <button className="w-full flex items-center justify-center gap-2 py-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-lg text-sm font-semibold transition-colors">
                      <MapPin className="h-4 w-4" />
                      Track Me (Share Location)
                    </button>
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
                      <button onClick={handleLogout} className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors">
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
                <button onClick={() => { handleLogout(); setIsMenuOpen(false); }} className="block w-full text-left px-4 py-3 rounded-xl text-destructive hover:bg-destructive/10 font-medium">Logout</button>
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
