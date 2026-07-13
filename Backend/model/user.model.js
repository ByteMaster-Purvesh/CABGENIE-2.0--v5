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
    profileIMG: {
        type: String,
        default: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png'
    },
    // Driver-specific fields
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
    }
}, { timestamps: true })

const userModel = mongoose.model('User', userSchema)

module.exports = userModel