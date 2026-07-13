import React, { useState } from 'react';
import { User, Car, Star, Navigation } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import RideTracker from './RideTracker';

interface DummyCab {
  id: string | number;
  provider: string;
  details: string;
  price: string;
  rating: string;
  lat?: number;
  lng?: number;
}

const dummyData: Record<string, DummyCab[]> = {
  bike: [
    { id: 1, provider: 'CabGenie Moto', details: 'Fast & Cheap', price: '₹45', rating: '4.8' },
    { id: 2, provider: 'Uber Moto', details: 'Quick pickup', price: '₹50', rating: '4.6' }
  ],
  mini: [
    { id: 3, provider: 'CabGenie Mini', details: 'AC Hatchback', price: '₹120', rating: '4.9' },
    { id: 4, provider: 'Ola Mini', details: 'Top Rated', price: '₹135', rating: '4.5' }
  ],
  suv: [
    { id: 5, provider: 'CabGenie SUV', details: '6 Seater', price: '₹350', rating: '4.9' },
    { id: 6, provider: 'Uber XL', details: 'Spacious', price: '₹380', rating: '4.7' }
  ],
  premium: [
    { id: 7, provider: 'CabGenie Lux', details: 'Luxury Sedan', price: '₹500', rating: '5.0' }
  ],
  sedan: [
    { id: 8, provider: 'CabGenie Sedan', details: 'Comfortable Ride', price: '₹180', rating: '4.8' },
    { id: 9, provider: 'Ola Prime', details: 'Free WiFi', price: '₹195', rating: '4.6' },
    { id: 10, provider: 'Uber Sedan', details: 'AC, 4 Seats', price: '₹190', rating: '4.7' }
  ],
  minibus: [
    { id: 11, provider: 'CabGenie Van', details: '12 Seater', price: '₹800', rating: '4.9' },
    { id: 12, provider: 'Traveler Pro', details: 'A/C Temp', price: '₹950', rating: '4.5' }
  ]
};

const CabDetailCard = ({ cab, onClick }: { cab: DummyCab, onClick: () => void }) => (
  <motion.div
    onClick={onClick}
    whileHover={{ scale: 1.02, y: -2 }}
    whileTap={{ scale: 0.98 }}
    transition={{ type: "spring", stiffness: 400, damping: 25 }}
    className="group border border-border/40 bg-card/60 hover:bg-card hover:border-primary/30 transition-colors duration-300 rounded-xl p-3 flex items-center justify-between w-full mb-3 shadow-sm hover:shadow-md cursor-pointer relative overflow-hidden"
  >
    <div className="flex flex-col relative z-10">
      <span className="text-sm font-bold text-foreground transition-colors">{cab.provider}</span>
      <span className="text-xs text-muted-foreground mt-0.5">{cab.details}</span>
      <div className="flex items-center gap-1 mt-1.5">
        <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
        <span className="text-[10px] font-bold text-foreground">{cab.rating}</span>
      </div>
    </div>

    <div className="flex flex-col items-end gap-2 relative z-10">
      <span className="text-base font-black text-foreground">{cab.price}</span>
      <div className="flex items-center gap-1.5 bg-background border border-border/50 px-2 py-1 rounded-md shadow-sm group-hover:border-primary/20 transition-colors">
        <User className="h-3 w-3 text-primary" />
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide group-hover:text-primary transition-colors">Driver</span>
      </div>
    </div>
  </motion.div>
);

const CategoryBox = ({ 
  title, 
  cabs, 
  iconPath, 
  price,
  eta,
  onSelectCab,
  searchResultCab
}: any) => (
  <div className="border border-border/40 rounded-3xl p-6 bg-card/40 flex flex-col items-center shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow duration-300">
    <div className="w-full flex items-center gap-4 mb-5 pl-2">
      <div className="h-20 w-20 flex items-center justify-center shrink-0 bg-white/5 rounded-xl border border-border/50 p-1">
        <img 
          src={iconPath} 
          alt={title} 
          className="w-[140%] h-[140%] object-contain drop-shadow-md mix-blend-multiply dark:mix-blend-normal transition-transform hover:scale-110" 
          onError={(e) => {
             (e.target as HTMLImageElement).src = 'https://maps.google.com/mapfiles/ms/icons/cabs.png';
          }}
        />
      </div>
      <div className="flex-1">
        <div className="text-xl text-foreground font-bold">{title}</div>
        <div className="text-sm text-muted-foreground font-semibold">{eta} dropoff</div>
      </div>
      <div className="flex flex-col items-end">
        <div className="text-2xl font-black text-foreground">{price}</div>
        <div className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Total Fare</div>
      </div>
    </div>
    
    <div className="w-full flex items-center gap-4 overflow-x-auto pb-4 snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      {cabs.map((cab: any) => (
         <div key={cab.id} className="snap-center shrink-0 w-[260px]">
           <CabDetailCard cab={cab} onClick={() => onSelectCab(cab, searchResultCab)} />
         </div>
      ))}
    </div>
  </div>
);

interface RecommendationsTreeProps {
  pickupLocation?: string;
  dropLocation?: string;
  pickupCoords?: { lat: number; lng: number };
  destCoords?: { lat: number; lng: number };
  nearbyCabs?: any[];
  searchResults?: any[];
  selectedCab?: any;
  onSelectCab?: (cab: any) => void;
  onBookRide?: (cab: any) => void;
  bookingStatus?: string;
}

const dummyDrivers: any[] = [
  { id: '1', provider: 'Rajesh Kumar', details: '5★ Driver', price: '₹45', rating: '4.8', lat: 19.9975, lng: 73.7898 },
  { id: '2', provider: 'Priya Sharma', details: 'Professional', price: '₹50', rating: '4.9', lat: 19.9975, lng: 73.7898 },
  { id: '3', provider: 'Amit Patel', details: 'Spacious', price: '₹120', rating: '4.7', lat: 19.9975, lng: 73.7898 }
];

const RecommendationsTree: React.FC<RecommendationsTreeProps> = ({ 
  pickupLocation = "Nashik Center", 
  dropLocation = "Mumbai Airport", 
  pickupCoords = { lat: 19.9975, lng: 73.7898 }, 
  destCoords = { lat: 19.0902, lng: 72.8628 },
  nearbyCabs,
  searchResults = [],
  onBookRide,
  bookingStatus
}) => {
  const [cabToConfirm, setCabToConfirm] = useState<{driver: DummyCab, searchResultCab: any} | null>(null);

  const handleSelectDriver = (driver: DummyCab, searchResultCab: any) => {
    setCabToConfirm({ driver, searchResultCab });
  };

  const getCabsForCategory = (category: string): DummyCab[] => {
    if (nearbyCabs && nearbyCabs.length > 0) {
      const filtered = nearbyCabs.filter((c: any) => c.category === category || c.type?.toLowerCase() === category);
      if (filtered.length > 0) {
        return filtered.map((c: any) => ({
          id: c.id,
          provider: c.provider || c.driverName || 'Driver',
          details: c.details || 'Available',
          price: c.price || 'Est.',
          rating: String(c.rating || '4.8'),
          lat: c.lat,
          lng: c.lng,
        }));
      }
    }
    return dummyData[category] || dummyData['sedan'] || [];
  };

  if (!searchResults || searchResults.length === 0) {
     return null;
  }

  return (
    <div className="w-full mx-auto mt-8 mb-20 font-sans relative">

      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-4 w-4 text-primary animate-pulse" />
            <span className="text-primary font-bold uppercase tracking-wider text-xs">Smart Suggestions</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground leading-tight tracking-tight">
            These are the recommendations.
          </h2>
        </div>
      </div>

      {/* Main Container */}
      <div className="relative">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           {searchResults.map((searchResultCab, index) => (
             <CategoryBox
                key={searchResultCab.id}
                title={searchResultCab.vehicleType.name}
                price={new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(searchResultCab.fare.totalFare)}
                eta={new Date(Date.now() + searchResultCab.durationHrs * 3600000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                cabs={getCabsForCategory(searchResultCab.vehicleType.id)}
                iconPath={`/vehicle_details/${searchResultCab.vehicleType.id === 'minibus' ? 'tempo' : (searchResultCab.vehicleType.id || 'mini')}1.png`}
                onSelectCab={handleSelectDriver}
                searchResultCab={searchResultCab}
             />
           ))}
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {cabToConfirm && (
          <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-border shadow-2xl rounded-2xl p-6 max-w-sm w-full"
            >
              <h3 className="text-xl font-bold text-foreground mb-4">Confirm Booking</h3>
              <p className="text-muted-foreground mb-6">
                Do you want to confirm this ride booking for <span className="font-bold text-foreground">{cabToConfirm.driver.provider}</span> in a <span className="font-bold">{cabToConfirm.searchResultCab.vehicleType.name}</span>?
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setCabToConfirm(null)}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-foreground bg-muted/50 hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (onBookRide) {
                       onBookRide(cabToConfirm.searchResultCab);
                    }
                    setCabToConfirm(null);
                  }}
                  disabled={bookingStatus === 'confirming'}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-background bg-primary hover:bg-primary/90 transition-colors"
                >
                  {bookingStatus === 'confirming' ? 'Confirming...' : 'Yes, Confirm'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RecommendationsTree;

function Sparkles(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </svg>
  )
}
