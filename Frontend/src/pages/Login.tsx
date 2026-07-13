import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, Eye, EyeOff, UserCheck, ShieldCheck, Car, Users, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrustBelt } from '../components/auth/TrustBelt';
import { PlatformPurpose } from '../components/auth/PlatformPurpose';
import { CoreValuesGrid } from '../components/auth/CoreValuesGrid';

type Role = 'passenger' | 'provider' | 'admin' | null;

const Login: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<Role>(null);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, loginAsGuest, loginWithGoogle, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !user.isGuest) {
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'provider') navigate('/provider');
      else navigate('/');
    }
  }, [user, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRoleSelect = (role: Role) => {
    setSelectedRole(role);
    setError('');
    
    // Auto-fill demo credentials for rapid testing
    if (role === 'admin') {
      setFormData({ email: 'admin@cabgenie.com', password: 'admin' });
    } else if (role === 'provider') {
      setFormData({ email: 'partner@blusmart.com', password: 'demo-api-token' });
    } else {
      setFormData({ email: '', password: '' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    setError('');
    setIsLoading(true);
    try {
      await login(formData.email, formData.password, selectedRole);
      if (selectedRole === 'admin') navigate('/admin');
      else if (selectedRole === 'provider') navigate('/provider');
      else navigate('/');
    } catch (err: unknown) {
      setError((err as Error).message || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestLogin = () => {
    loginAsGuest();
    navigate('/');
  };

  const handleGoogleLogin = () => {
    setIsLoading(true);
    setError('');
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    const redirectUri = window.location.origin + "/login";
    const responseType = "id_token";
    const scope = "openid email profile";
    const state = selectedRole || "passenger";
    const nonce = Math.random().toString(36).substring(2, 15);
    
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=${responseType}&scope=${encodeURIComponent(scope)}&state=${state}&nonce=${nonce}`;
    
    window.location.href = googleAuthUrl;
  };

  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const params = new URLSearchParams(hash.substring(1));
      const idToken = params.get("id_token");
      const stateRole = params.get("state") as Role;
      
      if (idToken) {
        window.history.replaceState(null, "", window.location.pathname);
        
        const authenticateGoogle = async () => {
          setIsLoading(true);
          setError('');
          try {
            await loginWithGoogle(idToken, stateRole || 'passenger');
            if (stateRole === 'admin') navigate('/admin');
            else if (stateRole === 'provider') navigate('/provider');
            else navigate('/');
          } catch (err: any) {
            setError(err.response?.data?.massage || 'Google Sign-In failed. Please try again.');
          } finally {
            setIsLoading(false);
          }
        };
        
        authenticateGoogle();
      }
    }
  }, [loginWithGoogle, navigate]);

  useEffect(() => {
    if (!selectedRole || selectedRole !== 'passenger') return;
    
    const initializeGoogleOneTap = () => {
      // @ts-ignore
      if (window.google?.accounts?.id) {
        // @ts-ignore
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          callback: async (response: any) => {
            setIsLoading(true);
            setError('');
            try {
              await loginWithGoogle(response.credential, 'passenger');
              navigate('/');
            } catch (err: any) {
              setError(err.response?.data?.massage || 'Google Sign-In failed. Please try again.');
            } finally {
              setIsLoading(false);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        // @ts-ignore
        window.google.accounts.id.prompt();
      }
    };

    const timer = setTimeout(initializeGoogleOneTap, 1000);
    return () => clearTimeout(timer);
  }, [selectedRole]);

  return (
    <div className={`flex flex-col ${selectedRole ? 'min-h-screen items-center justify-center pt-28 pb-12' : 'pt-24'} bg-muted px-0 relative overflow-hidden`}>
      {/* Background aesthetics */}
      <div className="absolute inset-0 z-0 pointer-events-none fixed">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full filter blur-[100px]"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full filter blur-[100px]"></div>
      </div>

      <AnimatePresence mode="wait">
        {!selectedRole ? (
          <motion.div
            key="gateway"
            // initial={{ opacity: 0 }}
            // animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="w-full z-10 flex flex-col"
          >
            {/* Top Gateway Hero */}
            <div className="flex flex-col items-center justify-center min-h-[70vh] w-full max-w-5xl mx-auto px-4 sm:px-6 mb-12">
            <div className="text-center mb-10">
              <h2 className="text-4xl font-display font-semibold text-foreground tracking-tight">Access Gateway</h2>
              <p className="mt-3 text-lg text-muted-foreground">Select your portal to securely access the platform</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Passenger Card */}
              <motion.div 
                whileHover={{ y: -5, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleRoleSelect('passenger')}
                className="bg-card border border-border p-8 rounded-2xl shadow-sm hover:shadow-xl cursor-pointer transition-all hover:border-primary/50 flex flex-col items-center text-center"
              >
                <div className="h-16 w-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-6">
                  <Users className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Passenger Portal</h3>
                <p className="text-muted-foreground text-sm">Book cabs, track rides, and manage your frequent destinations.</p>
              </motion.div>

              {/* Provider Card */}
              <motion.div 
                whileHover={{ y: -5, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleRoleSelect('provider')}
                className="bg-card border border-border p-8 rounded-2xl shadow-sm hover:shadow-xl cursor-pointer transition-all hover:border-emerald-500/50 flex flex-col items-center text-center"
              >
                <div className="h-16 w-16 bg-emerald-500/10 text-emerald-500 rounded-2xl flex items-center justify-center mb-6">
                  <Car className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Cab Provider</h3>
                <p className="text-muted-foreground text-sm">Manage your vehicle fleet, view earnings, and configure your tracking API.</p>
              </motion.div>

              {/* Admin Card */}
              <motion.div 
                whileHover={{ y: -5, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleRoleSelect('admin')}
                className="bg-card border border-border p-8 rounded-2xl shadow-sm hover:shadow-xl cursor-pointer transition-all hover:border-amber-500/50 flex flex-col items-center text-center"
              >
                <div className="h-16 w-16 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center mb-6">
                  <ShieldCheck className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold mb-2">System Admin</h3>
                <p className="text-muted-foreground text-sm">Overlook the entire platform, integrate cab providers, and handle moderation.</p>
              </motion.div>

            </div>
            </div>

            {/* Premium Landing Content */}
            <TrustBelt />
            <PlatformPurpose />
            <CoreValuesGrid />

          </motion.div>
        ) : (
          <motion.div
            key="loginForm"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="max-w-md w-full space-y-8 z-10"
          >
            <button 
              onClick={() => handleRoleSelect(null)}
              className="flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Gateway
            </button>

            <div className="text-center">
              <div className={`mx-auto h-16 w-16 rounded-full flex items-center justify-center mb-6
                ${selectedRole === 'admin' ? 'bg-amber-500 text-white' : 
                  selectedRole === 'provider' ? 'bg-emerald-500 text-white' : 
                  'bg-primary text-primary-foreground'}`}
              >
                {selectedRole === 'admin' && <ShieldCheck className="h-8 w-8" />}
                {selectedRole === 'provider' && <Car className="h-8 w-8" />}
                {selectedRole === 'passenger' && <Users className="h-8 w-8" />}
              </div>
              <h2 className="text-3xl font-bold text-foreground capitalize">{selectedRole} Login</h2>
              <p className="mt-2 text-sm text-muted-foreground">Authenticate to access your secure portal</p>
            </div>

            {error && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-6 bg-card p-8 rounded-xl shadow-sm border border-border">
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full pl-10 pr-3 py-2.5 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background text-foreground" placeholder="you@example.com" required />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-card-foreground mb-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} className="w-full pl-10 pr-10 py-2.5 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background text-foreground" placeholder="••••••••" required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <button 
                type="submit" 
                disabled={isLoading} 
                className={`w-full font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 text-white
                  ${selectedRole === 'admin' ? 'bg-amber-500 hover:bg-amber-600' : 
                    selectedRole === 'provider' ? 'bg-emerald-500 hover:bg-emerald-600' : 
                    'bg-primary hover:bg-primary/90 text-primary-foreground'}`}
              >
                {isLoading ? 'Authenticating...' : 'Secure Login'}
              </button>

              {/* Google & Apple Auth Options */}
              {(selectedRole === 'passenger' || selectedRole === 'provider') && (
                <div className="space-y-3">
                  <div className="relative pt-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-card px-3 text-muted-foreground font-medium">or</span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {/* Google Button */}
                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={isLoading}
                      className="w-full flex items-center justify-center gap-3 border border-border/80 rounded-lg py-3 px-4 bg-slate-50 hover:bg-slate-100 text-slate-900 dark:bg-[#1e2230] dark:border-[#2e3748] dark:hover:bg-[#252d3d] dark:text-white font-semibold text-sm transition-all duration-200 shadow-sm active:scale-[0.99] disabled:opacity-50"
                    >
                      <svg className="h-5 w-5 shrink-0" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
                        <g clipPath="url(#clip0_643_9687)">
                          <path d="M8.00018 3.16667C9.18018 3.16667 10.2368 3.57333 11.0702 4.36667L13.3535 2.08333C11.9668 0.793333 10.1568 0 8.00018 0C4.87352 0 2.17018 1.79333 0.853516 4.40667L3.51352 6.47C4.14352 4.57333 5.91352 3.16667 8.00018 3.16667Z" fill="#EA4335" />
                          <path d="M15.66 8.18335C15.66 7.66002 15.61 7.15335 15.5333 6.66669H8V9.67335H12.3133C12.12 10.66 11.56 11.5 10.72 12.0667L13.2967 14.0667C14.8 12.6734 15.66 10.6134 15.66 8.18335Z" fill="#4285F4" />
                          <path d="M3.51 9.53001C3.35 9.04668 3.25667 8.53334 3.25667 8.00001C3.25667 7.46668 3.34667 6.95334 3.51 6.47001L0.85 4.40668C0.306667 5.48668 0 6.70668 0 8.00001C0 9.29334 0.306667 10.5133 0.85 11.5933L3.51 9.53001Z" fill="#FBBC05" />
                          <path d="M8.0001 16C10.1601 16 11.9768 15.29 13.2968 14.0633L10.7201 12.0633C10.0034 12.5467 9.0801 12.83 8.0001 12.83C5.91343 12.83 4.14343 11.4233 3.5101 9.52667L0.850098 11.59C2.1701 14.2067 4.87343 16 8.0001 16Z" fill="#34A853" />
                        </g>
                        <defs>
                          <clipPath id="clip0_643_9687">
                            <rect width="16" height="16" fill="white" />
                          </clipPath>
                        </defs>
                      </svg>
                      Continue with Google
                    </button>

                    {/* Apple Button */}
                    <button
                      type="button"
                      onClick={() => alert("Apple Sign-In is configured for production builds.")}
                      className="w-full flex items-center justify-center gap-3 border border-border/80 rounded-lg py-3 px-4 bg-slate-50 hover:bg-slate-100 text-slate-900 dark:bg-[#1e2230] dark:border-[#2e3748] dark:hover:bg-[#252d3d] dark:text-white font-semibold text-sm transition-all duration-200 shadow-sm active:scale-[0.99]"
                    >
                      <svg className="h-5 w-5 shrink-0 fill-current" viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
                        <g clipPath="url(#clip0_3150_11451)">
                          <path d="M8.08803 4.3535C8.74395 4.3535 9.56615 3.91006 10.0558 3.31881C10.4992 2.78299 10.8226 2.03469 10.8226 1.28639C10.8226 1.18477 10.8133 1.08314 10.7948 1C10.065 1.02771 9.18738 1.48963 8.6608 2.10859C8.24508 2.57975 7.86631 3.31881 7.86631 4.07635C7.86631 4.18721 7.88479 4.29807 7.89402 4.33502C7.94021 4.34426 8.01412 4.3535 8.08803 4.3535ZM5.77846 15.5318C6.67457 15.5318 7.07182 14.9313 8.18965 14.9313C9.32596 14.9313 9.57539 15.5133 10.5731 15.5133C11.5524 15.5133 12.2083 14.608 12.8273 13.7211C13.5201 12.7049 13.8065 11.7072 13.825 11.661C13.7603 11.6425 11.885 10.8757 11.885 8.7232C11.885 6.85707 13.3631 6.01639 13.4462 5.95172C12.467 4.5475 10.9796 4.51055 10.5731 4.51055C9.47377 4.51055 8.57766 5.1757 8.01412 5.1757C7.4044 5.1757 6.60066 4.5475 5.64912 4.5475C3.83842 4.5475 2 6.0441 2 8.87101C2 10.6263 2.68363 12.4832 3.52432 13.6842C4.2449 14.7004 4.87311 15.5318 5.77846 15.5318Z" fill="currentColor" />
                        </g>
                        <defs>
                          <clipPath id="clip0_3150_11451">
                            <rect width="16" height="16" />
                          </clipPath>
                        </defs>
                      </svg>
                      Continue with Apple
                    </button>
                  </div>
                </div>
              )}

              {selectedRole === 'passenger' && (
                <>
                  <div className="relative pt-2">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                    <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground font-medium">or</span></div>
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleGuestLogin}
                    className="w-full flex items-center justify-center gap-2 border border-border text-foreground font-medium py-2.5 px-4 rounded-lg hover:bg-muted transition-colors"
                  >
                    <UserCheck className="h-5 w-5 text-secondary" />
                    Continue as Guest
                  </motion.button>
                  <p className="text-center text-sm text-muted-foreground">
                    Don't have an account?{' '}
                    <Link to="/register" className="text-primary hover:text-primary/80 font-medium">Sign up here</Link>
                  </p>
                </>
              )}
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Login;
