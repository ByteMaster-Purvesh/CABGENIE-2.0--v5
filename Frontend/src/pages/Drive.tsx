import React from 'react';
import { motion } from 'framer-motion';
import { Building, ShieldCheck, CircleDollarSign, TrendingUp, ArrowRight } from 'lucide-react';
import { useAppMode } from '../contexts/AppModeContext';
import { Link } from 'react-router-dom';

const Drive = () => {
  const { mode } = useAppMode();

  return (
    <div className={`min-h-screen pt-28 pb-20 transition-colors duration-500 ${mode === 'ai' ? 'bg-[#1A1A1A]' : 'bg-background'}`}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16 flex flex-col items-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-semibold mb-6">
            <Building className="h-5 w-5" />
            <span>Cab Provider Portal</span>
          </div>
          <h1 className={`text-4xl md:text-6xl font-display font-bold mb-6 leading-tight ${mode === 'ai' ? 'text-white' : 'text-foreground'}`}>
            Drive with <span className="text-primary tracking-wide">CABGENIE</span>
          </h1>
          <p className={`max-w-2xl mx-auto text-lg leading-relaxed mb-10 ${mode === 'ai' ? 'text-white/70' : 'text-muted-foreground'}`}>
            Integrate your taxi fleet or personal cab with our advanced AI aggregation engine. Receive hyper-optimized dispatch requests automatically and maximize your daily revenue without downtime.
          </p>

          
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full"
        >
          {[
            { icon: CircleDollarSign, title: 'Zero Idle Time', desc: 'Predictive routing ensures you get pings organically based on where you are finishing your last trip.' },
            { icon: TrendingUp, title: 'Dynamic Fare Matching', desc: 'Our AI auto-calculates the most profitable surges and base fares based on live traffic data.' },
            { icon: ShieldCheck, title: 'Verified Riders', desc: 'Every passenger is deeply authenticated via OTP and rating systems ensuring your peace of mind.' }
          ].map((feature, idx) => (
            <div key={idx} className={`p-8 rounded-3xl border transition-all ${mode === 'ai' ? 'bg-[#222222]/80 border-white/5 hover:border-primary/50' : 'bg-card border-border shadow-sm hover:shadow-md'}`}>
               <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
                 <feature.icon className="h-7 w-7 text-primary" />
               </div>
               <h3 className={`font-bold font-display text-xl mb-3 ${mode === 'ai' ? 'text-white' : 'text-foreground'}`}>{feature.title}</h3>
               <p className={`text-base leading-relaxed ${mode === 'ai' ? 'text-white/60' : 'text-muted-foreground'}`}>{feature.desc}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default Drive;
