const redisService = require('../services/redisService');
const Booking = require('../model/booking.model');

// Create a new booking (stored in Redis initially for active tracking)
const createBooking = async (req, res) => {
    try {
        const { passengerId, pickupLocation, dropLocation, fare } = req.body;

        if (!passengerId || !pickupLocation || !dropLocation) {
            return res.status(400).json({ message: "Passenger ID, pickup, and drop locations are required" });
        }

        // Generate a temporary active booking ID (or you could create MongoDB document first)
        const activeBookingId = `bkg_${Date.now()}_${passengerId}`;

        const bookingData = {
            id: activeBookingId,
            passengerId,
            pickupLocation,
            dropLocation,
            fare: fare || 0,
            status: 'pending',
            createdAt: new Date().toISOString()
        };

        const success = await redisService.saveActiveTrip(activeBookingId, bookingData);

        if (success) {
            res.status(201).json({ message: "Booking created and active", booking: bookingData });
        } else {
            // Fallback: save to MongoDB directly if Redis is down
            const newBooking = await Booking.create({
                passengerId,
                pickupLocation,
                dropLocation,
                fare: fare || 0,
                status: 'pending'
            });
            res.status(201).json({ message: "Booking created (fallback mode)", booking: newBooking });
        }
    } catch (error) {
        console.error("Error creating booking:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Accept a booking (update Redis)
const acceptBooking = async (req, res) => {
    try {
        const { bookingId, driverId } = req.body;
        
        const activeBooking = await redisService.getActiveTrip(bookingId);
        if (!activeBooking) {
            // Check MongoDB fallback
            const existingMongoBooking = await Booking.findById(bookingId);
            if(existingMongoBooking) {
                existingMongoBooking.status = 'accepted';
                existingMongoBooking.driverId = driverId;
                await existingMongoBooking.save();
                return res.status(200).json({ message: "Booking accepted (fallback mode)", booking: existingMongoBooking });
            }
            return res.status(404).json({ message: "Active booking not found" });
        }

        await redisService.updateActiveTripStatus(bookingId, 'accepted');
        // We could also update driverId, but updateActiveTripStatus only updates status in current implementation.
        // Let's re-save the whole trip to ensure driverId is added
        activeBooking.status = 'accepted';
        activeBooking.driverId = driverId;
        await redisService.saveActiveTrip(bookingId, activeBooking);

        res.status(200).json({ message: "Booking accepted", booking: activeBooking });
    } catch (error) {
        console.error("Error accepting booking:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Complete a booking (Move from Redis to MongoDB)
const completeBooking = async (req, res) => {
    try {
        const { bookingId } = req.body;

        const activeBooking = await redisService.getActiveTrip(bookingId);
        if (!activeBooking) {
            // Check if it's already in MongoDB
            const existingMongoBooking = await Booking.findById(bookingId);
            if(existingMongoBooking) {
                existingMongoBooking.status = 'completed';
                await existingMongoBooking.save();
                return res.status(200).json({ message: "Booking completed (fallback mode)", booking: existingMongoBooking });
            }
            return res.status(404).json({ message: "Active booking not found in Redis" });
        }

        // Save to MongoDB as historical/permanent record
        const permanentBooking = await Booking.create({
            passengerId: activeBooking.passengerId,
            driverId: activeBooking.driverId,
            pickupLocation: activeBooking.pickupLocation,
            dropLocation: activeBooking.dropLocation,
            status: 'completed',
            fare: Number(activeBooking.fare)
        });

        // Remove from Redis since it's no longer active
        await redisService.removeActiveTrip(bookingId);

        res.status(200).json({ message: "Booking completed and saved permanently", booking: permanentBooking });
    } catch (error) {
        console.error("Error completing booking:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Get user bookings
const getUserBookings = async (req, res) => {
    try {
        const { passengerId } = req.params;
        if (!passengerId) {
            return res.status(400).json({ message: "Passenger ID is required" });
        }
        
        const bookings = await Booking.find({ passengerId }).sort({ createdAt: -1 });
        res.status(200).json({ message: "Bookings fetched successfully", bookings });
    } catch (error) {
        console.error("Error fetching user bookings:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

module.exports = { createBooking, acceptBooking, completeBooking, getUserBookings };
