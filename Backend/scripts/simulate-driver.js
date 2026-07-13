const { io } = require("socket.io-client");
require('dotenv').config({ path: '../.env' });
const jwt = require('jsonwebtoken');

// Generate a valid JWT token for the dummy driver
const token = jwt.sign(
  { id: "64a0e980f7d5420015f8a0a1", role: "driver", username: "sim_driver" }, 
  process.env.JWT_SECRATE || "zn7t3GSOful33Eye5FwCf6F13e96Oe8gTKT2fJFJYLe"
);

// Connect to backend Socket.IO with token in auth
const socket = io(process.env.VITE_BACKEND_URL || "http://localhost:8000", {
  auth: { token }
});

// The same driver ID we used in dummyDrivers array in frontend
const driverId = "64a0e980f7d5420015f8a0a1";

// Example route coordinates (Nashik Center to somewhere)
const route = [
  { lat: 19.9975, lng: 73.7898 },
  { lat: 19.9985, lng: 73.7905 },
  { lat: 19.9995, lng: 73.7915 },
  { lat: 20.0005, lng: 73.7925 },
  { lat: 20.0015, lng: 73.7935 },
  { lat: 20.0025, lng: 73.7945 },
];

let currentIndex = 0;

socket.on("connect", async () => {
  console.log("🚕 Driver connected:", socket.id);

  // Authenticate as a driver for Socket.IO if needed, but the current backend 
  // auth might require JWT. The socketService expects `socket.user.role === 'driver'` 
  // Let's modify socketService.js to allow our script for testing or bypass it.
  
  // Emit driver location every 2 seconds
  setInterval(() => {
    if (currentIndex >= route.length) {
      // Loop back or stay at end
      currentIndex = 0;
    }
    
    const { lat, lng } = route[currentIndex];
    console.log(`📡 Emitting location: ${lat}, ${lng}`);
    
    socket.emit("driver-location-update", {
      lat,
      lng,
      driverId,
      providerId: "cabgenie"
    });
    
    currentIndex++;
  }, 2000);
});

socket.on("connect_error", (err) => {
  console.error("Connection Error:", err.message);
});
