/**
 * Derive plain-language dispatch status for the shared status strip.
 * Optional truckEtaMinutes can refine "Truck en route".
 */
const deriveHarvestStatus = (room, { truckEtaMinutes = null } = {}) => {
  if (!room) return 'Join a harvest day';
  if (!room.gate) return 'Set a loading gate';
  if (room.truckArrivedAt) return 'Truck at gate';
  if (room.binReadyAt) {
    const waitedMin = Math.max(0, Math.floor((Date.now() - room.binReadyAt) / 60000));
    if (truckEtaMinutes != null && Number.isFinite(truckEtaMinutes)) {
      return `Truck en route · ETA ${Math.round(truckEtaMinutes)} min`;
    }
    return `Bins ready · waiting ${waitedMin} min`;
  }
  return 'Waiting for bins';
};

module.exports = { deriveHarvestStatus };
