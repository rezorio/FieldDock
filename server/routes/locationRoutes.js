const express = require('express');
const { getRoute } = require('../controllers/locationController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/route', requireAuth, getRoute);

module.exports = router;
