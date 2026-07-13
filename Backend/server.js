require('dotenv').config()
const app = require('./src/app.js')
const connectDatabase = require('./config/database.js')
const { connectRedis } = require('./config/redis.js')


const PORT = process.env.PORT || 8000
connectDatabase()
connectRedis()

const server = app.listen(PORT, ()=> {
    console.log(`\n Server is running no PORT : http://localhost:${PORT}`)
})

// Attach Socket.IO Server
const { setupSocketIO } = require('./services/socketService.js');
setupSocketIO(server);