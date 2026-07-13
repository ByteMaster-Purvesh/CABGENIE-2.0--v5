import { configureStore } from '@reduxjs/toolkit';
import cabsReducer from './cabsSlice';

export const store = configureStore({
  reducer: {
    cabs: cabsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
