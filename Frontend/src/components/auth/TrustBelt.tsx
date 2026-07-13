import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Award, Users, Globe2 } from 'lucide-react';

export const TrustBelt: React.FC = () => {
  const stats = [
    { icon: Users, label: 'Verified Riders', value: '1.2M+' },
    { icon: Globe2, label: 'Daily Routes', value: '45,000+' },
    { icon: Award, label: 'Driver Rating', value: '4.8/5' },
    { icon: ShieldCheck, label: 'Secure Rides', value: '100%' },
  ];

  return (
    <section className="w-full py-16 border-y border-border/50 bg-muted/20 backdrop-blur-sm relative overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-30">
        <div className="absolute top-1/2 left-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] -translate-y-1/2" />
        <div className="absolute top-1/2 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[80px] -translate-y-1/2" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-2">Trusted & Integrated By</p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
             {/* Styled placeholder partners */}
             <div className="text-2xl font-display font-bold tracking-tight text-foreground">Uber<span className="text-sm"> API</span></div>
             <div className="text-2xl font-display font-bold tracking-tight text-foreground">Ola<span className="text-sm"> Fleet</span></div>
             <div className="text-2xl font-display font-bold tracking-tighter text-foreground italic">rapido</div>
             <div className="text-2xl font-display font-bold tracking-wide text-foreground">Blu<span className="text-blue-500">Smart</span></div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-10 border-t border-border/50">
          {stats.map((stat, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center group"
            >
              <div className="mx-auto h-12 w-12 rounded-full bg-background border border-border flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-sm">
                <stat.icon className="h-5 w-5 text-primary" />
              </div>
              <h4 className="text-3xl font-bold text-foreground mb-1">{stat.value}</h4>
              <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
