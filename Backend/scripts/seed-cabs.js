require('dotenv').config({ path: __dirname + '/../.env' });
const mongoose = require('mongoose');
const User = require('../model/user.model');
const redisService = require('../services/redisService');

const PUNE_LOCATIONS = [
  { name: "Shaniwar Wada", coordinates: [73.8553, 18.5195] },
  { name: "Pune Airport", coordinates: [73.9197, 18.5821] },
  { name: "Dagdusheth Ganpati", coordinates: [73.8567, 18.5164] },
  { name: "Hinjewadi", coordinates: [73.7383, 18.5913] },
  { name: "Wakad", coordinates: [73.7667, 18.5987] },
  { name: "Baner", coordinates: [73.7768, 18.5590] },
  { name: "Kharadi", coordinates: [73.9353, 18.5515] },
  { name: "Magarpatta", coordinates: [73.9260, 18.5157] },
  { name: "FC Road", coordinates: [73.8400, 18.5200] },
  { name: "Sinhagad Road", coordinates: [73.8156, 18.4552] }
];

const NASHIK_LOCATIONS = [
  { name: "Nashik Center", coordinates: [73.7898, 19.9975] },
  { name: "Trimbakeshwar", coordinates: [73.5312, 19.9392] },
  { name: "Someshwar", coordinates: [73.7431, 20.0381] },
  { name: "Panchavati", coordinates: [73.8051, 20.0076] },
  { name: "Sula Vineyards", coordinates: [73.6896, 20.0039] },
  { name: "CBS", coordinates: [73.7820, 19.9958] },
  { name: "Mumbai Naka", coordinates: [73.7845, 19.9882] }
];

const MUMBAI_LOCATIONS = [
  { name: "Mumbai Center", coordinates: [72.8777, 19.0760] },
  { name: "Airport", coordinates: [72.8628, 19.0902] },
  { name: "BKC", coordinates: [72.8656, 19.0655] },
  { name: "Andheri", coordinates: [72.8362, 19.1136] },
  { name: "Powai", coordinates: [72.9051, 19.1176] },
  { name: "Bandra", coordinates: [72.8397, 19.0596] },
  { name: "Dadar", coordinates: [72.8426, 19.0176] },
  { name: "CST", coordinates: [72.8347, 18.9398] },
  { name: "Colaba", coordinates: [72.8151, 18.9067] },
  { name: "12 Jyotirlingas", coordinates: [73.0, 19.0] } // Approximate
];

const VEHICLE_TYPES = ['bike', 'mini', 'suv', 'premium', 'sedan', 'minibus'];

const FIRST_NAMES = ["Amit", "Rahul", "Vikram", "Sanjay", "Rajesh", "Suraj", "Akshay", "Vijay", "Anil", "Prakash"];
const LAST_NAMES = ["Patil", "Deshmukh", "Sharma", "Jadhav", "Kale", "Pawar", "Shinde", "Thakre", "Wagh", "Gaikwad"];

const generateRandomCoord = (lng, lat) => {
    // roughly 400m-1km random scatter
    const r = (Math.random() * 600 + 400) / 111000;
    const theta = Math.random() * 2 * Math.PI;
    return {
        lng: lng + r * Math.sin(theta),
        lat: lat + r * Math.cos(theta)
    };
};

const generateDummyReviews = () => {
    const reviews = [
        "Great driver, arrived on time.",
        "Smooth ride, clean car.",
        "Very polite and professional.",
        "Drove safely and knew the route well.",
        "Excellent experience overall."
    ];
    
    const count = Math.floor(Math.random() * 3) + 1; // 1 to 3 reviews
    const generated = [];
    for(let i=0; i<count; i++) {
        generated.push({
            reviewerName: "Customer " + Math.floor(Math.random() * 1000),
            rating: Math.floor(Math.random() * 2) + 4, // 4 or 5
            comment: reviews[Math.floor(Math.random() * reviews.length)]
        });
    }
    return generated;
};

async function seed() {
    try {
        const fallbackUri = "mongodb://somwanshipurushottam04_db_user:4Ixg9zcIoPolgCb4@ac-fjzyk8c-shard-00-00.ca80bhy.mongodb.net:27017,ac-fjzyk8c-shard-00-01.ca80bhy.mongodb.net:27017,ac-fjzyk8c-shard-00-02.ca80bhy.mongodb.net:27017/?ssl=true&replicaSet=atlas-fjzyk8-shard-0&authSource=admin&retryWrites=true&w=majority";
        await mongoose.connect(fallbackUri);
        console.log('Connected to MongoDB');

        await redisService.connectRedis();
        const redisClient = redisService.getRedisClient();
        if(!redisClient) {
            console.error("Redis not connected!");
            process.exit(1);
        }

        const allLocations = [...PUNE_LOCATIONS, ...NASHIK_LOCATIONS, ...MUMBAI_LOCATIONS];
        let driverCount = 0;

        // Clear existing available cabs in Redis
        await redisClient.del('cabs:available');

        for (const loc of allLocations) {
            const baseLng = loc.coordinates[0];
            const baseLat = loc.coordinates[1];

            // Create 6 drivers around each location (one of each vehicle type)
            for (let i = 0; i < VEHICLE_TYPES.length; i++) {
                const vehicle = VEHICLE_TYPES[i];
                const firstName = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
                const lastName = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
                
                // Create Mongo User
                const driver = new User({
                    username: `driver_${Date.now()}_${driverCount}`,
                    email: `driver${Date.now()}_${driverCount}@cabgenie.com`,
                    password: 'password123',
                    role: 'driver',
                    phoneNumber: '+91' + Math.floor(1000000000 + Math.random() * 9000000000).toString(),
                    rating: Number((Math.random() * 1 + 4).toFixed(1)), // 4.0 to 5.0
                    performanceScore: Math.floor(Math.random() * 20) + 80, // 80 to 100
                    feedbackReviews: generateDummyReviews(),
                    vehicleType: vehicle,
                    vehicleNumber: `MH ${Math.floor(10+Math.random()*90)} AB ${Math.floor(1000+Math.random()*9000)}`,
                    isAvailable: true
                });

                await driver.save();
                
                // Add to Redis
                const coords = generateRandomCoord(baseLng, baseLat);
                await redisService.updateDriverLocation(driver._id.toString(), coords.lat, coords.lng);
                
                driverCount++;
            }
        }

        console.log(`Successfully seeded ${driverCount} drivers into MongoDB and injected locations into Redis!`);
        process.exit(0);

    } catch (error) {
        console.error("Seeding error:", error);
        process.exit(1);
    }
}

seed();
