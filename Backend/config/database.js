const mongoose = require('mongoose')

const dataBaseConnection = async () => {
    try {
        const databaseConnectionInstance = await mongoose.connect(`${process.env.DATABASE_URI}/Cabgenie`)
        console.log(`\n DataBase Connecting successfully: On the host Instance : ${databaseConnectionInstance.connection.host}`)
    } catch (error) {
        console.log(`\n Database fail to Connection with Error : ${error}`)
    }
}

module.exports = dataBaseConnection