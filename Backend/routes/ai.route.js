const express = require('express');
const router = express.Router();
const aiController = require('../controller/ai.controller');

router.post('/query', aiController.parseUserQuery);
router.post('/announce', aiController.generateCabAnnouncement);

module.exports = router;
