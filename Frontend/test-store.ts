import { store } from './src/store';
import { searchCabsAsync } from './src/store/cabsSlice';

store.dispatch(searchCabsAsync({
  lat: 19.9975, lng: 73.7898, destLat: 18.5204, destLng: 73.8567,
  pickupName: 'Nashik', dropName: 'Pune', vehicleType: 'any', luggage: 0, distance: 212
})).then((res: any) => {
  console.log("TEST RESULT:", JSON.stringify(res.payload, null, 2));
});
