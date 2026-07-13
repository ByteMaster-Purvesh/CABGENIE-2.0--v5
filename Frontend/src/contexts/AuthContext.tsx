import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

interface User {
  id: string;
  email: string;
  role: 'passenger' | 'provider' | 'admin';
  isGuest?: boolean;
  profile: {
    firstName: string;
    lastName: string;
    phone: string;
    address?: string;
  };
  wallet: {
    balance: number;
  };
  savedPlaces?: {
    home?: string;
    work?: string;
    favorite?: string;
    [key: string]: string | undefined;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string, selectedRole?: 'passenger' | 'provider' | 'admin') => Promise<void>;
  loginWithGoogle: (credential: string, selectedRole?: 'passenger' | 'provider' | 'admin') => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  loginAsGuest: () => void;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  requestLocationPermission: () => Promise<GeolocationPosition | null>;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: 'passenger' | 'provider' | 'admin';
  address: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const GUEST_USER: User = {
  id: 'guest-001',
  email: 'guest@cabgenie.com',
  role: 'passenger',
  isGuest: true,
  profile: {
    firstName: 'Guest',
    lastName: 'User',
    phone: '',
  },
  wallet: {
    balance: 0,
  },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(sessionStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState(true);

  // Axios Interceptor for server disconnect or 401
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 || error.code === 'ERR_NETWORK') {
          setToken(null);
          setUser(null);
          sessionStorage.removeItem('token');
          sessionStorage.removeItem('user');
          delete axios.defaults.headers.common['Authorization'];
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, []);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  useEffect(() => {
    const storedToken = sessionStorage.getItem('token');
    const storedUser = sessionStorage.getItem('user');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
      } catch (error) {
        console.error('Error parsing stored user data:', error);
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string, selectedRole?: 'passenger' | 'provider' | 'admin') => {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/login`, { email, password, role: selectedRole });
      const { token: newToken, user: userData } = response.data;
      setToken(newToken);
      setUser(userData);
      sessionStorage.setItem('token', newToken);
      sessionStorage.setItem('user', JSON.stringify(userData));
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const loginWithGoogle = async (credential: string, selectedRole?: 'passenger' | 'provider' | 'admin') => {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/google`, { credential, role: selectedRole });
      const { token: newToken, user: userData } = response.data;
      setToken(newToken);
      setUser(userData);
      sessionStorage.setItem('token', newToken);
      sessionStorage.setItem('user', JSON.stringify(userData));
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    } catch (error) {
      console.error('Google login failed:', error);
      throw error;
    }
  };

  const register = async (userData: RegisterData) => {
    try {
      const payload = {
        username: `${userData.firstName} ${userData.lastName}`.trim(),
        email: userData.email,
        password: userData.password,
        role: userData.role,
        phoneNumber: userData.phone
      };
      const response = await axios.post(`${API_BASE_URL}/auth/signin`, payload);
      const { token: newToken, user: newUser } = response.data;
      setToken(newToken);
      setUser(newUser);
      sessionStorage.setItem('token', newToken);
      sessionStorage.setItem('user', JSON.stringify(newUser));
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  };

  const loginAsGuest = () => {
    setUser(GUEST_USER);
    setToken('guest-token');
    sessionStorage.setItem('token', 'guest-token');
    sessionStorage.setItem('user', JSON.stringify(GUEST_USER));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
  };

  const requestLocationPermission = async (): Promise<GeolocationPosition | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) { resolve(null); return; }
      navigator.permissions.query({ name: 'geolocation' }).then((ps) => {
        if (ps.state === 'granted' || ps.state === 'prompt') {
          navigator.geolocation.getCurrentPosition((p) => resolve(p), () => resolve(null), { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 });
        } else { resolve(null); }
      }).catch(() => {
        navigator.geolocation.getCurrentPosition((p) => resolve(p), () => resolve(null), { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 });
      });
    });
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      sessionStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, loginWithGoogle, register, loginAsGuest, logout, updateUser, requestLocationPermission }}>
      {children}
    </AuthContext.Provider>
  );
};
