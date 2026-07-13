import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette, Check, Sparkles } from 'lucide-react';
import { useTheme, ThemeName } from '../contexts/ThemeContext';

const ThemeSwitcher: React.FC = () => {
  const { theme, setTheme, themes } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const themeColors: Record<ThemeName, string> = {
    'ocean-breeze': 'from-sky-400 to-blue-600',
    'royal-purple': 'from-purple-500 to-amber-500',
    'midnight-dark': 'from-slate-700 to-slate-900',
  };

  return (
    <div ref={ref} className="relative">
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-full bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground transition-colors"
        aria-label="Switch theme"
      >
        <Palette className="h-5 w-5" />
        <motion.span
          className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-secondary"
          animate={{ scale: [1, 1.3, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
        />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute right-0 mt-3 w-72 bg-card border border-border rounded-2xl shadow-2xl overflow-hidden z-50"
          >
            <div className="p-4 border-b border-border bg-muted/50">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-secondary" />
                <span className="text-sm font-semibold text-card-foreground">Premium Themes</span>
              </div>
            </div>
            <div className="p-2 space-y-1">
              {themes.map((t) => (
                <motion.button
                  key={t.name}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { setTheme(t.name); setOpen(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors ${
                    theme === t.name ? 'bg-primary/10 ring-1 ring-primary/30' : 'hover:bg-muted'
                  }`}
                >
                  <div className={`h-10 w-10 rounded-lg bg-gradient-to-br ${themeColors[t.name]} flex items-center justify-center text-lg shadow-md`}>
                    {t.icon}
                  </div>
                  <div className="flex-1 text-left">
                    <div className="text-sm font-medium text-card-foreground">{t.label}</div>
                    <div className="text-xs text-muted-foreground">{t.description}</div>
                  </div>
                  {theme === t.name && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="h-6 w-6 rounded-full bg-primary flex items-center justify-center"
                    >
                      <Check className="h-3.5 w-3.5 text-primary-foreground" />
                    </motion.div>
                  )}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ThemeSwitcher;
