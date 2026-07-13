const express = require('express');
const { updateLocation, getNearbyCabs, updateUserLocation } = require('../controller/tracking.controller');

const trackingRouter = express.Router();

trackingRouter.post('/update', updateLocation);
trackingRouter.get('/nearby', getNearbyCabs);
trackingRouter.post('/user/update', updateUserLocation);


module.exports = trackingRouter;
