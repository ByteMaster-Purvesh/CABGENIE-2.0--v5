import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ShieldAlert, Mic, Lock, CreditCard, Leaf, Building, Users } from 'lucide-react';
import { useAppMode } from '../contexts/AppModeContext';

const About = () => {
  const { mode } = useAppMode();

  return (
    <div className={`min-h-screen pt-28 pb-20 transition-colors duration-500 ${mode === 'ai' ? 'bg-[#1A1A1A]' : 'bg-background'}`}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-semibold mb-6">
            <Sparkles className="h-5 w-5" />
            <span>Discover the Platform</span>
          </div>
          <h1 className={`text-4xl md:text-6xl font-display font-bold mb-6 leading-tight ${mode === 'ai' ? 'text-white' : 'text-foreground'}`}>
            The Future of Optimized <span className="text-primary tracking-wide">Cab Booking</span>
          </h1>
          <div className={`max-w-4xl mx-auto text-left space-y-6 ${mode === 'ai' ? 'text-white/80' : 'text-muted-foreground'}`}>
            <p className="leading-relaxed text-[17px] md:text-[19px]">
              Urban transportation today demands far more than a simple cab booking interface. <strong>CABGENIE</strong> is an AI-powered, multi-provider ride management platform that brings together <strong>Uber, Ola, Rapido, and BlaBlaCar</strong> under one intelligent roof. Rather than forcing passengers to juggle multiple apps and compare prices manually, CABGENIE does the thinking for them. 
            </p>
            <p className="leading-relaxed text-[17px] md:text-[19px]">
              Its embedded AI Agent meticulously analyzes real-time availability, fare competitiveness, driver ratings, estimated arrival times, weather conditions, and personal ride history to dynamically recommend the absolute best single cab option at any given moment.
            </p>
          </div>
        </motion.div>
        
        {/* Engineering & Microservices Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className={`p-8 md:p-10 rounded-3xl border mb-16 ${mode === 'ai' ? 'bg-[#222222]/80 border-white/5' : 'bg-muted/30 border-border'}`}
        >
          <div className="flex flex-col md:flex-row gap-8 items-start md:items-center">
            <div className="flex-1">
              <h2 className={`font-display text-2xl md:text-3xl font-bold mb-4 ${mode === 'ai' ? 'text-white' : 'text-foreground'}`}>System Architecture & Engineering</h2>
              <p className={`leading-relaxed text-[16px] md:text-[18px] ${mode === 'ai' ? 'text-white/70' : 'text-muted-foreground'}`}>
                Built on a robust microservices architecture using <strong>Node.js, React.js, Python, MongoDB Atlas, and Firebase</strong>, CABGENIE is designed to be highly modular, scalable, and future-ready. This approach natively separates functional modules, integration strategies, and the MCP (Multi-Provider Cab Aggregation) architecture—ensuring our engineering choices stand decisively apart from conventional ride-hailing clones.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Our Promise: Core Pillars Grid */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16"
        >
          <h2 className={`font-display text-2xl md:text-3xl font-bold mb-10 text-center ${mode === 'ai' ? 'text-white' : 'text-foreground'}`}>Our Promise & Platform Specialties</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: ShieldAlert, title: 'Women’s Safety Protocol', desc: 'A dedicated embedded protocol offering comprehensive security tools tailored for riders, prioritizing absolute safety.' },
              { icon: Mic, title: 'Voice-Based Booking', desc: 'Multilingual ease of use featuring completely hands-free booking logic driven intelligently by speech.' },
              { icon: Lock, title: 'Fraud Detection Engine', desc: 'Advanced anomaly detection mitigating ghost rides and sophisticated user manipulation autonomously.' },
              { icon: CreditCard, title: 'PCI-Compliant UPI', desc: 'State-of-the-art integrated payment gateways guaranteeing highly secure, cashless transactions at all times.' },
              { icon: Leaf, title: 'Sustainability Promise', desc: 'Intelligent Real-Time Tracking limits idle routing footprints, promoting eco-friendly urban mobility scalability.' },
              { icon: Building, title: 'Vendor Aggregation', desc: 'Absolute reliability formed by directly aggregating the fleets of highly prominent vendor partners.' },
            ].map((feature, idx) => (
              <div key={idx} className={`p-6 rounded-2xl border transition-all ${mode === 'ai' ? 'bg-[#222222] border-white/5 hover:border-primary/50' : 'bg-card border-border shadow-sm hover:shadow-md'}`}>
                 <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-5">
                   <feature.icon className="h-6 w-6 text-primary" />
                 </div>
                 <h3 className={`font-bold font-display text-lg mb-2 ${mode === 'ai' ? 'text-white' : 'text-foreground'}`}>{feature.title}</h3>
                 <p className={`text-sm leading-relaxed ${mode === 'ai' ? 'text-white/60' : 'text-muted-foreground'}`}>{feature.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* The Team / Closing Statement */}
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true }}
           transition={{ duration: 0.6 }}
           className={`text-center p-10 rounded-3xl border ${mode === 'ai' ? 'bg-primary/5 border-primary/20' : 'bg-primary/5 border-primary/10'}`}
        >
          <Users className="h-12 w-12 text-primary mx-auto mb-5" />
          <h2 className={`font-display text-2xl md:text-3xl font-bold mb-4 ${mode === 'ai' ? 'text-white' : 'text-foreground'}`}>Our Team & Colleagues</h2>
          <p className={`max-w-3xl mx-auto leading-relaxed text-[16px] md:text-[18px] ${mode === 'ai' ? 'text-white/70' : 'text-muted-foreground'}`}>
            Behind CABGENIE operates a deeply passionate organization of elite engineers, AI specialists, and industry colleagues. Through constant iteration and a commitment to integrating powerful external APIs and vendor platforms, we hold a bold vision: setting the definitive gold standard for how intelligent, secure, and predictive modern urban mobility can become.
          </p>
        </motion.div>

      </div>
    </div>
  );
};

export default About;
