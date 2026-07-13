import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { User, Mail, Phone, MapPin, Edit2, Save, X } from 'lucide-react';
import axios from 'axios';

interface ProfileData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  role: string;
}

const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [profileData, setProfileData] = useState<ProfileData>({
    firstName: '', lastName: '', email: '', phone: '', address: '', role: ''
  });

  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.profile?.firstName || '',
        lastName: user.profile?.lastName || '',
        email: user.email || '',
        phone: user.profile?.phone || '',
        address: user.profile?.address || '',
        role: user.role || ''
      });
    }
  }, [user]);

  const handleCancel = () => {
    if (user) {
      setProfileData({
        firstName: user.profile?.firstName || '',
        lastName: user.profile?.lastName || '',
        email: user.email || '',
        phone: user.profile?.phone || '',
        address: user.profile?.address || '',
        role: user.role || ''
      });
    }
    setIsEditing(false);
    setError('');
    setSuccess('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfileData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (!user) return;

    try {
      const response = await axios.put(`${import.meta.env.VITE_API_URL || '/api'}/users/profile`, {
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        phone: profileData.phone,
        address: profileData.address
      }, {
        withCredentials: true
      });

      const data = response.data;
      updateUser(data.user);
      setSuccess('Profile updated successfully!');
      setIsEditing(false);
    } catch {
      setError('Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted">
        <p className="text-muted-foreground">Please log in to view your profile.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted pt-28 pb-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-foreground">Profile</h1>
        </div>

        {error && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-lg text-sm mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm mb-6">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-card border border-border rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between mb-6 pb-6 border-b border-border">
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 bg-gradient-gold rounded-full flex items-center justify-center shadow-md text-white text-2xl font-bold">
                {(profileData.firstName?.[0] || profileData.email?.[0] || 'U').toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">
                  {profileData.firstName} {profileData.lastName}
                </h2>
                <p className="text-sm text-muted-foreground capitalize">{profileData.role}</p>
              </div>
            </div>
            
            {!isEditing && (
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); setIsEditing(true); }}
                className="flex items-center space-x-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
              >
                <Edit2 className="h-4 w-4" />
                <span>Edit</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-1">First Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <input
                  type="text" name="firstName" value={profileData.firstName} onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full pl-10 pr-3 py-2.5 border border-input rounded-lg bg-background text-foreground disabled:bg-muted disabled:text-muted-foreground"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-1">Last Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <input
                  type="text" name="lastName" value={profileData.lastName} onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full pl-10 pr-3 py-2.5 border border-input rounded-lg bg-background text-foreground disabled:bg-muted disabled:text-muted-foreground"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <input
                  type="email" name="email" value={profileData.email} disabled
                  className="w-full pl-10 pr-3 py-2.5 border border-input rounded-lg bg-muted text-muted-foreground"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <input
                  type="tel" name="phone" value={profileData.phone} onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full pl-10 pr-3 py-2.5 border border-input rounded-lg bg-background text-foreground disabled:bg-muted disabled:text-muted-foreground"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-card-foreground mb-1">Address</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <input
                  type="text" name="address" value={profileData.address} onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full pl-10 pr-3 py-2.5 border border-input rounded-lg bg-background text-foreground disabled:bg-muted disabled:text-muted-foreground"
                />
              </div>
            </div>
          </div>

          {isEditing && (
            <div className="flex justify-end space-x-4 pt-4 border-t border-border">
              <button type="button" onClick={handleCancel} className="flex items-center space-x-2 px-4 py-2 border border-border rounded-lg text-muted-foreground hover:bg-muted transition-colors">
                <X className="h-4 w-4" /><span>Cancel</span>
              </button>
              <button type="submit" disabled={loading} className="flex items-center space-x-2 bg-emerald hover:bg-emerald/90 text-white font-semibold px-6 py-2.5 rounded-xl transition-all shadow-md disabled:opacity-50">
                <Save className="h-4 w-4" /><span>{loading ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default Profile;
