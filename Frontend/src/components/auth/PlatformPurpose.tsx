import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Map, Target } from 'lucide-react';

export const PlatformPurpose: React.FC = () => {
  return (
    <section className="w-full py-24 relative overflow-hidden bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        <div className="text-center max-w-3xl mx-auto mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Sparkles className="h-4 w-4" /> Our Purpose & Specialty
            </span>
            <h2 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-6 leading-tight">
              Unifying Global Mobility in <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-amber-600">One Single Command</span>
            </h2>
            <p className="text-lg text-muted-foreground leading-relaxed">
              CabGenie is not just another ride-hailing app. We are an advanced architectural aggregation engine. Our goal is to consolidate fragmented mobility markets by bridging top-tier cab providers—like Ola and Uber—into one seamless, luxurious experience for you.
            </p>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-8"
          >
            <div className="flex gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-sm border border-primary/20">
                <Target className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-foreground mb-2">Our Specialty</h3>
                <p className="text-muted-foreground leading-relaxed">
                  We specialize in AI-driven path optimization and fare aggregation. Rather than checking five different apps to find the cheapest or safest ride, our core engine processes millions of external API data points to instantly deliver the absolute best dispatch option directly to your screen.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="h-12 w-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 shadow-sm border border-emerald-500/20">
                <Map className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-foreground mb-2">The Ultimate Moto</h3>
                <p className="text-muted-foreground leading-relaxed">
                  "Authentic Journeys, Effortless Processing." We believe the technology securing your cross-city transit should be invisible, lightning-fast, and entirely reliable. You press a button; we negotiate the complexities.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Aesthetic Visual Map Placeholder */}
          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative h-[400px] rounded-3xl overflow-hidden border border-border shadow-2xl bg-card"
          >
            {/* Ambient Background Grid */}
            <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]" style={{
              backgroundImage: `linear-gradient(rgba(0,0,0,1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,1) 1px, transparent 1px)`,
              backgroundSize: '20px 20px'
            }} />
            
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-64 h-64">
                 {/* Decorative rings representing aggregation network */}
                 <div className="absolute inset-0 border-[4px] border-primary/20 rounded-full animate-ping" style={{ animationDuration: '3s' }} />
                 <div className="absolute inset-4 border border-emerald-500/30 rounded-full flex items-center justify-center">
                    <div className="absolute w-2 h-2 bg-emerald-500 rounded-full top-0 -translate-y-1/2 animate-bounce" />
                    <div className="absolute w-2 h-2 bg-primary rounded-full bottom-0 translate-y-1/2 animate-bounce" style={{ animationDelay: '1s' }} />
                 </div>
                 <div className="absolute inset-0 flex items-center justify-center">
                   <div className="h-20 w-20 bg-background rounded-2xl shadow-2xl border border-border flex items-center justify-center rotate-45 hover:rotate-0 transition-all duration-500">
                     <Sparkles className="h-8 w-8 text-primary -rotate-45" />
                   </div>
                 </div>
              </div>
            </div>
          </motion.div>
        </div>

      </div>
    </section>
  );
};
