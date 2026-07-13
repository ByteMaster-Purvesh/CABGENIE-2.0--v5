const mongoose = require('mongoose');

const cabSchema = new mongoose.Schema({
    provider: { 
        type: String, 
        required: true,
        enum: ['CABGENIE', 'Uber', 'Ola', 'Meru']
    },
    vehicleType: {
        id: { type: String, required: true },
        name: { type: String, required: true },
        capacity: { type: Number, required: true },
        baseFare: { type: Number, required: true },
        perKmFare: { type: Number, required: true },
        desc: { type: String }
    },
    rating: { type: Number, default: 4.5 },
    eta: { type: Number, default: 5 },
    driver: {
        name: { type: String, required: true },
        rating: { type: Number, required: true },
        phone: { type: String, required: true },
        image: { type: String }
    },
    currentLocation: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], required: true } // [longitude, latitude]
    },
    isAvailable: { type: Boolean, default: true }
}, {
    timestamps: true
});

cabSchema.index({ currentLocation: '2dsphere' });

module.exports = mongoose.model('Cab', cabSchema);
