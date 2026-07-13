const express = require('express')
const cookieParser = require('cookie-parser')
const path = require("path");
const cors = require('cors')
const app = express()
const dns = require('dns')

// Override default DNS servers to fix SRV resolution issues on some ISPs
dns.setServers(['8.8.8.8', '1.1.1.1'])

app.use(express.json())
app.use(express.static(path.join(__dirname, "..", "Public")));
app.use(cookieParser())
app.use(cors({
    credentials: true,
    origin: ["http://localhost:5173", "http://localhost:8080", "http://localhost:8081","https://cabgenie-live.onrender.com/","http://localhost:8000"]
}))

const authRoutes = require('../routes/auth.route.js')
const trackingRoutes = require('../routes/tracking.route.js')
const bookingRoutes = require('../routes/booking.route.js')
const cabRoutes = require('../routes/cab.route.js')
const aiRoutes = require('../routes/ai.route.js')
const walletRoutes = require('../routes/wallet.route.js')
const userRoutes = require('../routes/user.route.js')

const ttsRoutes = require('../routes/tts.js')

app.use('/api/auth', authRoutes)
app.use('/api/tracking', trackingRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/cabs', cabRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/wallet', walletRoutes)
app.use('/api/users', userRoutes)
app.use('/api/tts', ttsRoutes)

app.get("*name", (req, res) => {
    res.sendFile(
        path.join(__dirname, "..", "Public/index.html")
    );
});

module.exports = app