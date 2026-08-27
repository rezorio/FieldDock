export const ROLES = [
  { value: 'farm_lead', label: 'Farm lead' },
  { value: 'picker', label: 'Picker' },
  { value: 'loader', label: 'Loader' },
  { value: 'truck', label: 'Truck' },
];

export const roleLabel = (role) => ROLES.find((r) => r.value === role)?.label || role;

export const roleColor = (role) => {
  switch (role) {
    case 'farm_lead':
      return '#D4A017';
    case 'picker':
      return '#3F6B4D';
    case 'loader':
      return '#8B8378';
    case 'truck':
      return '#2F5D62';
    default:
      return '#1C1917';
  }
};

export const STALE_MS = 45000;

export const isMemberStale = (member) => {
  if (!member?.lastSeenAt) return true;
  return Date.now() - member.lastSeenAt > STALE_MS;
};

export const formatWait = (binReadyAt) => {
  if (!binReadyAt) return null;
  const mins = Math.max(0, Math.floor((Date.now() - binReadyAt) / 60000));
  return mins;
};
