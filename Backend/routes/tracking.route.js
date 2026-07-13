const express = require('express');
const { updateLocation, getNearbyCabs, updateUserLocation, seedCabs } = require('../controller/tracking.controller');

const trackingRouter = express.Router();

trackingRouter.post('/update', updateLocation);
trackingRouter.get('/nearby', getNearbyCabs);
trackingRouter.post('/user/update', updateUserLocation);
trackingRouter.get('/seed', seedCabs);


module.exports = trackingRouter;
