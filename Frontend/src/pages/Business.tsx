import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Building2, BarChart3, ArrowRight } from 'lucide-react';
import { useAppMode } from '../contexts/AppModeContext';

const Business = () => {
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
            <Briefcase className="h-5 w-5" />
            <span>Corporate Solutions</span>
          </div>
          <h1 className={`text-4xl md:text-6xl font-display font-bold mb-6 leading-tight ${mode === 'ai' ? 'text-white' : 'text-foreground'}`}>
            CABGENIE for <span className="text-primary tracking-wide">Business</span>
          </h1>
          <p className={`max-w-2xl mx-auto text-lg leading-relaxed mb-10 ${mode === 'ai' ? 'text-white/70' : 'text-muted-foreground'}`}>
            Elevate your corporate travel with centralized billing, priority fleet access, and highly secure daily commutes for your employees seamlessly integrated.
          </p>

          <button className="flex items-center gap-2 bg-gradient-gold text-white font-bold py-4 px-8 rounded-xl hover:shadow-xl hover:shadow-primary/20 transition-all text-lg">
            Create Business Account <ArrowRight className="h-5 w-5" />
          </button>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl mx-auto"
        >
          {[
            { icon: Building2, title: 'Dedicated Fleet Access', desc: 'Enterprise clients receive exclusive priority dispatching.' },
            { icon: BarChart3, title: 'Centralized Corporate Billing', desc: 'Automate tracking and monthly post-paid invoicing.' },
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

export default Business;
