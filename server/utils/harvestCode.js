const READABLE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const randomChunk = (length) => {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += READABLE[Math.floor(Math.random() * READABLE.length)];
  }
  return out;
};

/**
 * Yellable harvest code, e.g. MANGO-7K2 or FIELD-4NX
 */
const generateHarvestCode = (cropLabel = '') => {
  const cleaned = String(cropLabel || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);

  const prefix = cleaned.length >= 3 ? cleaned.slice(0, 5) : 'FIELD';
  return `${prefix}-${randomChunk(3)}`;
};

module.exports = { generateHarvestCode };
