import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import { MapPin, Clock, CreditCard, Star, Car, Calendar, Home, Briefcase, Heart, Edit3, Check, X } from 'lucide-react';
import axios from 'axios';

interface Transaction {
  type: string;
  description: string;
  amount: number;
  status?: string;
  createdAt: string | Date;
  [key: string]: unknown;
}

interface Booking {
  [key: string]: unknown;
}
const Dashboard: React.FC = () => {
  const { user, updateUser } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'wallet'>('overview');
  const [bookingsList, setBookingsList] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [walletBalance, setWalletBalance] = useState<number>(user?.wallet?.balance || 0);
  const [promoCode, setPromoCode] = useState<string>('');
  const [customAmount, setCustomAmount] = useState<string>('');
  const [txFilter, setTxFilter] = useState<'all' | 'credits' | 'rides'>('all');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [editingPlace, setEditingPlace] = useState<'home' | 'work' | 'favorite' | null>(null);
  const [editPlaceValue, setEditPlaceValue] = useState('');

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

  useEffect(() => {
    if (user?.id) {
      axios.get(`${API_BASE_URL}/bookings/user/${user.id}`).then(res => {
        if (res.data?.bookings) setBookingsList(res.data.bookings);
      }).catch(err => console.error("Failed to fetch bookings", err));

      axios.get(`${API_BASE_URL}/wallet/${user.id}`).then(res => {
        if (res.data?.wallet) {
          setWalletBalance(res.data.wallet.balance);
          updateUser({ wallet: res.data.wallet });
        }
        if (res.data?.transactions) {
          setTransactions(res.data.transactions);
        }
      }).catch(err => console.error("Failed to fetch wallet", err));
    }
  }, [user?.id, API_BASE_URL, updateUser]);

  const recentBookings = bookingsList.slice(0, 10);

  const startEditingPlace = (e: React.MouseEvent, type: 'home' | 'work' | 'favorite') => {
    e.preventDefault();
    setEditingPlace(type);
    
    let defaultVal = user?.savedPlaces?.[type] || '';
    if (type === 'home' && !defaultVal) {
      defaultVal = user?.profile?.address || '';
    }
    
    setEditPlaceValue(defaultVal);
  };

  const cancelEditingPlace = (e: React.MouseEvent) => {
    e.preventDefault();
    setEditingPlace(null);
  };

  const saveEditingPlace = async (e?: React.MouseEvent | React.KeyboardEvent, type?: 'home' | 'work' | 'favorite') => {
    if (e) e.preventDefault();
    const placeType = type || editingPlace;
    if (!placeType) return;

    try {
      const response = await axios.post(`${import.meta.env.VITE_BASE_URL}/users/saved-places`, {
        placeType: placeType,
        address: editPlaceValue
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (updateUser) {
        updateUser({ ...user, savedPlaces: response.data.savedPlaces });
      }
      setEditingPlace(null);
    } catch (error) {
      console.error(error);
      alert('Failed to update saved place');
    }
  };

  const handleAddMoney = async (presetAmount?: number) => {
    let amount = presetAmount;
    if (!amount) {
      if (!customAmount) return alert("Please enter an amount");
      amount = Number(customAmount);
    }
    
    if (!amount || amount <= 0 || isNaN(amount)) return alert("Invalid amount");

    try {
      const orderRes = await axios.post(`${API_BASE_URL}/wallet/create-order`, { amount });
      const order = orderRes.data.order;

      const options = {
        key: 'rzp_test_T4HFg5EzkFWX4a', // Razorpay test key
        amount: order.amount,
        currency: order.currency,
        name: "CABGENIE Wallet",
        description: "Add money to wallet",
        order_id: order.id,
        handler: async function (response: { razorpay_order_id: string, razorpay_payment_id: string, razorpay_signature: string }) {
          try {
            const verifyRes = await axios.post(`${API_BASE_URL}/wallet/verify-payment`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              userId: user?.id,
              amount: amount
            });
            
            if (verifyRes.data.success) {
              setWalletBalance(verifyRes.data.wallet.balance);
              updateUser({ wallet: verifyRes.data.wallet });
              setTransactions([verifyRes.data.transaction, ...transactions]);
              alert("Payment successful! Wallet balance updated.");
            }
          } catch (err) {
            console.error("Payment verification failed", err);
            alert("Payment verification failed");
          }
        },
        prefill: {
          name: user?.profile?.firstName + ' ' + user?.profile?.lastName,
          email: user?.email,
          contact: user?.profile?.phone
        },
        theme: {
          color: "#ea580c"
        }
      };
      
      const rzp = new (window as unknown as { Razorpay: new (options: unknown) => { open: () => void } }).Razorpay(options);
      rzp.open();

    } catch (error) {
      console.error("Error initiating payment", error);
      alert("Failed to initiate payment");
    }
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return alert("Please enter a promo code");
    setIsApplyingPromo(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/wallet/apply-promo`, {
        userId: user?.id,
        code: promoCode
      });
      if (res.data.success) {
        setWalletBalance(res.data.wallet.balance);
        updateUser({ wallet: res.data.wallet });
        setTransactions([res.data.transaction, ...transactions]);
        alert(res.data.message);
        setPromoCode('');
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      alert(err.response?.data?.message || "Failed to apply promo code");
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const stats = [
    { label: 'Total Rides', value: ((user as unknown) as { stats?: { totalRides?: number } })?.stats?.totalRides || 0, icon: Car, color: 'text-primary' },
    { label: 'Wallet Balance', value: `₹${walletBalance}`, icon: CreditCard, color: 'text-green-600' },
    { label: 'Avg Rating', value: ((user as unknown) as { stats?: { averageRating?: string } })?.stats?.averageRating || '4.5★', icon: Star, color: 'text-yellow-600' },
    { label: 'Member Since', value: new Date(((user as unknown) as { createdAt?: number })?.createdAt || Date.now()).getFullYear(), icon: Calendar, color: 'text-secondary' },
  ];

  return (
    <div className="min-h-screen bg-muted pt-28 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            {getGreeting()}, {user?.profile?.firstName || 'User'}!
          </h1>
          <p className="text-muted-foreground mt-1">Here's your ride summary</p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-8 bg-card rounded-lg p-1 border border-border w-fit">
          {(['overview', 'bookings', 'wallet'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all capitalize ${
                activeTab === tab 
                  ? 'bg-primary text-primary-foreground shadow-md' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <div key={index} className="bg-card border border-border rounded-xl p-6">
                    <div className="flex items-center space-x-3">
                      <Icon className={`h-8 w-8 ${stat.color}`} />
                      <div>
                        <p className="text-sm text-muted-foreground">{stat.label}</p>
                        <p className="text-2xl font-bold text-card-foreground">{stat.value}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Booking & Promos */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* AI Concierge Quick Input */}
              <div className="lg:col-span-2 bg-gradient-to-r from-card to-card/50 border border-border rounded-2xl p-8 relative overflow-hidden">
                <div className="absolute right-0 top-0 w-64 h-full bg-primary/5 blur-3xl rounded-full transform translate-x-1/2"></div>
                <div className="relative z-10">
                  <h3 className="text-2xl font-bold text-foreground mb-2">Where to, {user?.profile?.firstName || 'User'}?</h3>
                  <p className="text-muted-foreground mb-6">Ask your AI Concierge to arrange your next ride</p>
                  
                  <div className="flex gap-3 bg-background p-2 rounded-xl border border-border/50 shadow-sm focus-within:ring-2 focus-within:ring-primary/20 transition-shadow">
                    <div className="flex items-center justify-center pl-3">
                      <MapPin className="text-primary w-5 h-5" />
                    </div>
                    <input 
                      type="text" 
                      placeholder="e.g., 'Book a premium cab to Airport for 5 PM'" 
                      className="w-full bg-transparent border-none focus:outline-none text-foreground py-2"
                    />
                    <Link to="/booking" className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2.5 rounded-lg font-medium transition-colors whitespace-nowrap">
                      Ask AI
                    </Link>
                  </div>
                  
                  <div className="flex gap-2 mt-4">
                    {['Home', 'Office', 'Airport'].map((place) => (
                      <Link key={place} to="/booking" className="text-xs font-medium bg-muted hover:bg-muted/80 text-foreground px-4 py-1.5 rounded-full transition-colors border border-border/50">
                        {place}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {/* Promotional Banner */}
              <div className="bg-gradient-to-br from-secondary/80 to-secondary rounded-2xl p-6 border border-secondary/20 flex flex-col justify-between relative overflow-hidden text-secondary-foreground shadow-lg hover:shadow-xl transition-shadow">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                <div className="relative z-10">
                  <div className="bg-white/20 w-fit px-3 py-1 rounded-full text-xs font-bold tracking-wider mb-4 border border-white/10">
                    SPECIAL OFFER
                  </div>
                  <h3 className="text-xl font-bold mb-2 text-white">Get ₹500 in Wallet!</h3>
                  <p className="text-sm opacity-90 mb-6 leading-relaxed text-white">
                    Use code <span className="font-mono bg-black/20 px-2 py-0.5 rounded text-white tracking-widest font-bold">WELCOME500</span> on your first top-up.
                  </p>
                </div>
                <button 
                  onClick={() => setActiveTab('wallet')}
                  className="w-full bg-white text-secondary hover:bg-white/90 font-bold py-3 rounded-xl transition-colors shadow-sm"
                >
                  Claim Now
                </button>
              </div>
            </div>

            {/* Quick Destinations */}
            <h3 className="text-xl font-bold text-foreground mt-8 mb-4">Saved Places</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Home */}
              <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-between hover:shadow-md transition-all hover:border-primary/50 group relative">
                <Link to={editingPlace === 'home' ? '#' : `/booking?dest=${encodeURIComponent(user?.savedPlaces?.home || user?.profile?.address || 'home')}`} className="flex items-center space-x-4 overflow-hidden flex-1 cursor-pointer" onClick={(e) => editingPlace === 'home' && e.preventDefault()}>
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors shrink-0">
                    <Home className="w-6 h-6" />
                  </div>
                  <div className="pr-12 overflow-hidden w-full">
                    <h4 className="font-semibold text-card-foreground">Home</h4>
                    {editingPlace === 'home' ? (
                      <input 
                        type="text"
                        autoFocus
                        value={editPlaceValue}
                        onChange={(e) => setEditPlaceValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveEditingPlace(e, 'home')}
                        className="w-full bg-transparent border-b border-primary focus:outline-none text-sm text-foreground py-1 mt-1"
                        placeholder="Enter home address"
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground truncate" title={user?.savedPlaces?.home || user?.profile?.address || 'Add home address'}>{user?.savedPlaces?.home || user?.profile?.address || 'Add home address'}</p>
                    )}
                  </div>
                </Link>
                {editingPlace === 'home' ? (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 flex space-x-1">
                    <button onClick={(e) => saveEditingPlace(e, 'home')} className="p-1.5 text-green-500 hover:text-green-600 transition-colors bg-card border border-border rounded-full shadow-sm hover:shadow-md">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={cancelEditingPlace} className="p-1.5 text-red-500 hover:text-red-600 transition-colors bg-card border border-border rounded-full shadow-sm hover:shadow-md">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button onClick={(e) => startEditingPlace(e, 'home')} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-primary transition-colors bg-card border border-transparent hover:border-border rounded-full shadow-sm hover:shadow-md opacity-0 group-hover:opacity-100">
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}
              </div>
              
              {/* Work */}
              <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-between hover:shadow-md transition-all hover:border-primary/50 group relative">
                <Link to={editingPlace === 'work' ? '#' : `/booking?dest=${encodeURIComponent(user?.savedPlaces?.work || 'work')}`} className="flex items-center space-x-4 overflow-hidden flex-1 cursor-pointer" onClick={(e) => editingPlace === 'work' && e.preventDefault()}>
                  <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center text-secondary group-hover:bg-secondary group-hover:text-secondary-foreground transition-colors shrink-0">
                    <Briefcase className="w-6 h-6" />
                  </div>
                  <div className="pr-12 overflow-hidden w-full">
                    <h4 className="font-semibold text-card-foreground">Work</h4>
                    {editingPlace === 'work' ? (
                      <input 
                        type="text"
                        autoFocus
                        value={editPlaceValue}
                        onChange={(e) => setEditPlaceValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveEditingPlace(e, 'work')}
                        className="w-full bg-transparent border-b border-primary focus:outline-none text-sm text-foreground py-1 mt-1"
                        placeholder="Enter office address"
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground truncate" title={user?.savedPlaces?.work || 'Add office address'}>{user?.savedPlaces?.work || 'Add office address'}</p>
                    )}
                  </div>
                </Link>
                {editingPlace === 'work' ? (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 flex space-x-1">
                    <button onClick={(e) => saveEditingPlace(e, 'work')} className="p-1.5 text-green-500 hover:text-green-600 transition-colors bg-card border border-border rounded-full shadow-sm hover:shadow-md">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={cancelEditingPlace} className="p-1.5 text-red-500 hover:text-red-600 transition-colors bg-card border border-border rounded-full shadow-sm hover:shadow-md">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button onClick={(e) => startEditingPlace(e, 'work')} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-primary transition-colors bg-card border border-transparent hover:border-border rounded-full shadow-sm hover:shadow-md opacity-0 group-hover:opacity-100">
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Favorite Place */}
              <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-between hover:shadow-md transition-all hover:border-primary/50 group relative">
                <Link to={editingPlace === 'favorite' ? '#' : `/booking?dest=${encodeURIComponent(user?.savedPlaces?.favorite || 'saved')}`} className="flex items-center space-x-4 overflow-hidden flex-1 cursor-pointer" onClick={(e) => editingPlace === 'favorite' && e.preventDefault()}>
                  <div className="w-12 h-12 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition-colors shrink-0">
                    <Heart className="w-6 h-6" />
                  </div>
                  <div className="pr-12 overflow-hidden w-full">
                    <h4 className="font-semibold text-card-foreground">Favorite Place</h4>
                    {editingPlace === 'favorite' ? (
                      <input 
                        type="text"
                        autoFocus
                        value={editPlaceValue}
                        onChange={(e) => setEditPlaceValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveEditingPlace(e, 'favorite')}
                        className="w-full bg-transparent border-b border-primary focus:outline-none text-sm text-foreground py-1 mt-1"
                        placeholder="Enter favorite place"
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground truncate" title={user?.savedPlaces?.favorite || 'View your favorite spots'}>{user?.savedPlaces?.favorite || 'View your favorite spots'}</p>
                    )}
                  </div>
                </Link>
                {editingPlace === 'favorite' ? (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 flex space-x-1">
                    <button onClick={(e) => saveEditingPlace(e, 'favorite')} className="p-1.5 text-green-500 hover:text-green-600 transition-colors bg-card border border-border rounded-full shadow-sm hover:shadow-md">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={cancelEditingPlace} className="p-1.5 text-red-500 hover:text-red-600 transition-colors bg-card border border-border rounded-full shadow-sm hover:shadow-md">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button onClick={(e) => startEditingPlace(e, 'favorite')} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-primary transition-colors bg-card border border-transparent hover:border-border rounded-full shadow-sm hover:shadow-md opacity-0 group-hover:opacity-100">
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-lg font-semibold text-card-foreground mb-4">My Bookings</h3>
            {recentBookings.length > 0 ? (
              <div className="space-y-4">
                {recentBookings.map((booking: { pickupLocation?: { address?: string }, destination?: { address?: string }, vehicleType?: string, fare?: { totalFare?: number }, estimatedDistance?: number, estimatedDuration?: number }, index: number) => (
                  <div key={index} className="border border-border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-foreground">{booking.pickupLocation?.address} → {booking.destination?.address}</h4>
                      <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full">Completed</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-muted-foreground">
                      <div><span className="font-medium">Cab:</span> {booking.vehicleType}</div>
                      <div><span className="font-medium">Fare:</span> ₹{booking.fare?.totalFare}</div>
                      <div><span className="font-medium">Distance:</span> {booking.estimatedDistance} km</div>
                      <div><span className="font-medium">Duration:</span> {booking.estimatedDuration} min</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Car className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground mb-4">No bookings found</p>
                <Link to="/booking" className="inline-block bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2 rounded-lg transition-colors">
                  Book Your First Ride
                </Link>
              </div>
            )}
          </div>
        )}

        {activeTab === 'wallet' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Virtual Wallet Card */}
              <div className="lg:col-span-2 bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-8 text-primary-foreground shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
                <div className="relative z-10 flex flex-col h-full justify-between">
                  <div className="flex justify-between items-center mb-12">
                    <h3 className="text-xl font-medium opacity-90 tracking-wide">CABGENIE Wallet</h3>
                    <CreditCard className="h-8 w-8 opacity-90" />
                  </div>
                  <div>
                    <p className="text-sm opacity-80 mb-1 font-medium">Available Balance</p>
                    <p className="text-5xl font-bold tracking-tight">₹{walletBalance.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Add Money & Promo */}
              <div className="bg-card border border-border rounded-2xl p-6 flex flex-col justify-between space-y-6">
                <div>
                  <h4 className="font-semibold text-foreground mb-4">Quick Add</h4>
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[500, 1000, 2000].map(amt => (
                      <button 
                        key={amt}
                        onClick={() => handleAddMoney(amt)}
                        className="py-2 border border-border rounded-lg text-sm font-medium text-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-all"
                      >
                        +₹{amt}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">₹</span>
                      <input 
                        type="number"
                        min="1"
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        placeholder="Enter Amount" 
                        className="w-full bg-muted border border-border rounded-lg pl-8 pr-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
                      />
                    </div>
                    <button 
                      onClick={() => handleAddMoney()}
                      className="px-6 py-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-lg transition-colors shadow-sm whitespace-nowrap"
                    >
                      Add Money
                    </button>
                  </div>
                </div>
                
                <div className="pt-5 border-t border-border">
                  <h4 className="font-semibold text-foreground mb-3 text-sm uppercase tracking-wider">Apply Promo Code</h4>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      placeholder="ENTER CODE" 
                      className="flex-1 bg-muted border border-border rounded-lg px-4 py-2 text-sm uppercase font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
                    />
                    <button 
                      onClick={handleApplyPromo}
                      disabled={isApplyingPromo}
                      className="px-5 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/90 text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
                    >
                      {isApplyingPromo ? '...' : 'Apply'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Transactions */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h3 className="text-xl font-semibold text-foreground">Transaction History</h3>
                <div className="flex bg-muted p-1 rounded-lg">
                  {(['all', 'credits', 'rides'] as const).map(filter => (
                    <button
                      key={filter}
                      onClick={() => setTxFilter(filter)}
                      className={`px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-colors ${
                        txFilter === filter ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="space-y-4">
                {transactions.length > 0 ? (
                  transactions
                    .filter(tx => txFilter === 'all' || (txFilter === 'credits' && tx.type === 'credit') || (txFilter === 'rides' && tx.type === 'debit'))
                    .length > 0 ? (
                    transactions
                      .filter(tx => txFilter === 'all' || (txFilter === 'credits' && tx.type === 'credit') || (txFilter === 'rides' && tx.type === 'debit'))
                      .map((tx: Transaction, index: number) => (
                      <div key={index} className="flex items-center justify-between p-4 bg-muted/40 rounded-xl hover:bg-muted/80 transition-colors border border-border/50">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${tx.type === 'credit' ? 'bg-green-100 text-green-600 dark:bg-green-900/30' : 'bg-red-100 text-red-600 dark:bg-red-900/30'}`}>
                            {tx.type === 'credit' ? <CreditCard className="w-5 h-5" /> : <Car className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">{tx.description}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{new Date(tx.createdAt).toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold text-lg ${tx.type === 'credit' ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}>
                            {tx.type === 'credit' ? '+' : '-'}₹{tx.amount}
                          </p>
                          <p className="text-xs text-muted-foreground capitalize mt-0.5">{tx.status || 'Completed'}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-10">
                      <p className="text-muted-foreground">No transactions found for this filter.</p>
                    </div>
                  )
                ) : (
                  <div className="text-center py-12">
                    <CreditCard className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                    <p className="text-muted-foreground">No recent transactions found.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
