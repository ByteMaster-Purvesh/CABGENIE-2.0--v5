const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI;

async function rollback() {
    try {
        const backupPath = path.join(__dirname, 'backup-v1.json');
        if (!fs.existsSync(backupPath)) {
            console.error('No backup file found at', backupPath);
            process.exit(1);
        }

        const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));

        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB for Rollback...');

        const collections = Object.keys(backupData);

        // Clear existing collections and restore from backup
        for (const collectionName of collections) {
            console.log(`Restoring ${collectionName}...`);
            const collection = mongoose.connection.db.collection(collectionName);
            await collection.deleteMany({});
            
            const data = backupData[collectionName];
            
            // Fix ObjectIds from JSON representation back to MongoDB ObjectIds and Dates
            const BSON = require('bson');
            const EJSON = require('bson-ext');
            // Since we used standard JSON.stringify, we need to map string IDs if needed. 
            // Actually, we'll just insert raw data. Mongoose driver handles _id mostly fine.
            // But if it fails, we will need to re-parse ObjectIds.
            
            // Mongoose driver might complain if `_id` is a string instead of ObjectId.
            const parsedData = data.map(doc => {
                if (doc._id && typeof doc._id === 'string' && doc._id.length === 24) {
                    doc._id = new mongoose.Types.ObjectId(doc._id);
                }
                return doc;
            });

            if (parsedData.length > 0) {
                await collection.insertMany(parsedData);
            }
        }

        console.log('Rollback completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('Rollback failed:', error);
        process.exit(1);
    }
}

rollback();
