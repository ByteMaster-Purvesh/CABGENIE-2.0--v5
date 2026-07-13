import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Car, Shield, Clock, Users, Star, ArrowUpRight } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-secondary dark:bg-[#0a0a0b] text-secondary-foreground dark:text-white relative overflow-hidden">
      {/* Gold accent line */}
      <div className="h-1 bg-gradient-gold" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center space-x-3 mb-6">
              <div className="h-10 w-10 bg-gradient-gold rounded-xl flex items-center justify-center">
                <Car className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="text-xl font-display font-bold text-secondary-foreground dark:text-white">CABGENIE</span>
                <span className="block text-[10px] tracking-[0.2em] uppercase text-secondary-foreground/60 dark:text-white/50">Premium Rides</span>
              </div>
            </div>
            <p className="text-sm text-secondary-foreground/70 dark:text-white/60 leading-relaxed font-body">
              India's premium cab booking platform. Travel to sacred destinations, heritage sites, and cities with comfort and safety.
            </p>
            <div className="flex items-center gap-3 mt-6">
              {[Shield, Clock, Star, Users].map((Icon, i) => (
                <div key={i} className="h-9 w-9 rounded-lg bg-secondary-foreground/5 dark:bg-white/5 flex items-center justify-center hover:bg-secondary-foreground/10 dark:hover:bg-white/10 transition-colors">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-body font-semibold text-secondary-foreground dark:text-white uppercase tracking-[0.15em] mb-6">Quick Links</h4>
            <ul className="space-y-3">
              {[
                { to: '/', label: 'Home' },
                { to: '/booking', label: 'Book a Ride' },
                { to: '/login', label: 'Sign In' },
                { to: '/register', label: 'Create Account' },
              ].map(link => (
                <li key={link.to}>
                  <Link to={link.to} className="text-sm text-secondary-foreground/60 dark:text-white/50 hover:text-primary transition-colors flex items-center gap-1 group font-body">
                    {link.label}
                    <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Popular Routes */}
          <div>
            <h4 className="text-xs font-body font-semibold text-secondary-foreground dark:text-white uppercase tracking-[0.15em] mb-6">Popular Routes</h4>
            <ul className="space-y-3 font-body">
              <li className="text-sm text-secondary-foreground/60 dark:text-white/50">Mumbai → Shirdi</li>
              <li className="text-sm text-secondary-foreground/60 dark:text-white/50">Delhi → Agra (Taj Mahal)</li>
              <li className="text-sm text-secondary-foreground/60 dark:text-white/50">Chennai → Rameswaram</li>
              <li className="text-sm text-secondary-foreground/60 dark:text-white/50">Mumbai → Pune</li>
              <li className="text-sm text-secondary-foreground/60 dark:text-white/50">Delhi → Varanasi</li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-body font-semibold text-secondary-foreground dark:text-white uppercase tracking-[0.15em] mb-6">Contact Us</h4>
            <ul className="space-y-4 font-body">
              <li className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-secondary-foreground/90 dark:text-white/80">+91 1800 123 4567</p>
                  <p className="text-xs text-secondary-foreground/50 dark:text-white/40">24/7 Support</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-secondary-foreground/90 dark:text-white/80">support@cabgenie.com</p>
                  <p className="text-xs text-secondary-foreground/50 dark:text-white/40">Email us anytime</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-secondary-foreground/90 dark:text-white/80">Mumbai, Maharashtra</p>
                  <p className="text-xs text-secondary-foreground/50 dark:text-white/40">Headquarters</p>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-secondary-foreground/10 dark:border-white/10 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-secondary-foreground/50 dark:text-white/40 font-body">
            © {new Date().getFullYear()} CABGENIE. All rights reserved. Made with ❤️ in India.
          </p>
          <div className="flex items-center gap-6 text-xs text-secondary-foreground/50 dark:text-white/40 font-body">
            <span className="hover:text-secondary-foreground/80 dark:hover:text-white/60 cursor-pointer transition-colors">Privacy Policy</span>
            <span className="hover:text-secondary-foreground/80 dark:hover:text-white/60 cursor-pointer transition-colors">Terms of Service</span>
            <span className="hover:text-secondary-foreground/80 dark:hover:text-white/60 cursor-pointer transition-colors">Refund Policy</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
