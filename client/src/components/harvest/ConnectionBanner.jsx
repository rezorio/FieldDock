import React from 'react';

const ConnectionBanner = ({ connected }) => {
  if (connected) return null;
  return (
    <div className="bg-alert px-4 py-2 text-center text-sm font-medium text-paper">
      Reconnecting… check your signal
    </div>
  );
};

export default ConnectionBanner;
