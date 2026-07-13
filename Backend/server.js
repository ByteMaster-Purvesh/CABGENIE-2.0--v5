require('dotenv').config()
const app = require('./src/app.js')
const connectDatabase = require('./config/database.js')
const { connectRedis: connectConfigRedis } = require('./config/redis.js')
const { connectRedis: connectServiceRedis } = require('./services/redisService.js')


const PORT = process.env.PORT || 8000
connectDatabase()
connectConfigRedis()
connectServiceRedis()

console.log("Server starting up...");

const server = app.listen(PORT, ()=> {
    console.log(`\n Server is running no PORT : http://localhost:${PORT}`)
})

// Attach Socket.IO Server
const { setupSocketIO } = require('./services/socketService.js');
setupSocketIO(server);
