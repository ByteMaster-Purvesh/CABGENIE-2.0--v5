const express = require('express');
const { searchCabs } = require('../controller/cab.controller');

const router = express.Router();

router.get('/search', searchCabs);

module.exports = router;
