const mongoose = require('mongoose')


const dataBaseConnection = async () => {
    try {
        const db = await mongoose.connect(
            process.env.DATABASE_URI,
            {
                serverSelectionTimeoutMS: 30000,
                socketTimeoutMS: 45000
            }
        );

        console.log(
            "MongoDB Connected:",
            db.connection.host
        );

    } catch (error) {
        console.error(
            "MongoDB Error:",
            error
        );
    }
};

module.exports = dataBaseConnection