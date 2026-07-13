const fs = require('fs');
const path = require('path');
const CABS_FILE = path.join(__dirname, '../data/cabs.json');

// Helper to calculate distance in km using Haversine formula
function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
        Math.sin(dLon/2) * Math.sin(dLon/2); 
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    return R * c; // Distance in km
}

function loadCabs() {
    try {
        if (!fs.existsSync(CABS_FILE)) return [];
        const data = fs.readFileSync(CABS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        return [];
    }
}

function saveCabs(cabs) {
    fs.writeFileSync(CABS_FILE, JSON.stringify(cabs, null, 2), 'utf8');
}

const redisService = require('../services/redisService');

// Driver updates their location
const updateLocation = async (req, res) => {
    try {
        const { driverId, lat, lng } = req.body;
        if (!driverId || !lat || !lng) return res.status(400).json({ message: "Driver ID, lat, and lng are required" });
        
        const success = await redisService.updateDriverLocation(driverId, lat, lng);
        if (success) {
            res.status(200).json({ message: "Location updated successfully in Redis" });
        } else {
            res.status(500).json({ message: "Failed to update location in Redis" });
        }
    } catch (error) {
        console.error("Error updating location:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Passenger requests nearby cabs
const getNearbyCabs = async (req, res) => {
    try {
        const { lat, lng, radius = 10 } = req.query; // default 10 km radius
        if (!lat || !lng) return res.status(400).json({ message: "Lat and lng are required" });

        const nearbyCabs = await redisService.getNearbyCabs(lat, lng, radius);

        if (!nearbyCabs.length) {
            // If no cabs in Redis, seed dynamically and fetch again
            const allCabs = loadCabs();
            await generateDynamicCabs(lat, lng, allCabs); // Seeds into JSON
            // We should also push these newly generated cabs to Redis so they are found next time
            // Let's rely on seedCabs or future driver updates for now, or explicitly seed to Redis:
            for (const cab of allCabs) {
                if (cab.lat && cab.lng) {
                   await redisService.updateDriverLocation(cab.id, cab.lat, cab.lng);
                }
            }
            // re-fetch from Redis
            const retryCabs = await redisService.getNearbyCabs(lat, lng, radius);
            const enrichedCabs = retryCabs.map(cab => ({
                ...cab,
                eta: Math.floor(cab.distance * 3) + 2,
                price: Math.floor(cab.distance * 20) + 50
            }));
            return res.status(200).json({ cabs: enrichedCabs });
        }

        const enrichedCabs = nearbyCabs.map(cab => ({
            ...cab,
            eta: Math.floor(cab.distance * 3) + 2,
            price: Math.floor(cab.distance * 20) + 50
        }));

        res.status(200).json({ cabs: enrichedCabs });
    } catch (error) {
        console.error("Error fetching nearby cabs:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Passenger updates their location (dummy)
const updateUserLocation = async (req, res) => {
    try {
        res.status(200).json({ message: "User location tracked (JSON placeholder)" });
    } catch (error) {
        console.error("Error updating user location:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Seed route to regenerate standard JSON data
const seedCabs = async (req, res) => {
    try {
        const PUNE_LOCATIONS = [ { name: "Shaniwar Wada", coordinates: [73.8553, 18.5195] } ];
        const NASHIK_LOCATIONS = [ { name: "Nashik Center", coordinates: [73.7898, 19.9975] } ];
        const MUMBAI_LOCATIONS = [ { name: "Mumbai Center", coordinates: [72.8777, 19.0760] } ];
        const allLocations = [...PUNE_LOCATIONS, ...NASHIK_LOCATIONS, ...MUMBAI_LOCATIONS];
        
        let driverCount = 0;
        let allCabs = [];

        for (const loc of allLocations) {
            const seeded = await generateDynamicCabs(loc.coordinates[1], loc.coordinates[0], allCabs, false);
            driverCount += seeded.length;
        }

        saveCabs(allCabs);
        res.status(200).json({ message: `Successfully seeded ${driverCount} drivers to JSON` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
};

// Helper to seed cabs dynamically when a user searches an empty area
async function generateDynamicCabs(lat, lng, existingCabs, shouldSave = true) {
    const VEHICLE_TYPES = ['bike', 'mini', 'suv', 'premium', 'sedan', 'minibus'];
    const generateDummyReviews = () => {
        const reviews = ["Great driver!", "Smooth ride", "Very polite.", "Drove safely.", "Excellent experience"];
        const count = Math.floor(Math.random() * 3) + 1;
        const generated = [];
        for(let i=0; i<count; i++) {
            generated.push({
                reviewerName: "Customer " + Math.floor(Math.random() * 1000),
                rating: Math.floor(Math.random() * 2) + 4,
                comment: reviews[Math.floor(Math.random() * reviews.length)]
            });
        }
        return generated;
    };
    
    // Generate between 500m and 3km radius for wider spread
    const generateRandomCoord = (baseLng, baseLat) => {
        const r = (Math.random() * 2500 + 500) / 111000;
        const theta = Math.random() * 2 * Math.PI;
        return { lng: baseLng + r * Math.sin(theta), lat: baseLat + r * Math.cos(theta) };
    };

    const newCabs = [];
    const CABS_PER_TYPE = 3; // Generate 3 cabs per vehicle type for better coverage
    let counter = 0;
    for (let i = 0; i < VEHICLE_TYPES.length; i++) {
        for (let j = 0; j < CABS_PER_TYPE; j++) {
            const coords = generateRandomCoord(Number(lng), Number(lat));
            newCabs.push({
                id: `driver_json_${Date.now()}_${counter}`,
                provider: 'cabgenie',
                category: VEHICLE_TYPES[i],
                driverName: `driver_${Date.now()}_${counter}`,
                rating: Number((Math.random() * 1 + 4).toFixed(1)),
                performanceScore: Math.floor(Math.random() * 20) + 80,
                status: 'available',
                reviews: generateDummyReviews(),
                lat: coords.lat.toString(),
                lng: coords.lng.toString()
            });
            counter++;
        }
    }

    existingCabs.push(...newCabs);
    if (shouldSave) {
        saveCabs(existingCabs);
    }
    return newCabs;
}

module.exports = { updateLocation, getNearbyCabs, updateUserLocation, seedCabs };
