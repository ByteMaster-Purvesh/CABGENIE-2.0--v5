import React, { useState } from 'react';
import { Building, UserPlus, X, Network, Phone, Mail, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppMode } from '../../contexts/AppModeContext';
import { toast } from 'sonner';

interface IntegrationActionsProps {
  className?: string;
}

export const IntegrationActions: React.FC<IntegrationActionsProps> = ({ className = '' }) => {
  const { mode } = useAppMode();
  const [activeModal, setActiveModal] = useState<'provider' | 'rider' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate network delay for API connection / Creation
    setTimeout(() => {
      setIsSubmitting(false);
      const isProvider = activeModal === 'provider';
      toast.success(isProvider ? 'Provider Platform Connection Initiated!' : 'New Rider Profile successfully created!', {
        description: isProvider ? 'We are syncing their API endpoints now.' : 'They can now instantly book rides.',
      });
      setActiveModal(null);
    }, 1800);
  };

  const btnClass = mode === 'ai' 
    ? "flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white text-[15px] font-semibold rounded-full transition-all shadow-md backdrop-blur-md"
    : "flex items-center gap-2 px-6 py-3 bg-background/90 hover:bg-background border border-border text-foreground text-[15px] font-semibold rounded-full transition-all shadow-lg hover:shadow-xl backdrop-blur-md";

  return (
    <>
      <div className={`flex flex-wrap justify-center gap-4 ${className}`}>
        <button onClick={() => setActiveModal('provider')} type="button" className={`${btnClass} hover:border-primary border-transparent`}>
          <Building className="h-[18px] w-[18px] text-primary" />
          Integrate Cab Provider
        </button>
        <button onClick={() => setActiveModal('rider')} type="button" className={`${btnClass} hover:border-emerald border-transparent`}>
          <UserPlus className="h-[18px] w-[18px] text-emerald" />
          Add New Rider
        </button>
      </div>

      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isSubmitting && setActiveModal(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2 }}
              className={`relative w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl ${
                mode === 'ai' ? 'bg-[#18181A] border-white/10' : 'bg-card border-border'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className={`flex items-center justify-center h-10 w-10 rounded-full ${activeModal === 'provider' ? 'bg-primary/10' : 'bg-emerald/10'}`}>
                    {activeModal === 'provider' ? (
                      <Network className="h-5 w-5 text-primary" />
                    ) : (
                      <UserPlus className="h-5 w-5 text-emerald" />
                    )}
                  </div>
                  <h3 className={`font-display font-semibold text-lg ${mode === 'ai' ? 'text-white' : 'text-foreground'}`}>
                    {activeModal === 'provider' ? 'Integrate Provider Platform' : 'Add New Rider Profile'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => !isSubmitting && setActiveModal(null)}
                  className={`p-2 rounded-full transition-colors ${mode === 'ai' ? 'hover:bg-white/10 text-white/60 hover:text-white' : 'hover:bg-muted text-muted-foreground hover:text-foreground'}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmit} className="p-6">
                <div className="space-y-4 mb-8">
                  {activeModal === 'provider' ? (
                    <>
                      <p className={`text-sm mb-4 ${mode === 'ai' ? 'text-white/60' : 'text-muted-foreground'}`}>
                        Connect a third-party cab fleet API to CabGenie's aggregation engine.
                      </p>
                      <div className="space-y-1.5">
                        <label className={`text-xs font-semibold uppercase tracking-wider ${mode === 'ai' ? 'text-white/70' : 'text-foreground'}`}>Provider / Company Name</label>
                        <div className="relative">
                          <Building className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${mode === 'ai' ? 'text-white/40' : 'text-muted-foreground'}`} />
                          <input required type="text" placeholder="e.g. BluSmart" className={`w-full pl-10 pr-4 py-3 rounded-xl border focus:outline-none focus:ring-2 ${mode === 'ai' ? 'bg-[#222224] border-white/5 text-white focus:border-primary focus:ring-primary/20' : 'bg-background border-input text-foreground focus:ring-primary/20 focus:border-primary'}`} />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className={`text-xs font-semibold uppercase tracking-wider ${mode === 'ai' ? 'text-white/70' : 'text-foreground'}`}>REST API Endpoint URL</label>
                        <input required type="url" placeholder="https://api.provider.com/v1" className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 ${mode === 'ai' ? 'bg-[#222224] border-white/5 text-white focus:border-primary focus:ring-primary/20' : 'bg-background border-input text-foreground focus:ring-primary/20 focus:border-primary'}`} />
                      </div>
                      <div className="space-y-1.5">
                        <label className={`text-xs font-semibold uppercase tracking-wider ${mode === 'ai' ? 'text-white/70' : 'text-foreground'}`}>Secure API Auth Token</label>
                        <input required type="password" placeholder="••••••••••••••••" className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 ${mode === 'ai' ? 'bg-[#222224] border-white/5 text-white focus:border-primary focus:ring-primary/20' : 'bg-background border-input text-foreground focus:ring-primary/20 focus:border-primary'}`} />
                      </div>
                    </>
                  ) : (
                    <>
                      <p className={`text-sm mb-4 ${mode === 'ai' ? 'text-white/60' : 'text-muted-foreground'}`}>
                        Quickly add a rider to your enterprise account or platform registry.
                      </p>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className={`text-xs font-semibold uppercase tracking-wider ${mode === 'ai' ? 'text-white/70' : 'text-foreground'}`}>First Name</label>
                          <div className="relative">
                            <User className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${mode === 'ai' ? 'text-white/40' : 'text-muted-foreground'}`} />
                            <input required type="text" placeholder="John" className={`w-full pl-10 pr-4 py-3 rounded-xl border focus:outline-none focus:ring-2 ${mode === 'ai' ? 'bg-[#222224] border-white/5 text-white focus:border-emerald focus:ring-emerald/20' : 'bg-background border-input text-foreground focus:ring-emerald/20 focus:border-emerald'}`} />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className={`text-xs font-semibold uppercase tracking-wider ${mode === 'ai' ? 'text-white/70' : 'text-foreground'}`}>Last Name</label>
                          <input required type="text" placeholder="Doe" className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 ${mode === 'ai' ? 'bg-[#222224] border-white/5 text-white focus:border-emerald focus:ring-emerald/20' : 'bg-background border-input text-foreground focus:ring-emerald/20 focus:border-emerald'}`} />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className={`text-xs font-semibold uppercase tracking-wider ${mode === 'ai' ? 'text-white/70' : 'text-foreground'}`}>Email Address</label>
                        <div className="relative">
                          <Mail className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${mode === 'ai' ? 'text-white/40' : 'text-muted-foreground'}`} />
                          <input required type="email" placeholder="john@example.com" className={`w-full pl-10 pr-4 py-3 rounded-xl border focus:outline-none focus:ring-2 ${mode === 'ai' ? 'bg-[#222224] border-white/5 text-white focus:border-emerald focus:ring-emerald/20' : 'bg-background border-input text-foreground focus:ring-emerald/20 focus:border-emerald'}`} />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className={`text-xs font-semibold uppercase tracking-wider ${mode === 'ai' ? 'text-white/70' : 'text-foreground'}`}>Phone Number</label>
                        <div className="relative">
                          <Phone className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${mode === 'ai' ? 'text-white/40' : 'text-muted-foreground'}`} />
                          <input required type="tel" placeholder="+91 9999999999" className={`w-full pl-10 pr-4 py-3 rounded-xl border focus:outline-none focus:ring-2 ${mode === 'ai' ? 'bg-[#222224] border-white/5 text-white focus:border-emerald focus:ring-emerald/20' : 'bg-background border-input text-foreground focus:ring-emerald/20 focus:border-emerald'}`} />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-bold transition-all ${
                    isSubmitting ? 'opacity-80 cursor-wait' : 'hover:shadow-lg'
                  } ${activeModal === 'provider' ? 'bg-gradient-gold hover:shadow-primary/20' : 'bg-emerald hover:shadow-emerald/20'}`}
                >
                  {isSubmitting ? (
                    <>
                       <div className="h-5 w-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                       Processing...
                    </>
                  ) : (
                    <>{activeModal === 'provider' ? 'Establish Server Connection' : 'Create Rider Profile'}</>
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
