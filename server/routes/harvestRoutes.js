const express = require('express');
const { createHarvestDay, getHarvestDay } = require('../controllers/harvestController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/', requireAuth, createHarvestDay);
router.get('/:code', requireAuth, getHarvestDay);

module.exports = router;
