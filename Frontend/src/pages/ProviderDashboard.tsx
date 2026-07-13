import React from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { Car, MapPin, Activity, DollarSign, Calendar } from 'lucide-react';

const ProviderDashboard: React.FC = () => {
  const { user } = useAuth();
  const providerName = user?.profile?.firstName || 'Transport Provider';

  const stats = [
    { title: 'Active Fleet', value: '14 / 20', icon: Car, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { title: 'Today\'s Earnings', value: '? 12,450', icon: DollarSign, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { title: 'API Sync Status', value: 'Connected', icon: Activity, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  ];

  return (
    <div className="pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto font-body min-h-screen">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Provider Terminal</h1>
          <p className="text-muted-foreground mt-1">Welcome back, {providerName}. Fleet API is securely syncing.</p>
        </div>
        <div className="h-12 w-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20 shadow-sm">
          <Car className="h-6 w-6" />
        </div>
      </motion.div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {stats.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-card border border-border p-6 rounded-2xl shadow-sm hover:shadow-md transition-all flex items-center gap-4"
          >
            <div className={`h-14 w-14 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center shrink-0`}>
              <stat.icon className="h-7 w-7" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
              <h3 className="text-2xl font-bold text-foreground mt-0.5">{stat.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Active Dispatch Panel */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card border border-border rounded-3xl p-8 shadow-sm lg:col-span-2"
        >
          <div className="flex items-center gap-3 mb-6">
            <MapPin className="h-6 w-6 text-foreground opacity-80" />
            <h2 className="text-xl font-display font-semibold text-foreground">Live Dispatch Map</h2>
          </div>
          
          <div className="w-full h-[400px] bg-muted/30 rounded-2xl border border-border/50 flex flex-col items-center justify-center relative overflow-hidden">
             {/* Map Placeholder */}
             <div className="absolute inset-0 opacity-10 bg-[url('https://maps.googleapis.com/maps/api/staticmap?center=India&zoom=4&size=600x400&sensor=false')] bg-cover bg-center" />
             <div className="z-10 h-16 w-16 bg-card border border-border rounded-full flex items-center justify-center shadow-lg mb-4">
                <Activity className="h-8 w-8 text-emerald-500 animate-pulse" />
             </div>
             <p className="z-10 text-foreground font-semibold text-lg">Polling CabGenie Core...</p>
             <p className="z-10 text-muted-foreground text-sm mt-1">Awaiting dispatch requests in your designated zones</p>
          </div>
        </motion.div>

        {/* Schedule Panel */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-card border border-border rounded-3xl p-8 shadow-sm"
        >
          <div className="flex items-center gap-3 mb-6">
            <Calendar className="h-6 w-6 text-foreground opacity-80" />
            <h2 className="text-xl font-display font-semibold text-foreground">Upcoming</h2>
          </div>
          
          <div className="space-y-4">
             {[
               { id: 'RC-992', time: '14:30', to: 'Terminal 2', status: 'Assigned' },
               { id: 'RC-993', time: '16:00', to: 'Tech Park', status: 'Pending Driver' },
               { id: 'RC-994', time: '18:15', to: 'City Center', status: 'Assigned' },
             ].map((ride, i) => (
                <div key={i} className="p-4 bg-muted/30 rounded-xl border border-border/50 flex justify-between items-center group hover:border-primary/30 transition-colors">
                  <div>
                    <p className="text-xs text-muted-foreground font-mono mb-1">{ride.id}</p>
                    <p className="text-sm font-semibold text-foreground">{ride.to}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground mb-1">{ride.time}</p>
                    <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded-full ${ride.status === 'Assigned' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {ride.status}
                    </span>
                  </div>
                </div>
             ))}
          </div>
          
          <button className="w-full mt-6 py-2.5 rounded-xl border border-border hover:bg-muted text-sm font-semibold transition-colors">
            View Full Manifest
          </button>
        </motion.div>

      </div>
    </div>
  );
};

export default ProviderDashboard;
