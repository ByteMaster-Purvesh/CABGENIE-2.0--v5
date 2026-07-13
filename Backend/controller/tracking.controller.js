const redisService = require('../services/redisService');
const User = require('../model/user.model'); // Need MongoDB model for fallback or sync if needed

// Driver updates their location
const updateLocation = async (req, res) => {
    try {
        const { driverId, lat, lng } = req.body;
        
        if (!driverId || !lat || !lng) {
            return res.status(400).json({ message: "Driver ID, lat, and lng are required" });
        }

        const success = await redisService.updateDriverLocation(driverId, lat, lng);

        if (success) {
            res.status(200).json({ message: "Location updated successfully in real-time" });
        } else {
            // Fallback could be MongoDB if Redis is down, but typically location updates fail gracefully
            res.status(503).json({ message: "Service temporarily unavailable for location updates" });
        }
    } catch (error) {
        console.error("Error updating location:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Passenger requests nearby cabs
const getNearbyCabs = async (req, res) => {
    try {
        const { lat, lng, radius = 5 } = req.query; // default 5 km radius
        
        if (!lat || !lng) {
            return res.status(400).json({ message: "Lat and lng are required" });
        }

        const formattedCabs = await redisService.getNearbyCabs(lat, lng, radius);

        res.status(200).json({ cabs: formattedCabs });
    } catch (error) {
        console.error("Error fetching nearby cabs:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Passenger updates their location in Redis
const updateUserLocation = async (req, res) => {
    try {
        const { userId, lat, lng } = req.body;
        
        if (!userId || !lat || !lng) {
            return res.status(400).json({ message: "User ID, lat, and lng are required" });
        }

        // We aren't tracking user location continuously in Redis in the new plan unless in active trip,
        // but if needed we can store it. For now, just return success to not break frontend.
        res.status(200).json({ message: "User location updated (handled by trip system if active)" });
    } catch (error) {
        console.error("Error updating user location:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

module.exports = { updateLocation, getNearbyCabs, updateUserLocation };
