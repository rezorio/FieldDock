const axios = require('axios');

exports.calculateDistanceAndETA = async (origin, destination) => {
  const apiKey = process.env.ORS_API_KEY;
  if (!apiKey) {
    throw new Error('ORS_API_KEY is not configured');
  }

  const url = 'https://api.openrouteservice.org/v2/matrix/driving-car';

  const response = await axios.post(
    url,
    {
      locations: [
        [origin.lng, origin.lat],
        [destination.lng, destination.lat],
      ],
      metrics: ['distance', 'duration'],
      units: 'km',
    },
    {
      headers: {
        Authorization: apiKey,
        'Content-Type': 'application/json',
      },
    }
  );

  const distanceKm = response.data.distances[0][1];
  const durationSec = response.data.durations[0][1];

  return {
    distance: `${distanceKm.toFixed(2)} km`,
    duration: `${Math.round(durationSec / 60)} mins`,
    durationMinutes: Math.round(durationSec / 60),
  };
};

exports.getRoute = async (req, res) => {
  const { start, end } = req.body;
  const apiKey = process.env.ORS_API_KEY;

  if (!start?.lat || !start?.lng || !end?.lat || !end?.lng) {
    return res.status(400).json({ message: 'start and end with lat/lng are required' });
  }

  if (!apiKey) {
    return res.status(503).json({ message: 'ORS_API_KEY is not configured' });
  }

  const url = 'https://api.openrouteservice.org/v2/directions/driving-car/geojson';

  try {
    const response = await axios.post(
      url,
      {
        coordinates: [
          [start.lng, start.lat],
          [end.lng, end.lat],
        ],
      },
      {
        headers: {
          Authorization: apiKey,
          'Content-Type': 'application/json',
        },
      }
    );
    return res.json(response.data);
  } catch (error) {
    return res.status(500).json({
      message: 'Error fetching route',
      error: error.response?.data || error.message,
    });
  }
};
