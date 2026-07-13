export interface RouteDestination {
  id: string;
  name: string;
  city: string;
  state: string;
  category: 'jyotirlinga' | 'char_dham' | 'shakti_peeth' | 'monument' | 'temple' | 'city' | 'pilgrimage';
  coordinates: { lat: number; lng: number };
  image?: string;
  description: string;
}

export interface RouteOption {
  from: string;
  fromCoords: { lat: number; lng: number };
  to: string;
  toCoords: { lat: number; lng: number };
  distanceKm: number;
  durationHrs: number;
  category: string;
  baseFare: number;
}

export const destinations: RouteDestination[] = [
  { id: 'somnath', name: 'Somnath Temple', city: 'Veraval', state: 'Gujarat', category: 'jyotirlinga', coordinates: { lat: 20.8880, lng: 70.4012 }, description: 'First among the 12 Jyotirlingas' },
  { id: 'mallikarjuna', name: 'Mallikarjuna Swamy', city: 'Srisailam', state: 'Andhra Pradesh', category: 'jyotirlinga', coordinates: { lat: 15.8525, lng: 78.8689 }, description: 'Located on Srisailam hill' },
  { id: 'mahakaleshwar', name: 'Mahakaleshwar', city: 'Ujjain', state: 'Madhya Pradesh', category: 'jyotirlinga', coordinates: { lat: 23.1828, lng: 75.7682 }, description: 'The Lord of Time' },
  { id: 'omkareshwar', name: 'Omkareshwar', city: 'Khandwa', state: 'Madhya Pradesh', category: 'jyotirlinga', coordinates: { lat: 22.2452, lng: 76.1512 }, description: 'Om-shaped island on Narmada' },
  { id: 'kedarnath', name: 'Kedarnath Temple', city: 'Kedarnath', state: 'Uttarakhand', category: 'jyotirlinga', coordinates: { lat: 30.7352, lng: 79.0669 }, description: 'Highest among the 12 Jyotirlingas' },
  { id: 'bhimashankar', name: 'Bhimashankar', city: 'Pune', state: 'Maharashtra', category: 'jyotirlinga', coordinates: { lat: 19.0728, lng: 73.5365 }, description: 'In the Sahyadri hills' },
  { id: 'kashi_vishwanath', name: 'Kashi Vishwanath', city: 'Varanasi', state: 'Uttar Pradesh', category: 'jyotirlinga', coordinates: { lat: 25.3109, lng: 83.0107 }, description: 'On the banks of Ganga in Varanasi' },
  { id: 'trimbakeshwar', name: 'Trimbakeshwar', city: 'Nashik', state: 'Maharashtra', category: 'jyotirlinga', coordinates: { lat: 19.9322, lng: 73.5305 }, description: 'Source of river Godavari' },
  { id: 'nageshwar', name: 'Nageshwar', city: 'Dwarka', state: 'Gujarat', category: 'jyotirlinga', coordinates: { lat: 22.3362, lng: 68.9750 }, description: 'Near Dwarka, first Jyotirlinga' },
  { id: 'rameshwaram', name: 'Ramanathaswamy', city: 'Rameswaram', state: 'Tamil Nadu', category: 'jyotirlinga', coordinates: { lat: 9.2881, lng: 79.3174 }, description: 'Built by Lord Rama' },
  { id: 'grishneshwar', name: 'Grishneshwar', city: 'Aurangabad', state: 'Maharashtra', category: 'jyotirlinga', coordinates: { lat: 20.0234, lng: 75.1791 }, description: 'Near Ellora Caves' },
  { id: 'dakshineshwar', name: 'Baidyanath', city: 'Deoghar', state: 'Jharkhand', category: 'jyotirlinga', coordinates: { lat: 24.4921, lng: 86.6945 }, description: 'Vaidyanath Dham' },
  { id: 'badrinath', name: 'Badrinath Temple', city: 'Badrinath', state: 'Uttarakhand', category: 'char_dham', coordinates: { lat: 30.7433, lng: 79.4938 }, description: 'Dedicated to Lord Vishnu' },
  { id: 'dwarka', name: 'Dwarkadhish Temple', city: 'Dwarka', state: 'Gujarat', category: 'char_dham', coordinates: { lat: 22.2376, lng: 68.9674 }, description: 'Kingdom of Lord Krishna' },
  { id: 'puri', name: 'Jagannath Temple', city: 'Puri', state: 'Odisha', category: 'char_dham', coordinates: { lat: 19.8050, lng: 85.8181 }, description: 'Abode of Lord Jagannath' },
  { id: 'rameswaram_dham', name: 'Rameswaram', city: 'Rameswaram', state: 'Tamil Nadu', category: 'char_dham', coordinates: { lat: 9.2881, lng: 79.3174 }, description: 'Sacred to Lord Shiva and Rama' },
  { id: 'kamakhya', name: 'Kamakhya Temple', city: 'Guwahati', state: 'Assam', category: 'shakti_peeth', coordinates: { lat: 26.1664, lng: 91.7055 }, description: 'Most revered Shakti Peeth' },
  { id: 'vaishno_devi', name: 'Vaishno Devi', city: 'Katra', state: 'Jammu & Kashmir', category: 'shakti_peeth', coordinates: { lat: 33.0305, lng: 74.9490 }, description: 'Holy cave shrine in Trikuta Mountains' },
  { id: 'kalighat', name: 'Kalighat Temple', city: 'Kolkata', state: 'West Bengal', category: 'shakti_peeth', coordinates: { lat: 22.5204, lng: 88.3430 }, description: 'One of the 51 Shakti Peeths' },
  { id: 'ambaji', name: 'Ambaji Temple', city: 'Banaskantha', state: 'Gujarat', category: 'shakti_peeth', coordinates: { lat: 24.3340, lng: 72.8489 }, description: '51 Shakti Peeths' },
  { id: 'naina_devi', name: 'Naina Devi Temple', city: 'Bilaspur', state: 'Himachal Pradesh', category: 'shakti_peeth', coordinates: { lat: 31.2827, lng: 76.3903 }, description: 'Where Sati\'s eyes fell' },
  { id: 'taj_mahal', name: 'Taj Mahal', city: 'Agra', state: 'Uttar Pradesh', category: 'monument', coordinates: { lat: 27.1751, lng: 78.0421 }, description: 'Symbol of eternal love' },
  { id: 'gateway', name: 'Gateway of India', city: 'Mumbai', state: 'Maharashtra', category: 'monument', coordinates: { lat: 18.9220, lng: 72.8347 }, description: 'Iconic arch monument in Mumbai' },
  { id: 'qutub_minar', name: 'Qutub Minar', city: 'Delhi', state: 'Delhi', category: 'monument', coordinates: { lat: 28.5244, lng: 77.1855 }, description: 'Tallest brick minaret' },
  { id: 'hawa_mahal', name: 'Hawa Mahal', city: 'Jaipur', state: 'Rajasthan', category: 'monument', coordinates: { lat: 26.9239, lng: 75.8267 }, description: 'Palace of Winds' },
  { id: 'mysore_palace', name: 'Mysore Palace', city: 'Mysore', state: 'Karnataka', category: 'monument', coordinates: { lat: 12.3052, lng: 76.6552 }, description: 'Royal palace of Wodeyar dynasty' },
  { id: 'mumbai', name: 'Mumbai', city: 'Mumbai', state: 'Maharashtra', category: 'city', coordinates: { lat: 19.0760, lng: 72.8777 }, description: 'Financial capital of India' },
  { id: 'delhi', name: 'Delhi', city: 'Delhi', state: 'Delhi', category: 'city', coordinates: { lat: 28.6139, lng: 77.2090 }, description: 'Capital of India' },
  { id: 'chennai', name: 'Chennai', city: 'Chennai', state: 'Tamil Nadu', category: 'city', coordinates: { lat: 13.0827, lng: 80.2707 }, description: 'Gateway to South India' },
  { id: 'kolkata', name: 'Kolkata', city: 'Kolkata', state: 'West Bengal', category: 'city', coordinates: { lat: 22.5726, lng: 88.3639 }, description: 'City of Joy' },
  { id: 'bangalore', name: 'Bangalore', city: 'Bangalore', state: 'Karnataka', category: 'city', coordinates: { lat: 12.9716, lng: 77.5946 }, description: 'Silicon Valley of India' },
  { id: 'hyderabad', name: 'Hyderabad', city: 'Hyderabad', state: 'Telangana', category: 'city', coordinates: { lat: 17.3850, lng: 78.4867 }, description: 'City of Pearls' },
  { id: 'jaipur', name: 'Jaipur', city: 'Jaipur', state: 'Rajasthan', category: 'city', coordinates: { lat: 26.9124, lng: 75.7873 }, description: 'Pink City' },
  { id: 'ahmedabad', name: 'Ahmedabad', city: 'Ahmedabad', state: 'Gujarat', category: 'city', coordinates: { lat: 23.0225, lng: 72.5714 }, description: 'Heritage city of Gujarat' },
  { id: 'pune', name: 'Pune', city: 'Pune', state: 'Maharashtra', category: 'city', coordinates: { lat: 18.5204, lng: 73.8567 }, description: 'Oxford of the East' },
  { id: 'madurai', name: 'Madurai', city: 'Madurai', state: 'Tamil Nadu', category: 'city', coordinates: { lat: 9.9252, lng: 78.1198 }, description: 'Temple city of Tamil Nadu' },
  { id: 'lucknow', name: 'Lucknow', city: 'Lucknow', state: 'Uttar Pradesh', category: 'city', coordinates: { lat: 26.8467, lng: 80.9462 }, description: 'City of Nawabs' },
  { id: 'varanasi', name: 'Varanasi', city: 'Varanasi', state: 'Uttar Pradesh', category: 'city', coordinates: { lat: 25.3176, lng: 83.0064 }, description: 'Spiritual capital of India' },
  { id: 'meenakshi', name: 'Meenakshi Temple', city: 'Madurai', state: 'Tamil Nadu', category: 'temple', coordinates: { lat: 9.9195, lng: 78.1193 }, description: 'Historic Hindu temple' },
  { id: 'golden_temple', name: 'Golden Temple', city: 'Amritsar', state: 'Punjab', category: 'temple', coordinates: { lat: 31.6200, lng: 74.8765 }, description: 'Holiest Gurdwara' },
  { id: 'tirupati', name: 'Tirumala Temple', city: 'Tirupati', state: 'Andhra Pradesh', category: 'temple', coordinates: { lat: 13.6833, lng: 79.3475 }, description: 'Richest temple in the world' },
  { id: 'shirdi', name: 'Shirdi Sai Baba', city: 'Shirdi', state: 'Maharashtra', category: 'temple', coordinates: { lat: 19.7664, lng: 74.4774 }, description: 'Shrine of Sai Baba' },
  { id: 'siddhivinayak', name: 'Siddhivinayak Temple', city: 'Mumbai', state: 'Maharashtra', category: 'temple', coordinates: { lat: 19.0169, lng: 72.8302 }, description: 'Famous Ganesh temple' },
  { id: 'akshardham', name: 'Akshardham', city: 'Delhi', state: 'Delhi', category: 'temple', coordinates: { lat: 28.6127, lng: 77.2773 }, description: 'Grand Hindu temple complex' },
];

export const popularRoutes: RouteOption[] = [
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Pune', toCoords: { lat: 18.5204, lng: 73.8567 }, distanceKm: 150, durationHrs: 3, category: 'intercity', baseFare: 12 },
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Shirdi', toCoords: { lat: 19.7664, lng: 74.4774 }, distanceKm: 240, durationHrs: 5, category: 'pilgrimage', baseFare: 11 },
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Nashik (Trimbakeshwar)', toCoords: { lat: 19.9322, lng: 73.5305 }, distanceKm: 170, durationHrs: 3.5, category: 'jyotirlinga', baseFare: 12 },
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Goa', toCoords: { lat: 15.2993, lng: 74.1240 }, distanceKm: 590, durationHrs: 10, category: 'intercity', baseFare: 10 },
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Chennai', toCoords: { lat: 13.0827, lng: 80.2707 }, distanceKm: 1340, durationHrs: 20, category: 'intercity', baseFare: 9 },
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Madurai', toCoords: { lat: 9.9252, lng: 78.1198 }, distanceKm: 1560, durationHrs: 24, category: 'intercity', baseFare: 9 },
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Somnath', toCoords: { lat: 20.8880, lng: 70.4012 }, distanceKm: 830, durationHrs: 13, category: 'jyotirlinga', baseFare: 10 },
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Aurangabad (Grishneshwar)', toCoords: { lat: 20.0234, lng: 75.1791 }, distanceKm: 340, durationHrs: 6, category: 'jyotirlinga', baseFare: 11 },
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Agra (Taj Mahal)', toCoords: { lat: 27.1751, lng: 78.0421 }, distanceKm: 1200, durationHrs: 18, category: 'monument', baseFare: 9 },
  { from: 'Mumbai', fromCoords: { lat: 19.0760, lng: 72.8777 }, to: 'Bhimashankar', toCoords: { lat: 19.0728, lng: 73.5365 }, distanceKm: 110, durationHrs: 3, category: 'jyotirlinga', baseFare: 13 },
  { from: 'Delhi', fromCoords: { lat: 28.6139, lng: 77.2090 }, to: 'Agra (Taj Mahal)', toCoords: { lat: 27.1751, lng: 78.0421 }, distanceKm: 230, durationHrs: 4, category: 'monument', baseFare: 12 },
  { from: 'Delhi', fromCoords: { lat: 28.6139, lng: 77.2090 }, to: 'Jaipur', toCoords: { lat: 26.9124, lng: 75.7873 }, distanceKm: 280, durationHrs: 5, category: 'intercity', baseFare: 11 },
  { from: 'Delhi', fromCoords: { lat: 28.6139, lng: 77.2090 }, to: 'Varanasi (Kashi Vishwanath)', toCoords: { lat: 25.3109, lng: 83.0107 }, distanceKm: 820, durationHrs: 12, category: 'jyotirlinga', baseFare: 10 },
  { from: 'Delhi', fromCoords: { lat: 28.6139, lng: 77.2090 }, to: 'Haridwar', toCoords: { lat: 29.9457, lng: 78.1642 }, distanceKm: 230, durationHrs: 5, category: 'pilgrimage', baseFare: 12 },
  { from: 'Delhi', fromCoords: { lat: 28.6139, lng: 77.2090 }, to: 'Kedarnath', toCoords: { lat: 30.7352, lng: 79.0669 }, distanceKm: 460, durationHrs: 12, category: 'jyotirlinga', baseFare: 13 },
  { from: 'Delhi', fromCoords: { lat: 28.6139, lng: 77.2090 }, to: 'Vaishno Devi (Katra)', toCoords: { lat: 33.0305, lng: 74.9490 }, distanceKm: 640, durationHrs: 11, category: 'shakti_peeth', baseFare: 11 },
  { from: 'Delhi', fromCoords: { lat: 28.6139, lng: 77.2090 }, to: 'Amritsar (Golden Temple)', toCoords: { lat: 31.6200, lng: 74.8765 }, distanceKm: 450, durationHrs: 7, category: 'pilgrimage', baseFare: 11 },
  { from: 'Delhi', fromCoords: { lat: 28.6139, lng: 77.2090 }, to: 'Ujjain (Mahakaleshwar)', toCoords: { lat: 23.1828, lng: 75.7682 }, distanceKm: 780, durationHrs: 12, category: 'jyotirlinga', baseFare: 10 },
  { from: 'Chennai', fromCoords: { lat: 13.0827, lng: 80.2707 }, to: 'Madurai (Meenakshi)', toCoords: { lat: 9.9252, lng: 78.1198 }, distanceKm: 460, durationHrs: 7, category: 'temple', baseFare: 11 },
  { from: 'Chennai', fromCoords: { lat: 13.0827, lng: 80.2707 }, to: 'Rameswaram', toCoords: { lat: 9.2881, lng: 79.3174 }, distanceKm: 570, durationHrs: 9, category: 'char_dham', baseFare: 10 },
  { from: 'Chennai', fromCoords: { lat: 13.0827, lng: 80.2707 }, to: 'Tirupati', toCoords: { lat: 13.6833, lng: 79.3475 }, distanceKm: 140, durationHrs: 3, category: 'temple', baseFare: 12 },
  { from: 'Chennai', fromCoords: { lat: 13.0827, lng: 80.2707 }, to: 'Bangalore', toCoords: { lat: 12.9716, lng: 77.5946 }, distanceKm: 350, durationHrs: 6, category: 'intercity', baseFare: 11 },
  { from: 'Chennai', fromCoords: { lat: 13.0827, lng: 80.2707 }, to: 'Srisailam (Mallikarjuna)', toCoords: { lat: 15.8525, lng: 78.8689 }, distanceKm: 490, durationHrs: 8, category: 'jyotirlinga', baseFare: 10 },
  { from: 'Bangalore', fromCoords: { lat: 12.9716, lng: 77.5946 }, to: 'Mysore', toCoords: { lat: 12.3052, lng: 76.6552 }, distanceKm: 150, durationHrs: 3, category: 'intercity', baseFare: 12 },
  { from: 'Kolkata', fromCoords: { lat: 22.5726, lng: 88.3639 }, to: 'Puri (Jagannath)', toCoords: { lat: 19.8050, lng: 85.8181 }, distanceKm: 500, durationHrs: 8, category: 'char_dham', baseFare: 10 },
  { from: 'Kolkata', fromCoords: { lat: 22.5726, lng: 88.3639 }, to: 'Deoghar (Baidyanath)', toCoords: { lat: 24.4921, lng: 86.6945 }, distanceKm: 370, durationHrs: 6, category: 'jyotirlinga', baseFare: 11 },
  { from: 'Ahmedabad', fromCoords: { lat: 23.0225, lng: 72.5714 }, to: 'Dwarka', toCoords: { lat: 22.2376, lng: 68.9674 }, distanceKm: 440, durationHrs: 7, category: 'char_dham', baseFare: 11 },
  { from: 'Ahmedabad', fromCoords: { lat: 23.0225, lng: 72.5714 }, to: 'Somnath', toCoords: { lat: 20.8880, lng: 70.4012 }, distanceKm: 410, durationHrs: 7, category: 'jyotirlinga', baseFare: 11 },
  { from: 'Pune', fromCoords: { lat: 18.5204, lng: 73.8567 }, to: 'Shirdi', toCoords: { lat: 19.7664, lng: 74.4774 }, distanceKm: 190, durationHrs: 4, category: 'pilgrimage', baseFare: 12 },
  { from: 'Hyderabad', fromCoords: { lat: 17.3850, lng: 78.4867 }, to: 'Srisailam (Mallikarjuna)', toCoords: { lat: 15.8525, lng: 78.8689 }, distanceKm: 215, durationHrs: 4, category: 'jyotirlinga', baseFare: 12 },
  { from: 'Lucknow', fromCoords: { lat: 26.8467, lng: 80.9462 }, to: 'Varanasi (Kashi Vishwanath)', toCoords: { lat: 25.3109, lng: 83.0107 }, distanceKm: 320, durationHrs: 6, category: 'jyotirlinga', baseFare: 11 },
];

export interface VehicleType {
  id: string;
  name: string;
  description: string;
  capacity: number;
  ratePerKm: number;
  baseCharge: number;
  icon: string;
  imageUrl?: string;
  features: string[];
}

export const vehicleTypes: VehicleType[] = [
  { id: 'bike', name: 'Bike', description: 'Affordable, bike rides', capacity: 1, ratePerKm: 4, baseCharge: 20, icon: '🏍️', imageUrl: '/vehicle_details/bike.png', features: ['Helmet'] },
  { id: 'auto', name: 'Auto', description: 'Quick auto rides', capacity: 3, ratePerKm: 6, baseCharge: 30, icon: '🛺', imageUrl: '/vehicle_details/auto.png', features: ['Open air'] },
  { id: 'mini', name: 'Mini', description: 'Compact & affordable', capacity: 3, ratePerKm: 8, baseCharge: 50, icon: '🚗', imageUrl: '/vehicle_details/mini.png', features: ['AC', 'GPS'] },
  { id: 'sedan', name: 'Sedan', description: 'Comfortable ride', capacity: 4, ratePerKm: 12, baseCharge: 80, icon: '🚙', imageUrl: '/vehicle_details/sedan.png', features: ['AC', 'GPS', 'Music'] },
  { id: 'suv', name: 'SUV', description: 'Spacious & powerful', capacity: 6, ratePerKm: 16, baseCharge: 120, icon: '🚘', imageUrl: '/vehicle_details/suv.png', features: ['AC', 'GPS', 'Music', 'Extra Luggage'] },
  { id: 'premium', name: 'Premium', description: 'Luxury experience', capacity: 4, ratePerKm: 22, baseCharge: 200, icon: '✨', imageUrl: '/vehicle_details/premium.png', features: ['AC', 'GPS', 'Music', 'WiFi', 'Water', 'Leather Seats'] },
  { id: 'tempo', name: 'Tempo Traveller', description: 'For groups', capacity: 12, ratePerKm: 20, baseCharge: 300, icon: '🚐', imageUrl: '/vehicle_details/tempo.png', features: ['AC', 'GPS', 'Music', 'Pushback Seats'] },
  { id: 'mini_bus', name: 'Mini Bus', description: 'For large groups', capacity: 20, ratePerKm: 30, baseCharge: 500, icon: '🚌', imageUrl: '/vehicle_details/minibus.png', features: ['AC', 'GPS', 'Music'] },
];

export function calculateFare(distanceKm: number, vehicleType: VehicleType): { baseFare: number; distanceFare: number; taxes: number; totalFare: number } {
  const distanceFare = distanceKm * vehicleType.ratePerKm;
  const baseFare = vehicleType.baseCharge;
  const subtotal = baseFare + distanceFare;
  const taxes = Math.round(subtotal * 0.05);
  return { baseFare, distanceFare, taxes, totalFare: subtotal + taxes };
}

export function searchRoutes(from: string, to: string): RouteOption[] {
  const fromLower = from.toLowerCase();
  const toLower = to.toLowerCase();
  return popularRoutes.filter(r =>
    r.from.toLowerCase().includes(fromLower) && r.to.toLowerCase().includes(toLower)
  );
}

export function getDestinationSuggestions(query: string): RouteDestination[] {
  if (!query || query.length < 2) return destinations.slice(0, 8);
  const q = query.toLowerCase();
  return destinations.filter(d =>
    d.name.toLowerCase().includes(q) ||
    d.city.toLowerCase().includes(q) ||
    d.state.toLowerCase().includes(q) ||
    d.category.replace('_', ' ').includes(q)
  );
}

export interface DriverInfo {
  id: string;
  name: string;
  phone: string;
  rating: number;
  totalRides: number;
  vehicleNumber: string;
  vehicleName: string;
  vehicleColor: string;
  gender: 'male' | 'female';
  avatar: string;
  languages: string[];
  experience: number;
}

const maleAvatars = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Ramesh&backgroundColor=b6e3f4',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Suresh&backgroundColor=c0aede',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Amit&backgroundColor=d1d4f9',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Vijay&backgroundColor=ffd5dc',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Rajan&backgroundColor=b6e3f4',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Manoj&backgroundColor=c0aede',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Kiran&backgroundColor=d1d4f9',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Deepak&backgroundColor=ffd5dc',
];

const femaleAvatars = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Priya&backgroundColor=ffdfbf&top=longHair',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Anita&backgroundColor=c0aede&top=longHair',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Sunita&backgroundColor=b6e3f4&top=longHair',
];

export const mockDrivers: DriverInfo[] = [
  { id: 'd1', name: 'Ramesh Kumar', phone: '+91 98765 43210', rating: 4.8, totalRides: 3420, vehicleNumber: 'MH 01 AB 1234', vehicleName: 'Maruti Swift Dzire', vehicleColor: 'White', gender: 'male', avatar: maleAvatars[0], languages: ['Hindi', 'English', 'Marathi'], experience: 8 },
  { id: 'd2', name: 'Suresh Patel', phone: '+91 98765 43211', rating: 4.6, totalRides: 2150, vehicleNumber: 'MH 02 CD 5678', vehicleName: 'Hyundai Verna', vehicleColor: 'Silver', gender: 'male', avatar: maleAvatars[1], languages: ['Hindi', 'Gujarati'], experience: 5 },
  { id: 'd3', name: 'Priya Sharma', phone: '+91 98765 43212', rating: 4.9, totalRides: 1890, vehicleNumber: 'MH 03 EF 9012', vehicleName: 'Honda City', vehicleColor: 'Black', gender: 'female', avatar: femaleAvatars[0], languages: ['Hindi', 'English'], experience: 4 },
  { id: 'd4', name: 'Amit Singh', phone: '+91 98765 43213', rating: 4.7, totalRides: 4560, vehicleNumber: 'MH 04 GH 3456', vehicleName: 'Toyota Innova', vehicleColor: 'Grey', gender: 'male', avatar: maleAvatars[2], languages: ['Hindi', 'English', 'Punjabi'], experience: 10 },
  { id: 'd5', name: 'Vijay Reddy', phone: '+91 98765 43214', rating: 4.5, totalRides: 1670, vehicleNumber: 'KA 01 IJ 7890', vehicleName: 'Maruti Ertiga', vehicleColor: 'Blue', gender: 'male', avatar: maleAvatars[3], languages: ['Hindi', 'Telugu', 'Kannada'], experience: 3 },
  { id: 'd6', name: 'Anita Devi', phone: '+91 98765 43215', rating: 4.8, totalRides: 2340, vehicleNumber: 'DL 01 KL 2345', vehicleName: 'Hyundai Creta', vehicleColor: 'Red', gender: 'female', avatar: femaleAvatars[1], languages: ['Hindi', 'English'], experience: 6 },
  { id: 'd7', name: 'Rajan Nair', phone: '+91 98765 43216', rating: 4.4, totalRides: 980, vehicleNumber: 'TN 01 MN 6789', vehicleName: 'Mahindra XUV500', vehicleColor: 'White', gender: 'male', avatar: maleAvatars[4], languages: ['Hindi', 'Tamil', 'Malayalam'], experience: 2 },
  { id: 'd8', name: 'Manoj Tiwari', phone: '+91 98765 43217', rating: 4.7, totalRides: 5120, vehicleNumber: 'UP 32 OP 1234', vehicleName: 'Tempo Traveller', vehicleColor: 'White', gender: 'male', avatar: maleAvatars[5], languages: ['Hindi', 'English'], experience: 12 },
  { id: 'd9', name: 'Sunita Yadav', phone: '+91 98765 43218', rating: 4.9, totalRides: 1450, vehicleNumber: 'RJ 14 QR 5678', vehicleName: 'Mercedes E-Class', vehicleColor: 'Black', gender: 'female', avatar: femaleAvatars[2], languages: ['Hindi', 'English', 'Rajasthani'], experience: 5 },
  { id: 'd10', name: 'Deepak Chauhan', phone: '+91 98765 43219', rating: 4.6, totalRides: 3780, vehicleNumber: 'GJ 01 ST 9012', vehicleName: 'Kia Carens', vehicleColor: 'Silver', gender: 'male', avatar: maleAvatars[7], languages: ['Hindi', 'Gujarati', 'English'], experience: 7 },
];

export function getRandomDriver(): DriverInfo {
  return mockDrivers[Math.floor(Math.random() * mockDrivers.length)];
}

export function getCategoryLabel(cat: string): string {
  const labels: Record<string, string> = {
    jyotirlinga: '🕉️ Jyotirlinga',
    char_dham: '🛕 Char Dham',
    shakti_peeth: '🔱 Shakti Peeth',
    monument: '🏛️ Monument',
    temple: '🛕 Temple',
    city: '🏙️ City',
    pilgrimage: '🙏 Pilgrimage',
    intercity: '🚗 Intercity',
  };
  return labels[cat] || cat;
}
