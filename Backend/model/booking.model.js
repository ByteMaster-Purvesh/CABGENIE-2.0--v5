const mongoose = require('mongoose')

const bookingSchema = new mongoose.Schema({
    passengerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    driverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    pickupLocation: {
        type: String,
        required: true
    },
    dropLocation: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'completed', 'cancelled'],
        default: 'pending'
    },
    fare: {
        type: Number,
        default: 0
    },
    // V2 Fields
    rideOfferId: {
        type: String, // String because it's sourced from Redis cache
        default: null
    },
    routeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Route',
        default: null
    },
    vehicleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vehicle',
        default: null
    },
    providerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Provider',
        default: null
    },
    v2DriverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Driver',
        default: null
    },
    snapshot: {
        fare: Number,
        eta: Number,
        driverName: String,
        vehicleDetails: String,
        providerName: String
    }
}, { timestamps: true })

const bookingModel = mongoose.model('Booking', bookingSchema)

module.exports = bookingModel
