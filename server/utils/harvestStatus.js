/**
 * Derive plain-language dispatch status for the shared status strip.
 */
const deriveHarvestStatus = (room, { truckEtaMinutes = null } = {}) => {
  if (!room) return 'Join a harvest day';
  if (!room.gate) return '1/4 · Set a loading gate';
  if (room.truckArrivedAt) {
    const who = room.truckArrivedBy?.displayName;
    return who
      ? `4/4 · ${who} at gate — load fruit, then finish`
      : '4/4 · Truck at gate — load fruit, then finish';
  }
  if (room.binReadyAt) {
    const waitedMin = Math.max(0, Math.floor((Date.now() - room.binReadyAt) / 60000));
    if (truckEtaMinutes != null && Number.isFinite(truckEtaMinutes)) {
      return `3/4 · Truck en route · ETA ${Math.round(truckEtaMinutes)} min`;
    }
    return `3/4 · Bins ready · waiting ${waitedMin} min for truck`;
  }
  return '2/4 · Waiting for Bin Ready';
};

module.exports = { deriveHarvestStatus };
