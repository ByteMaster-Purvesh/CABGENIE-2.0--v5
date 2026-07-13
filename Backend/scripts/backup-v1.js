const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI;

async function backup() {
    try {
        console.log('Using existing MongoDB connection for Backup...');

        const collections = await mongoose.connection.db.listCollections().toArray();
        const backupData = {};

        for (const collectionInfo of collections) {
            const collectionName = collectionInfo.name;
            console.log(`Backing up ${collectionName}...`);
            const data = await mongoose.connection.db.collection(collectionName).find({}).toArray();
            backupData[collectionName] = data;
        }

        const backupPath = path.join(__dirname, 'backup-v1.json');
        fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
        
        console.log(`Backup completed successfully to ${backupPath}`);
    } catch (error) {
        console.error('Backup failed:', error);
    }
}

module.exports = backup;
