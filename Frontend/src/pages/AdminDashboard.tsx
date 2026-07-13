import React from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { ShieldCheck, Users, Activity, Settings, Database, ActivitySquare } from 'lucide-react';
import { IntegrationActions } from '../components/home/IntegrationActions';

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const firstName = user?.profile?.firstName || 'Admin';

  const stats = [
    { title: 'Total Riders', value: '14,235', icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { title: 'Active Providers', value: '8', icon: Database, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { title: 'Platform Health', value: 'Stable', icon: Activity, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  ];

  return (
    <div className="pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto font-body min-h-screen">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Admin Access</h1>
          <p className="text-muted-foreground mt-1">Welcome back, {firstName}. Platform operations are normal.</p>
        </div>
        <div className="h-12 w-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20 shadow-sm">
          <ShieldCheck className="h-6 w-6" />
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Core Integrations & Systems Panel */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card border border-border rounded-3xl p-8 shadow-sm"
        >
          <div className="flex items-center gap-3 mb-6">
            <Settings className="h-6 w-6 text-foreground opacity-80" />
            <h2 className="text-xl font-display font-semibold text-foreground">Platform Integrations</h2>
          </div>
          <p className="text-muted-foreground mb-8 text-sm leading-relaxed">
            Manage the aggregator API endpoints securely. Authorized administrators can dynamically connect new 3rd-party cab fleet providers (Ola, Uber, Rapido) or manually onboard custom riders.
          </p>
          
          <div className="p-6 bg-muted/50 rounded-2xl border border-border/50">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Command Center</h3>
            <IntegrationActions className="justify-start gap-4" />
          </div>
        </motion.div>

        {/* System Logs Panel */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-card border border-border rounded-3xl p-8 shadow-sm flex flex-col"
        >
          <div className="flex items-center gap-3 mb-6">
            <ActivitySquare className="h-6 w-6 text-foreground opacity-80" />
            <h2 className="text-xl font-display font-semibold text-foreground">API Sync Logs</h2>
          </div>
          
          <div className="flex-1 rounded-2xl bg-black/90 p-4 font-mono text-xs overflow-hidden text-green-400 space-y-2 relative border border-black shadow-inner">
             <div className="flex justify-between"><span className="opacity-50 text-green-500">[10:42 AM]</span> <span>[SYSTEM] Init gateway ping... OK</span></div>
             <div className="flex justify-between"><span className="opacity-50 text-green-500">[10:45 AM]</span> <span>[API_SYNC] BluSmart API heartbeat success.</span></div>
             <div className="flex justify-between text-amber-400"><span className="opacity-50 text-amber-500">[10:50 AM]</span> <span>[WARN] High load detected in Zone C.</span></div>
             <div className="flex justify-between"><span className="opacity-50 text-green-500">[11:00 AM]</span> <span>[DB_READ] Aggregator payload parsed.</span></div>
             <div className="absolute bottom-4 left-4 right-4 h-8 bg-gradient-to-t from-black to-transparent pointer-events-none" />
          </div>
        </motion.div>

      </div>
    </div>
  );
};

export default AdminDashboard;
