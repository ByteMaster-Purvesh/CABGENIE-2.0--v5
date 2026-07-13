require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcrypt')
const userModel = require('./model/user.model')
const bookingModel = require('./model/booking.model')
const cabModel = require('./model/cab.model')
const connectDatabase = require('./config/database')

const seedDatabase = async () => {
    try {
        await connectDatabase()
        console.log('Clearing existing data...')
        await userModel.deleteMany({})
        await bookingModel.deleteMany({})
        await cabModel.deleteMany({})

        console.log('Inserting dummy users...')
        const hashPassword = await bcrypt.hash('password123', 10)

        const passenger1 = await userModel.create({
            username: 'john_doe',
            email: 'john@example.com',
            password: hashPassword,
            role: 'passenger',
            phoneNumber: '1234567890'
        })

        const passenger2 = await userModel.create({
            username: 'jane_smith',
            email: 'jane@example.com',
            password: hashPassword,
            role: 'passenger',
            phoneNumber: '0987654321'
        })

        console.log('Inserting dummy drivers...')
        const driver1 = await userModel.create({
            username: 'mike_driver',
            email: 'mike@example.com',
            password: hashPassword,
            role: 'driver',
            phoneNumber: '5551234567',
            vehicleType: 'Sedan',
            vehicleNumber: 'ABC-1234',
            isAvailable: true
        })

        const driver2 = await userModel.create({
            username: 'sarah_driver',
            email: 'sarah@example.com',
            password: hashPassword,
            role: 'driver',
            phoneNumber: '5559876543',
            vehicleType: 'SUV',
            vehicleNumber: 'XYZ-9876',
            isAvailable: true
        })

        console.log('Inserting dummy bookings...')
        await bookingModel.create({
            passengerId: passenger1._id,
            driverId: driver1._id,
            pickupLocation: 'Central Park',
            dropLocation: 'Times Square',
            status: 'completed',
            fare: 25.50
        })

        await bookingModel.create({
            passengerId: passenger2._id,
            driverId: driver2._id,
            pickupLocation: 'JFK Airport',
            dropLocation: 'Brooklyn Bridge',
            status: 'accepted',
            fare: 45.00
        })

        console.log('Inserting dummy cabs...')
        const providers = ['CABGENIE', 'Uber', 'Ola', 'Meru']
        const vehicleTypes = [
            { id: 'mini', name: 'Mini', capacity: 4, baseFare: 50, perKmFare: 12, desc: 'Compact hatchbacks for quick city rides' },
            { id: 'sedan', name: 'Sedan', capacity: 4, baseFare: 70, perKmFare: 15, desc: 'Comfortable sedans for longer journeys' },
            { id: 'suv', name: 'SUV', capacity: 6, baseFare: 100, perKmFare: 20, desc: 'Spacious SUVs for family and group trips' },
            { id: 'luxury', name: 'Luxury', capacity: 4, baseFare: 200, perKmFare: 40, desc: 'Premium cars for special occasions' }
        ]
        const cityCenters = [
            { name: 'Nashik', lat: 19.9975, lng: 73.7898 },
            { name: 'Mumbai', lat: 19.0760, lng: 72.8777 },
            { name: 'Pune', lat: 18.5204, lng: 73.8567 },
            { name: 'Delhi', lat: 28.6139, lng: 77.2090 },
            { name: 'Goa', lat: 15.4909, lng: 73.8278 },
            { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
            { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
            { name: 'Shirdi', lat: 19.7645, lng: 74.4762 },
            { name: 'Somnath', lat: 20.9060, lng: 70.3642 },
            { name: 'Srisailam', lat: 16.0734, lng: 78.8687 },
            { name: 'Ujjain', lat: 23.1793, lng: 75.7849 },
            { name: 'Khandwa', lat: 21.8257, lng: 76.3526 },
            { name: 'Kedarnath', lat: 30.7346, lng: 79.0669 },
            { name: 'Varanasi', lat: 25.3176, lng: 82.9739 },
            { name: 'Trimbakeshwar', lat: 19.9320, lng: 73.5307 },
            { name: 'Bhimashankar', lat: 19.0720, lng: 73.5360 }
        ]

        const cabsToInsert = []
        for (let i = 0; i < 500; i++) {
            const city = cityCenters[Math.floor(Math.random() * cityCenters.length)]
            // Random offset roughly up to ~20km (1 deg approx 111km)
            const latOffset = (Math.random() - 0.5) * 0.3
            const lngOffset = (Math.random() - 0.5) * 0.3
            
            const provider = providers[Math.floor(Math.random() * providers.length)]
            const vType = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)]
            
            cabsToInsert.push({
                provider,
                vehicleType: vType,
                rating: Math.round((4 + Math.random() * 0.9) * 10) / 10,
                eta: Math.floor(Math.random() * 20) + 2,
                driver: {
                    name: `Driver ${i+1}`,
                    rating: Math.round((4 + Math.random() * 0.9) * 10) / 10,
                    phone: '9876543210'
                },
                currentLocation: {
                    type: 'Point',
                    coordinates: [city.lng + lngOffset, city.lat + latOffset]
                },
                isAvailable: true
            })
        }
        await cabModel.insertMany(cabsToInsert)

        console.log('Database seeded successfully!')
        process.exit(0)
    } catch (error) {
        console.error('Error seeding database:', error)
        process.exit(1)
    }
}

seedDatabase()
