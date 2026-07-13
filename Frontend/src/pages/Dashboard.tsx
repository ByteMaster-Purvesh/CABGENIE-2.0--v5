import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useBooking } from '../contexts/BookingContext';
import { Link } from 'react-router-dom';
import { MapPin, Clock, CreditCard, Star, Car, Calendar } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { bookings } = useBooking();
  const recentBookings = bookings?.slice(-10).reverse() || [];
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'wallet'>('overview');

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const stats = [
    { label: 'Total Rides', value: ((user as unknown) as { stats?: { totalRides?: number } })?.stats?.totalRides || 0, icon: Car, color: 'text-primary-600' },
    { label: 'Wallet Balance', value: `₹${user?.wallet?.balance || 0}`, icon: CreditCard, color: 'text-green-600' },
    { label: 'Avg Rating', value: ((user as unknown) as { stats?: { averageRating?: string } })?.stats?.averageRating || '4.5★', icon: Star, color: 'text-yellow-600' },
    { label: 'Member Since', value: new Date(((user as unknown) as { createdAt?: number })?.createdAt || Date.now()).getFullYear(), icon: Calendar, color: 'text-secondary-600' },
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

            {/* Recent Bookings */}
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-lg font-semibold text-card-foreground mb-4">Recent Bookings</h3>
              {recentBookings.length > 0 ? (
                <div className="space-y-3">
                  {recentBookings.slice(0, 3).map((booking: { pickupLocation?: { address?: string }, destination?: { address?: string }, fare?: { totalFare?: number } }, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-5 w-5 text-primary-500" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{booking.pickupLocation?.address} → {booking.destination?.address}</p>
                          <p className="text-xs text-muted-foreground">{new Date().toLocaleDateString()}</p>
                        </div>
                      </div>
                      <span className="text-sm font-medium text-foreground">₹{booking.fare?.totalFare}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Car className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground mb-4">No recent bookings found</p>
                  <Link to="/booking" className="inline-block bg-primary-600 hover:bg-primary-700 text-primary-foreground px-6 py-2 rounded-lg transition-colors">
                    Book Your First Ride
                  </Link>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Link to="/booking" className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
                <Car className="h-8 w-8 text-primary-500 mb-3" />
                <h4 className="font-semibold text-card-foreground">Book a Ride</h4>
                <p className="text-sm text-muted-foreground">Find the best cab for your journey</p>
              </Link>
              <div className="bg-card border border-border rounded-xl p-6">
                <CreditCard className="h-8 w-8 text-green-500 mb-3" />
                <h4 className="font-semibold text-card-foreground">Wallet</h4>
                <p className="text-sm text-muted-foreground">Manage your payments and balance</p>
              </div>
              <Link to="/profile" className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
                <Clock className="h-8 w-8 text-secondary-500 mb-3" />
                <h4 className="font-semibold text-card-foreground">Profile Settings</h4>
                <p className="text-sm text-muted-foreground">Update your personal information</p>
              </Link>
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
                <Link to="/booking" className="inline-block bg-primary-600 hover:bg-primary-700 text-primary-foreground px-6 py-2 rounded-lg transition-colors">
                  Book Your First Ride
                </Link>
              </div>
            )}
          </div>
        )}

        {activeTab === 'wallet' && (
          <div className="space-y-6">
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-lg font-semibold text-card-foreground mb-2">Wallet Balance</h3>
              <p className="text-4xl font-bold text-primary-600">₹{user?.wallet?.balance || 0}</p>
              <button className="mt-4 bg-primary-600 hover:bg-primary-700 text-primary-foreground px-6 py-2 rounded-lg transition-colors">
                Add Money
              </button>
            </div>

            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-lg font-semibold text-card-foreground mb-4">Recent Transactions</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-foreground">Ride Payment</p>
                    <p className="text-xs text-muted-foreground">Today, 2:30 PM</p>
                  </div>
                  <span className="text-sm font-medium text-destructive">-₹250</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-foreground">Wallet Recharge</p>
                    <p className="text-xs text-muted-foreground">Yesterday, 10:15 AM</p>
                  </div>
                  <span className="text-sm font-medium text-green-600">+₹1000</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
