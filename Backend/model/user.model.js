const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [true, 'Username is required'],
        unique: [true, 'Username already exist']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: [true, 'Email already exist']
    },
    password: {
        type: String,
        required: [true, 'Password is required']
    },
    role: {
        type: String,
        enum: ['passenger', 'driver', 'admin'],
        default: 'passenger'
    },
    phoneNumber: {
        type: String,
        default: ''
    },
    address: {
        type: String,
        default: ''
    },
    profileIMG: {
        type: String,
        default: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png'
    },
    // @deprecated - Driver-specific fields moved to Driver and Vehicle models (V2)
    providerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Provider',
        default: null
    },
    rating: {
        type: Number,
        default: 4.5
    },
    performanceScore: {
        type: Number,
        default: 0
    },
    feedbackReviews: [{
        reviewerName: String,
        rating: Number,
        comment: String,
        date: { type: Date, default: Date.now }
    }],
    vehicleType: {
        type: String,
        default: ''
    },
    vehicleNumber: {
        type: String,
        default: ''
    },
    isAvailable: {
        type: Boolean,
        default: false
    },
    wallet: {
        balance: {
            type: Number,
            default: 0
        }
    },
    savedPlaces: {
        home: { type: String, default: '' },
        work: { type: String, default: '' },
        favorite: { type: String, default: '' }
    }
}, { timestamps: true })

const userModel = mongoose.model('User', userSchema)

module.exports = userModel