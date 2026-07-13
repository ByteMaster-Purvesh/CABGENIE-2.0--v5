import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';

// Import Types (assuming CabResult is what's used in Booking.tsx)
import { CabResult } from '../pages/Booking'; // Adjust if you have a separate types file
import { vehicleTypes } from '../data/routes';

interface CabsState {
  searchResults: any[];
  isSearching: boolean;
  error: string | null;
  selectedCab: any | null;
}

const initialState: CabsState = {
  searchResults: [],
  isSearching: false,
  error: null,
  selectedCab: null,
};

// Async Thunk to fetch cabs using Axios
export const searchCabsAsync = createAsyncThunk(
  'cabs/searchCabs',
  async (
    params: {
      lat: number;
      lng: number;
      destLat: number;
      destLng: number;
      pickupName: string;
      dropName: string;
      vehicleType: string;
      luggage: number;
      distance: number;
    },
    { rejectWithValue }
  ) => {
    try {
      const apiUrl = (import.meta.env.VITE_API_URL || '/api').trim();
      
      const response = await axios.get(`${apiUrl}/cabs/search`, {
        params: {
          lat: params.lat,
          lng: params.lng,
          destLat: params.destLat,
          destLng: params.destLng,
          pickupName: params.pickupName,
          dropName: params.dropName,
          vehicleType: params.vehicleType,
          luggage: params.luggage,
          radius: 50,
          distance: params.distance
        }
      });
      
      const data = response.data;
      console.log("AXIOS RAW RESPONSE DATA:", data);
      console.log("RAW AXIOS DATA:", data);

      const formattedResults: any[] = [];
      
      if (data.results) {
        data.results.forEach((cab: any) => {
          const totalFare = cab.fare || 0;
          const baseFare = Math.round(totalFare * 0.4);
          const distanceFare = Math.round(totalFare * 0.5);
          const taxes = Math.round(totalFare * 0.1);

          const providerMap: Record<string, string> = {
            'CABGENIE': 'CabGenie Fleet',
            'Uber': 'Uber',
            'Ola': 'Ola',
            'Meru': 'Rapido',
            'Rapido': 'Rapido',
            'BlaBlaCar': 'BlaBlaCar'
          };
          const mappedProvider = providerMap[cab.provider] || cab.provider || 'CabGenie Fleet';

          let customDriver = {
            name: 'Verified Driver',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Driver',
            phone: '+91 98765 43210',
            rating: cab.driverRating || 4.5,
          };
          
          const cabVehicleTypeObj = vehicleTypes.find(v => v.id.toLowerCase() === cab.vehicleType?.toLowerCase()) || vehicleTypes.find(v => v.id === 'sedan') || vehicleTypes[0];

          formattedResults.push({
            id: cab.id,
            provider: mappedProvider,
            vehicleType: cabVehicleTypeObj,
            fare: {
              baseFare: baseFare,
              distanceFare: distanceFare,
              taxes: taxes,
              totalFare: Math.round(totalFare)
            },
            eta: cab.eta,
            rating: cab.providerRating || 4.5,
            driver: customDriver,
            route: null,
            distanceKm: cab.distance || params.distance,
            durationHrs: cab.distance ? cab.distance / 30 : params.distance / 30,
            etfScore: cab.etfScore,
            recommendationReason: cab.recommendationReason
          });
        });
      }

      console.log("FORMATTED RESULTS:", formattedResults);

      // Filter maximum 2 per provider
      const groupedResults: Record<string, any[]> = {};
      formattedResults.forEach(cab => {
        if (!groupedResults[cab.provider]) groupedResults[cab.provider] = [];
        groupedResults[cab.provider].push(cab);
      });
      
      console.log("GROUPED RESULTS:", groupedResults);

      const finalAggregatedResults: any[] = [];
      Object.keys(groupedResults).forEach(providerName => {
        const cabsList = groupedResults[providerName];
        cabsList.sort((a, b) => a.fare.totalFare - b.fare.totalFare);
        finalAggregatedResults.push(...cabsList.slice(0, 2));
      });
      
      finalAggregatedResults.sort((a, b) => a.fare.totalFare - b.fare.totalFare);

      console.log("FINAL RESULTS:", finalAggregatedResults);

      return finalAggregatedResults;
    } catch (error: any) {
      console.error("Error fetching cabs:", error);
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch cabs');
    }
  }
);

const cabsSlice = createSlice({
  name: 'cabs',
  initialState,
  reducers: {
    setSelectedCab: (state, action: PayloadAction<any>) => {
      state.selectedCab = action.payload;
    },
    clearSearchResults: (state) => {
      state.searchResults = [];
      state.selectedCab = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(searchCabsAsync.pending, (state) => {
        state.isSearching = true;
        state.error = null;
        state.searchResults = [];
      })
      .addCase(searchCabsAsync.fulfilled, (state, action) => {
        state.isSearching = false;
        state.searchResults = action.payload;
        // Default to cheapest cab as selected
        if (action.payload.length > 0) {
          state.selectedCab = action.payload[0];
        }
      })
      .addCase(searchCabsAsync.rejected, (state, action) => {
        state.isSearching = false;
        state.error = action.payload as string;
      });
  },
});

export const { setSelectedCab, clearSearchResults } = cabsSlice.actions;

export default cabsSlice.reducer;
