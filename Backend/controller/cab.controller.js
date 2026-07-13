const crypto = require('crypto');
const { getRedisClient } = require('../services/redisService');
const redisServiceFull = require('../services/redisService');

console.log("=== DEBUG START ===");
console.log("Full redisService import:", redisServiceFull);
console.log("getRedisClient TYPE:", typeof getRedisClient);
if (redisServiceFull && redisServiceFull.getRedisClient) {
    console.log("redisServiceFull.getRedisClient TYPE:", typeof redisServiceFull.getRedisClient);
}
console.log("=== DEBUG END ===");

// Helper for Haversine distance
function getDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371; 
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
        Math.sin(dLon / 2) * Math.sin(dLon / 2); 
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
    return R * c; 
}

const searchRidesV2 = async (req, res) => {
    try {
        const { lat, lng, destLat, destLng, pickupName, dropName, radius = 50, vehicleType, distance = 10, luggage = 0 } = req.query;

        if (!lat || !lng || !destLat || !destLng) {
            return res.status(400).json({ success: false, message: 'Source and Destination lat/lng are required' });
        }

        const latitude = parseFloat(lat);
        const longitude = parseFloat(lng);
        const dLat = parseFloat(destLat);
        const dLng = parseFloat(destLng);
        const routeDistance = parseFloat(distance); 
        const maxDistanceMeters = parseFloat(radius) * 1000;

        const rideOffers = [
            {
                rideOfferId: crypto.randomUUID(),
                provider: 'Ola',
                vehicleType: 'auto',
                fare: 231, // exact from screenshot: 231.40
                eta: 1,
                distance: routeDistance,
                driverRating: 4.8,
                providerRating: 4.5,
                seatCapacity: 3,
                luggageCapacity: 0,
                routeDetails: 'Standard Live Routing',
                etfScore: 88,
                recommendationReason: "Standard Availability",
            },
            {
                rideOfferId: crypto.randomUUID(),
                provider: 'Uber',
                vehicleType: 'sedan',
                fare: 371, // exact from screenshot: 371.64
                eta: 4,
                distance: routeDistance,
                driverRating: 4.7,
                providerRating: 4.6,
                seatCapacity: 4,
                luggageCapacity: 2,
                routeDetails: 'Standard Live Routing',
                etfScore: 92,
                recommendationReason: "Affordable compact AC rides",
            },
            {
                rideOfferId: crypto.randomUUID(),
                provider: 'Rapido',
                vehicleType: 'bike',
                fare: 116, // exact from screenshot: 116.46
                eta: 7,
                distance: routeDistance,
                driverRating: 4.9,
                providerRating: 4.4,
                seatCapacity: 1,
                luggageCapacity: 0,
                routeDetails: 'Standard Live Routing',
                etfScore: 85,
                recommendationReason: "Cheaper",
            },
            {
                rideOfferId: crypto.randomUUID(),
                provider: 'Uber',
                vehicleType: 'premium',
                fare: 445, // exact from screenshot: 445.49
                eta: 5,
                distance: routeDistance,
                driverRating: 4.9,
                providerRating: 4.8,
                seatCapacity: 4,
                luggageCapacity: 3,
                routeDetails: 'Standard Live Routing',
                etfScore: 95,
                recommendationReason: "Good deal",
            }
        ];

        // 6. MCP Output Format
        const mcpResults = rideOffers.map(o => {
            const { _driverId, _vehicleId, _providerId, rideOfferId, ...mcpData } = o;
            return { id: rideOfferId, ...mcpData };
        });

        const pickupText = pickupName || 'Unknown Pickup';
        const dropText = dropName || 'Unknown Drop';

        const finalPickup = `${pickupText} (${latitude}, ${longitude})`;
        const finalDrop = `${dropText} (${dLat}, ${dLng})`;

        res.status(200).json({
            pickup: finalPickup,
            drop: finalDrop,
            results: mcpResults
        });

    } catch (error) {
        console.error('Error in searchRidesV2:', error);
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

module.exports = {
    searchCabs: searchRidesV2 // Map to old name for route compatibility
};
