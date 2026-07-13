const mongoose = require('mongoose');
const Transaction = require('./model/transaction.model');
const User = require('./model/user.model');
require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

async function seedTransactions() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB.");

        const user = await User.findOne();
        if (!user) {
            console.log("No user found. Please login to the app first to create a user.");
            process.exit(1);
        }

        const userId = user._id;

        const dummyTransactions = [
            {
                userId,
                amount: 1500,
                type: 'credit',
                description: 'Added money via UPI',
                status: 'completed',
                createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
            },
            {
                userId,
                amount: 350,
                type: 'debit',
                description: 'Ride to Airport',
                status: 'completed',
                createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
            },
            {
                userId,
                amount: 500,
                type: 'credit',
                description: 'Promo Code WELCOME500 Applied',
                status: 'completed',
                createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000) // 12 hours ago
            },
            {
                userId,
                amount: 120,
                type: 'debit',
                description: 'Ride to Office',
                status: 'completed',
                createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
            }
        ];

        await Transaction.insertMany(dummyTransactions);
        console.log("Dummy transactions seeded successfully!");
        process.exit(0);
    } catch (error) {
        console.error("Error seeding:", error);
        process.exit(1);
    }
}

seedTransactions();
