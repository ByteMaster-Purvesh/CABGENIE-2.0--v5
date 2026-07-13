const mongoose = require('mongoose');
const PromoCode = require('./model/promocode.model');
require('dotenv').config();

async function seed() {
    await mongoose.connect(process.env.MONGODB_URI);
    
    // Add WELCOME500 code
    await PromoCode.findOneAndUpdate(
        { code: 'WELCOME500' },
        { discountAmount: 500, maxUsage: 100, isActive: true },
        { upsert: true, new: true }
    );
    
    console.log("Promo code WELCOME500 seeded successfully!");
    process.exit(0);
}

seed();
