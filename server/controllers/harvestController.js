const HarvestDay = require('../models/HarvestDay');
const { generateHarvestCode } = require('../utils/harvestCode');

const createHarvestDay = async (req, res) => {
  try {
    const { name, cropLabel = '' } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'name is required' });
    }

    let code;
    let attempts = 0;
    do {
      code = generateHarvestCode(cropLabel);
      // eslint-disable-next-line no-await-in-loop
      const exists = await HarvestDay.findOne({ code });
      if (!exists) break;
      attempts += 1;
    } while (attempts < 8);

    if (attempts >= 8) {
      return res.status(500).json({ message: 'Could not generate a unique code' });
    }

    const harvestDay = await HarvestDay.create({
      code,
      name: String(name).trim(),
      cropLabel: String(cropLabel || '').trim(),
      createdBy: req.user._id,
    });

    return res.status(201).json(harvestDay.toPublicJSON());
  } catch (error) {
    console.error('Create harvest day error:', error);
    return res.status(500).json({ message: 'Failed to create harvest day' });
  }
};

const getHarvestDay = async (req, res) => {
  try {
    const code = String(req.params.code || '').toUpperCase().trim();
    const harvestDay = await HarvestDay.findOne({ code, active: true });
    if (!harvestDay) {
      return res.status(404).json({ message: 'Harvest day not found' });
    }
    return res.status(200).json(harvestDay.toPublicJSON());
  } catch (error) {
    console.error('Get harvest day error:', error);
    return res.status(500).json({ message: 'Failed to fetch harvest day' });
  }
};

module.exports = { createHarvestDay, getHarvestDay };
