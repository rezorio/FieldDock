/**
 * Smoke test FieldDock auth + harvest day REST (uses in-memory Mongo).
 * Run: node scripts/smoke-test.js
 */
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const axios = require('axios');

const run = async () => {
  process.env.JWT_SECRET = 'smoke-test-secret';
  process.env.CLIENT_ORIGIN = 'http://localhost:3000';

  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri();

  await mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    useCreateIndex: true,
  });

  // Load app pieces after env is set
  const express = require('express');
  const cors = require('cors');
  const authRoutes = require('../routes/authRoutes');
  const harvestRoutes = require('../routes/harvestRoutes');
  const locationRoutes = require('../routes/locationRoutes');

  const app = express();
  app.use(cors({ origin: true }));
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/harvest-days', harvestRoutes);
  app.use('/api/locations', locationRoutes);

  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const reg = await axios.post(`${base}/api/auth/register`, {
      email: 'lead@fielddock.test',
      password: 'secret12',
      displayName: 'Ana Lead',
      defaultRole: 'farm_lead',
      phone: '+63000000000',
    });
    if (!reg.data.token) throw new Error('No token on register');

    const truck = await axios.post(`${base}/api/auth/register`, {
      email: 'truck@fielddock.test',
      password: 'secret12',
      displayName: 'Ben Truck',
      defaultRole: 'truck',
      truckLabel: 'Red Isuzu',
      phone: '+63000000001',
    });

    const day = await axios.post(
      `${base}/api/harvest-days`,
      { name: 'Block B morning', cropLabel: 'Mango' },
      { headers: { Authorization: `Bearer ${reg.data.token}` } }
    );
    if (!day.data.code || !day.data.code.includes('-')) {
      throw new Error(`Bad code: ${day.data.code}`);
    }

    const fetched = await axios.get(`${base}/api/harvest-days/${day.data.code}`, {
      headers: { Authorization: `Bearer ${truck.data.token}` },
    });
    if (fetched.data.name !== 'Block B morning') throw new Error('Fetch mismatch');

    const me = await axios.get(`${base}/api/auth/me`, {
      headers: { Authorization: `Bearer ${truck.data.token}` },
    });
    if (me.data.user.truckLabel !== 'Red Isuzu') throw new Error('truckLabel missing');

    console.log('SMOKE OK');
    console.log('  code:', day.data.code);
    console.log('  roles: farm_lead + truck registered');
  } finally {
    server.close();
    await mongoose.disconnect();
    await mongod.stop();
  }
};

run().catch((err) => {
  console.error('SMOKE FAIL', err.response?.data || err.message);
  process.exit(1);
});
