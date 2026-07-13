import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Calendar, Hourglass, CreditCard, X, ChevronDown } from 'lucide-react';
import { useAppMode } from '../../contexts/AppModeContext';

interface PickupSchedulerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (time: string) => void;
}

export const PickupSchedulerModal: React.FC<PickupSchedulerModalProps> = ({ isOpen, onClose, onConfirm }) => {
  const { mode } = useAppMode();
  const [activeTab, setActiveTab] = useState<'today' | 'schedule'>('today');

  return (
    <AnimatePresence>
      {isOpen && (
        <>
           {/* Invisible Backdrop for clickaway */}
           <div className="fixed inset-0 z-[50]" onClick={onClose} />
           
           <motion.div initial={{opacity:0, scale:0.95, y:10}} animate={{opacity:1, scale:1, y:0}} exit={{opacity:0, scale:0.95, y:10}} transition={{duration: 0.15}} className={`absolute top-full mt-3 left-0 z-[60] w-[360px] max-w-[calc(100vw-32px)] overflow-hidden rounded-3xl border shadow-2xl p-5 ${mode === 'ai' ? 'bg-[#18181A] border-white/10 text-white' : 'bg-card border-border text-foreground'}`}>
             
             <div className="flex items-center justify-between mb-5">
                <h2 className="text-[20px] font-display font-semibold leading-tight pr-4">When do you want to be picked up?</h2>
                <button type="button" onClick={onClose} className="text-[14px] font-semibold hover:opacity-70 whitespace-nowrap">Clear</button>
             </div>

             <div className={`p-1 mb-5 rounded-xl grid grid-cols-2 gap-1 ${mode === 'ai' ? 'bg-[#222224]' : 'bg-muted/50'}`}>
                <button type="button" onClick={() => setActiveTab('today')} className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'today' ? (mode === 'ai' ? 'bg-[#333336] shadow-sm' : 'bg-background shadow-sm') : 'opacity-60'}`}>Today</button>
                <button type="button" onClick={() => setActiveTab('schedule')} className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'schedule' ? (mode === 'ai' ? 'bg-[#333336] shadow-sm' : 'bg-background shadow-sm') : 'opacity-60'}`}>Schedule</button>
             </div>

             <div className={`p-4 rounded-xl flex items-center justify-between mb-6 cursor-pointer border transition-all ${mode === 'ai' ? 'bg-[#222224] border-white/5 hover:border-white/20' : 'bg-muted/50 border-transparent hover:border-primary/30'}`}>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 opacity-80" />
                  <span className="font-medium text-[15px]">12:35 AM</span>
                </div>
                <ChevronDown className="h-5 w-5 opacity-80" />
             </div>

             <div className="space-y-4 mb-6 px-1">
               <div className="flex items-start gap-4">
                 <Calendar className="h-5 w-5 opacity-70 shrink-0 mt-0.5" />
                 <p className="text-[14px] opacity-70 leading-snug">Choose your pickup time up to 30 days in advance</p>
               </div>
               <div className="h-px w-full bg-border opacity-50" />
               <div className="flex items-start gap-4">
                 <Hourglass className="h-5 w-5 opacity-70 shrink-0 mt-0.5" />
                 <p className="text-[14px] opacity-70 leading-snug">Extra wait time included to meet your ride</p>
               </div>
               <div className="h-px w-full bg-border opacity-50" />
               <div className="flex items-start gap-4">
                 <CreditCard className="h-5 w-5 opacity-70 shrink-0 mt-0.5" />
                 <p className="text-[14px] opacity-70 leading-snug">Cancel at no charge up to 60 minutes in advance</p>
               </div>
             </div>

             <div className="mb-5 px-1">
                <a href="#" className="text-[13px] underline cursor-pointer opacity-70 hover:opacity-100">See terms</a>
             </div>

             <button type="button" onClick={() => { onConfirm('Today, 12:35 AM'); onClose(); }} className="w-full bg-[#FFB01A] hover:bg-[#FFB01A]/90 text-white font-bold py-3.5 rounded-xl text-[16px] transition-colors shadow-sm">
               Next
             </button>

           </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
