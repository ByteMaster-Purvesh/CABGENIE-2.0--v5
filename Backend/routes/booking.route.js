const express = require('express');
const { createBooking, acceptBooking, completeBooking, getUserBookings } = require('../controller/booking.controller');

const bookingRouter = express.Router();

bookingRouter.post('/create', createBooking);
bookingRouter.post('/accept', acceptBooking);
bookingRouter.post('/complete', completeBooking);
bookingRouter.get('/user/:passengerId', getUserBookings);

module.exports = bookingRouter;
