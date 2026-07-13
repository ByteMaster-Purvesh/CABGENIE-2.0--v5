import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Anchor, HeartHandshake, Leaf } from 'lucide-react';

export const CoreValuesGrid: React.FC = () => {
  const values = [
    {
      title: 'Secure Infrastructure',
      description: 'Military-grade end-to-end encryption safeguards your personal data, payment channels, and live location metrics at all times.',
      icon: Shield,
      accent: 'primary',
    },
    {
      title: 'Reliable Dispatch',
      description: 'Zero downtime and 99.9% API uptime ensures that when you need a ride, our aggregation engine instantly matches you with a verified driver.',
      icon: Anchor,
      accent: 'blue-500',
    },
    {
      title: 'Authentic Partnerships',
      description: 'We do not artificially inflate prices or hide fees. Our transparent aggregation strictly enforces authentic fare metrics direct from the providers.',
      icon: HeartHandshake,
      accent: 'amber-500',
    },
    {
      title: 'Sustainable Future',
      description: 'Dedicated to eco-tracking, we actively promote electric fleets (like BluSmart) prioritizing sustainable transit models to reduce carbon footprints footprint.',
      icon: Leaf,
      accent: 'emerald-500',
    }
  ];

  const getColorClasses = (accent: string) => {
    switch (accent) {
      case 'primary': return { text: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/20', hover: 'hover:border-primary/50' };
      case 'blue-500': return { text: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20', hover: 'hover:border-blue-500/50' };
      case 'amber-500': return { text: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20', hover: 'hover:border-amber-500/50' };
      case 'emerald-500': return { text: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', hover: 'hover:border-emerald-500/50' };
      default: return { text: 'text-foreground', bg: 'bg-muted', border: 'border-border', hover: 'hover:border-border' };
    }
  };

  return (
    <section className="w-full py-24 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center mb-16">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl font-display font-bold text-foreground"
          >
            Core Institutional Pillars
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-muted-foreground text-lg"
          >
            The fundamental values guiding our software architecture and brand ideology.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {values.map((val, idx) => {
            const styles = getColorClasses(val.accent);
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className={`group bg-card border ${styles.border} ${styles.hover} p-8 rounded-3xl shadow-sm transition-all duration-300 hover:shadow-xl`}
              >
                <div className={`h-16 w-16 rounded-2xl ${styles.bg} ${styles.text} flex items-center justify-center mb-6`}>
                  <val.icon className="h-8 w-8" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-3">{val.title}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {val.description}
                </p>
              </motion.div>
            )
          })}
        </div>

      </div>
    </section>
  );
};
