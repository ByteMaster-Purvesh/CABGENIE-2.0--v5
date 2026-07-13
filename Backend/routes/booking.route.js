const express = require('express');
const { createBooking, acceptBooking, completeBooking } = require('../controller/booking.controller');

const bookingRouter = express.Router();

bookingRouter.post('/create', createBooking);
bookingRouter.post('/accept', acceptBooking);
bookingRouter.post('/complete', completeBooking);

module.exports = bookingRouter;
