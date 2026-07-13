const Cab = require('../model/cab.model');

const searchCabs = async (req, res) => {
    try {
        const { lat, lng, radius = 50, vehicleType } = req.query;

        if (!lat || !lng) {
            return res.status(400).json({ success: false, message: 'Latitude and longitude are required' });
        }

        const latitude = parseFloat(lat);
        const longitude = parseFloat(lng);
        const maxDistance = parseFloat(radius); // Assume km for Redis
        
        // 1. Check Redis first (ultra-fast, active drivers only)
        const redisService = require('../services/redisService');
        const activeCabs = await redisService.getNearbyCabs(latitude, longitude, maxDistance);
        
        // If we found cabs in Redis, fetch their full profiles from MongoDB if needed,
        // or just return the lightweight Redis data
        if (activeCabs && activeCabs.length > 0) {
            // For a production app, you might map driverId to fetch full Cab data from Mongo here
            // For now, we return the Redis data which has location & distance
            return res.status(200).json({ success: true, count: activeCabs.length, source: 'redis', data: activeCabs });
        }

        // 2. Fallback to MongoDB (historical/offline drivers, or if Redis is down)
        const maxDistanceMeters = maxDistance * 1000;

        let query = {
            currentLocation: {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [longitude, latitude] // MongoDB expects [lng, lat]
                    },
                    $maxDistance: maxDistance
                }
            },
            isAvailable: true
        };

        if (vehicleType && vehicleType !== 'any') {
            query['vehicleType.id'] = vehicleType;
        }

        const cabs = await Cab.find(query);

        res.status(200).json({ success: true, count: cabs.length, data: cabs });
    } catch (error) {
        console.error('Error in searchCabs:', error);
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

module.exports = {
    searchCabs
};
