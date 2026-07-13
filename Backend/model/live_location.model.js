const mongoose = require('mongoose');

const liveLocationSchema = new mongoose.Schema({
    driverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Driver',
        required: true
    },
    providerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Provider',
        required: true
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            required: true
        }
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

liveLocationSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('LiveLocation', liveLocationSchema);
