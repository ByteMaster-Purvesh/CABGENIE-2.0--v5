const express = require('express')
const cookieParser = require('cookie-parser')
const cors = require('cors')
const app = express()

app.use(express.json())
app.use(cookieParser())
app.use(cors({
    credentials: true,
    origin: ["http://localhost:5173", "http://localhost:8080", "http://localhost:8081"]
}))

const authRoutes = require('../routes/auth.route.js')
const trackingRoutes = require('../routes/tracking.route.js')
const bookingRoutes = require('../routes/booking.route.js')
const cabRoutes = require('../routes/cab.route.js')
const aiRoutes = require('../routes/ai.route.js')

app.use('/api/auth', authRoutes)
app.use('/api/tracking', trackingRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/cabs', cabRoutes)
app.use('/api/ai', aiRoutes)

module.exports = app