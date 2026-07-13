const express = require('express');
const router = express.Router();
const cabController = require('../controller/cab.controller');

router.get('/search', cabController.searchCabs);

module.exports = router;
