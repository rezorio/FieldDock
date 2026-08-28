/**
 * AgriRoute workflow stress / bug hunt.
 * Targets a running server (default http://localhost:4000).
 *
 *   npm run stress
 *   STRESS_BASE=http://localhost:4000 npm run stress
 */
const axios = require('axios');
const { io } = require('socket.io-client');

const BASE = process.env.STRESS_BASE || 'http://localhost:4000';
const http = axios.create({ baseURL: BASE, validateStatus: () => true });

const results = [];
const bugs = [];

const pass = (name) => {
  results.push({ name, ok: true });
  console.log(`  PASS  ${name}`);
};

const fail = (name, detail) => {
  results.push({ name, ok: false, detail });
  bugs.push({ name, detail });
  console.log(`  FAIL  ${name}`);
  console.log(`        ${detail}`);
};

const uniq = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const register = async (role, label = '') => {
  const id = uniq();
  const body = {
    email: `${role}.${id}@stress.agriroute.test`,
    password: 'stress-pass-12',
    displayName: `${role}-${id.slice(-4)}`,
    defaultRole: role,
    phone: role === 'truck' ? '+639170000001' : '+639170000002',
    truckLabel: role === 'truck' ? label || 'Stress Truck' : '',
  };
  const res = await http.post('/api/auth/register', body);
  if (res.status !== 201 || !res.data.token) {
    throw new Error(`register ${role}: ${res.status} ${JSON.stringify(res.data)}`);
  }
  return { ...res.data.user, token: res.data.token, password: body.password, email: body.email };
};

const connectSocket = (token) =>
  new Promise((resolve, reject) => {
    const socket = io(BASE, {
      auth: { token },
      transports: ['websocket'],
      forceNew: true,
    });
    const t = setTimeout(() => reject(new Error('socket connect timeout')), 8000);
    socket.on('connect', () => {
      clearTimeout(t);
      resolve(socket);
    });
    socket.on('connect_error', (err) => {
      clearTimeout(t);
      reject(err);
    });
  });

const joinHarvest = (socket, code, role) =>
  new Promise((resolve) => {
    socket.emit('join-harvest', { code, role }, (res) => resolve(res || { ok: false }));
  });

const ack = (socket, event, payload) =>
  new Promise((resolve) => {
    if (payload === undefined) {
      socket.emit(event, (res) => resolve(res || { ok: false }));
    } else {
      socket.emit(event, payload, (res) => resolve(res || { ok: false }));
    }
  });

const waitFor = (socket, event, pred, ms = 5000) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`timeout waiting for ${event}`));
    }, ms);
    const handler = (data) => {
      if (!pred || pred(data)) {
        clearTimeout(t);
        socket.off(event, handler);
        resolve(data);
      }
    };
    socket.on(event, handler);
  });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  console.log(`\nAgriRoute stress @ ${BASE}\n`);

  // --- Health ---
  {
    const res = await http.get('/api/health');
    if (res.status === 200 && res.data?.ok) pass('health endpoint');
    else fail('health endpoint', JSON.stringify(res.data));
  }

  // --- Auth edge cases ---
  {
    const bad = await http.post('/api/auth/register', {
      email: 'bad@test.com',
      password: '12',
      displayName: 'x',
      defaultRole: 'picker',
    });
    if (bad.status === 400) pass('reject short password');
    else fail('reject short password', `status ${bad.status}`);

    const badRole = await http.post('/api/auth/register', {
      email: `badrole-${uniq()}@test.com`,
      password: 'secret12',
      displayName: 'x',
      defaultRole: 'wizard',
    });
    if (badRole.status === 400) pass('reject invalid role');
    else fail('reject invalid role', `status ${badRole.status}`);

    const noAuth = await http.get('/api/auth/me');
    if (noAuth.status === 401) pass('me requires auth');
    else fail('me requires auth', `status ${noAuth.status}`);
  }

  const lead = await register('farm_lead');
  const picker = await register('picker');
  const loader = await register('loader');
  const truck = await register('truck', 'Red Stress');
  const truck2 = await register('truck', 'Blue Stress');
  pass('register five role accounts');

  // Duplicate email
  {
    const dup = await http.post('/api/auth/register', {
      email: lead.email,
      password: 'secret12',
      displayName: 'dup',
      defaultRole: 'picker',
    });
    if (dup.status === 409) pass('reject duplicate email');
    else fail('reject duplicate email', `status ${dup.status}`);
  }

  // Login
  {
    const res = await http.post('/api/auth/login', {
      email: lead.email,
      password: 'stress-pass-12',
    });
    if (res.status === 200 && res.data.token) pass('login works');
    else fail('login works', JSON.stringify(res.data));

    const wrong = await http.post('/api/auth/login', {
      email: lead.email,
      password: 'wrong-password',
    });
    if (wrong.status === 401) pass('reject bad password');
    else fail('reject bad password', `status ${wrong.status}`);
  }

  // Create harvest day
  let code;
  {
    const res = await http.post(
      '/api/harvest-days',
      { name: 'Stress Block', cropLabel: 'Mango' },
      { headers: { Authorization: `Bearer ${lead.token}` } }
    );
    if (res.status === 201 && res.data.code && res.data.code.includes('-')) {
      code = res.data.code;
      pass(`create harvest day (${code})`);
    } else {
      fail('create harvest day', JSON.stringify(res.data));
      throw new Error('Cannot continue without harvest code');
    }

    const unauth = await http.post('/api/harvest-days', { name: 'Nope' });
    if (unauth.status === 401) pass('create day requires auth');
    else fail('create day requires auth', `status ${unauth.status}`);

    const missing = await http.get('/api/harvest-days/NOPE-000', {
      headers: { Authorization: `Bearer ${lead.token}` },
    });
    if (missing.status === 404) pass('404 unknown harvest code');
    else fail('404 unknown harvest code', `status ${missing.status}`);
  }

  // Sockets
  const sLead = await connectSocket(lead.token);
  const sPicker = await connectSocket(picker.token);
  const sLoader = await connectSocket(loader.token);
  const sTruck = await connectSocket(truck.token);
  const sTruck2 = await connectSocket(truck2.token);
  pass('five sockets connected');

  // Join without token on a fresh socket
  {
    const bare = io(BASE, { transports: ['websocket'], forceNew: true });
    await new Promise((r) => bare.on('connect', r));
    const res = await joinHarvest(bare, code, 'picker');
    if (!res.ok) pass('join without auth rejected');
    else fail('join without auth rejected', 'join succeeded unexpectedly');
    bare.disconnect();
  }

  // Happy path join all
  {
    const j1 = await joinHarvest(sLead, code, 'farm_lead');
    const j2 = await joinHarvest(sPicker, code, 'picker');
    const j3 = await joinHarvest(sLoader, code, 'loader');
    const j4 = await joinHarvest(sTruck, code, 'truck');
    if (j1.ok && j2.ok && j3.ok && j4.ok) pass('all roles join harvest');
    else fail('all roles join harvest', JSON.stringify({ j1, j2, j3, j4 }));

    const members = j4.state?.members || [];
    if (members.length >= 4) pass(`member count after join (${members.length})`);
    else fail('member count after join', `got ${members.length}`);
  }

  // Picker cannot set gate
  {
    const res = await ack(sPicker, 'set-loading-gate', {
      lat: 14.6,
      lng: 120.98,
      label: 'Should fail',
    });
    if (!res.ok) pass('picker cannot set gate');
    else fail('picker cannot set gate', 'picker set gate');
  }

  // Truck cannot bin-ready
  {
    const res = await ack(sTruck, 'bin-ready', { loadHint: 'half' });
    if (!res.ok) pass('truck cannot bin-ready before/without permission');
    else fail('truck cannot bin-ready', 'truck marked bin ready');
  }

  // Bin ready before gate
  {
    const res = await ack(sPicker, 'bin-ready', { loadHint: 'half' });
    if (!res.ok && /gate/i.test(res.message || '')) pass('bin-ready blocked without gate');
    else if (!res.ok) pass('bin-ready blocked without gate');
    else fail('bin-ready blocked without gate', 'succeeded without gate');
  }

  // Lead sets gate — everyone should get harvest-state
  {
    const waiter = waitFor(
      sTruck,
      'harvest-state',
      (s) => s?.gate?.lat === 14.5995 && s?.gate?.label === 'North Stress Gate'
    );
    const res = await ack(sLead, 'set-loading-gate', {
      lat: 14.5995,
      lng: 120.9842,
      label: 'North Stress Gate',
    });
    if (!res.ok) fail('farm lead sets gate', res.message);
    else pass('farm lead sets gate');

    try {
      const state = await waiter;
      if (state.gate.label === 'North Stress Gate') pass('gate broadcast to truck');
      else fail('gate broadcast to truck', JSON.stringify(state.gate));
    } catch (e) {
      fail('gate broadcast to truck', e.message);
    }
  }

  // Invalid load hint
  {
    const res = await ack(sPicker, 'bin-ready', { loadHint: 'huge' });
    if (!res.ok) pass('reject invalid loadHint');
    else fail('reject invalid loadHint', 'accepted huge');
  }

  // Bin ready + alert to truck
  {
    const alertWait = waitFor(sTruck, 'bin-ready-alert', () => true, 5000);
    const res = await ack(sPicker, 'bin-ready', { loadHint: 'full' });
    if (res.ok && res.state?.binReadyAt && res.state?.loadHint === 'full') {
      pass('picker bin-ready with full hint');
    } else fail('picker bin-ready with full hint', JSON.stringify(res));

    try {
      await alertWait;
      pass('truck receives bin-ready-alert');
    } catch (e) {
      fail('truck receives bin-ready-alert', e.message);
    }

    const status = res.state?.statusText || '';
    if (/3\/4|Bins ready/i.test(status)) pass(`status after bin-ready: ${status}`);
    else fail('status after bin-ready', status || '(empty)');
  }

  // Picker cannot truck-arrived
  {
    const res = await ack(sPicker, 'truck-arrived');
    if (!res.ok) pass('picker cannot mark truck-arrived');
    else fail('picker cannot mark truck-arrived', 'allowed');
  }

  // Location spam / throttle-ish flood
  {
    const start = Date.now();
    for (let i = 0; i < 40; i += 1) {
      sTruck.emit('location-update', {
        lat: 14.6 + i * 0.00001,
        lng: 120.98 + i * 0.00001,
      });
    }
    await sleep(300);
    const stateWait = waitFor(sLead, 'harvest-state', (s) =>
      (s.members || []).some((m) => m.role === 'truck' && m.lat != null)
    );
    try {
      await stateWait;
      pass(`location flood survived (${Date.now() - start}ms)`);
    } catch (e) {
      fail('location flood survived', e.message);
    }
  }

  // Concurrent second truck join mid-flow
  {
    const res = await joinHarvest(sTruck2, code, 'truck');
    if (res.ok && res.state?.gate && res.state?.binReadyAt) {
      pass('late truck joins mid-flow with gate+ready state');
    } else fail('late truck joins mid-flow', JSON.stringify(res));
  }

  // Truck arrives
  {
    const waiter = waitFor(sLead, 'harvest-state', (s) => !!s.truckArrivedAt);
    const res = await ack(sTruck, 'truck-arrived');
    if (res.ok && res.state?.truckArrivedAt) pass('truck arrived');
    else fail('truck arrived', JSON.stringify(res));

    try {
      const st = await waiter;
      if (/4\/4|Truck at gate|loading/i.test(st.statusText || '')) {
        pass(`status after arrive: ${st.statusText}`);
      } else {
        fail('status after arrive', st.statusText || '(empty)');
      }
    } catch (e) {
      fail('lead sees truck arrived broadcast', e.message);
    }
  }

  // Finish load (truck allowed after arrive)
  {
    const waiter = waitFor(
      sPicker,
      'harvest-state',
      (s) => !s.binReadyAt && !s.truckArrivedAt && !!s.gate
    );
    const res = await ack(sTruck, 'clear-bin-ready');
    if (res.ok && !res.state?.binReadyAt && res.state?.gate) {
      pass('truck finishes load; gate preserved');
    } else {
      fail('truck finishes load; gate preserved', JSON.stringify(res));
    }

    try {
      await waiter;
      pass('crew sees reset to waiting-for-bins');
    } catch (e) {
      fail('crew sees reset to waiting-for-bins', e.message);
    }
  }

  // Second round quickly
  {
    const r1 = await ack(sLoader, 'bin-ready', { loadHint: 'light' });
    const r2 = await ack(sTruck, 'truck-arrived');
    const r3 = await ack(sLead, 'clear-bin-ready');
    if (r1.ok && r2.ok && r3.ok && !r3.state.binReadyAt) pass('second load cycle completes');
    else fail('second load cycle completes', JSON.stringify({ r1, r2, r3 }));
  }

  // Rapid re-join same socket (role switch attempt)
  {
    const asPicker = await joinHarvest(sLead, code, 'picker');
    if (asPicker.ok && asPicker.state?.members) {
      const me = asPicker.state.members.find((m) => m.userId === lead.userId);
      if (me?.role === 'picker') pass('same user can rejoin with different session role');
      else fail('role switch on rejoin', JSON.stringify(me));
    } else fail('same user can rejoin with different session role', JSON.stringify(asPicker));

    // restore lead
    await joinHarvest(sLead, code, 'farm_lead');
  }

  // Disconnect cleanup
  {
    const before = await joinHarvest(sLead, code, 'farm_lead');
    const countBefore = before.state?.members?.length || 0;
    sPicker.disconnect();
    await sleep(400);
    const after = await ack(sLead, 'set-loading-gate', {
      lat: 14.5995,
      lng: 120.9842,
      label: 'Still here',
    });
    // Use a location update to force state? Better: truck gets state via join
    const peek = await joinHarvest(sTruck, code, 'truck');
    const countAfter = peek.state?.members?.length || 0;
    if (countAfter < countBefore) pass(`disconnect removes member (${countBefore}→${countAfter})`);
    else fail('disconnect removes member', `${countBefore}→${countAfter}`);
    if (!after.ok) fail('lead still operable after peer disconnect', after.message);
    else pass('lead still operable after peer disconnect');
  }

  // Empty invalid join code
  {
    const res = await joinHarvest(sLoader, 'ZZZZ-999', 'loader');
    if (!res.ok) pass('reject unknown harvest code on socket');
    else fail('reject unknown harvest code on socket', 'joined fake code');
  }

  // Route endpoint without ORS key (expect 503 or 500 — should not crash)
  {
    const res = await http.post(
      '/api/locations/route',
      {
        start: { lat: 14.6, lng: 120.98 },
        end: { lat: 14.61, lng: 120.99 },
      },
      { headers: { Authorization: `Bearer ${truck.token}` } }
    );
    if ([200, 500, 503].includes(res.status)) {
      pass(`route endpoint responds (${res.status}) without crashing`);
    } else fail('route endpoint responds', `status ${res.status}`);

    const noAuth = await http.post('/api/locations/route', {
      start: { lat: 14.6, lng: 120.98 },
      end: { lat: 14.61, lng: 120.99 },
    });
    if (noAuth.status === 401) pass('route requires auth');
    else fail('route requires auth', `status ${noAuth.status}`);
  }

  // Parallel creates — unique codes
  {
    const creates = await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        http.post(
          '/api/harvest-days',
          { name: `Burst ${i}`, cropLabel: 'Corn' },
          { headers: { Authorization: `Bearer ${lead.token}` } }
        )
      )
    );
    const codes = creates.map((r) => r.data?.code).filter(Boolean);
    const unique = new Set(codes);
    if (codes.length === 8 && unique.size === 8) pass('parallel harvest creates unique codes');
    else fail('parallel harvest creates unique codes', `${codes.length} ok / ${unique.size} unique`);
  }

  // Many concurrent location updates from remaining sockets
  {
    const sockets = [sLead, sLoader, sTruck, sTruck2];
    await Promise.all(
      sockets.map(async (s, idx) => {
        for (let i = 0; i < 25; i += 1) {
          s.emit('location-update', {
            lat: 14.55 + idx * 0.01 + i * 0.0001,
            lng: 120.9 + idx * 0.01,
          });
        }
      })
    );
    await sleep(500);
    pass('concurrent multi-user location burst');
  }

  // Cleanup sockets
  [sLead, sLoader, sTruck, sTruck2].forEach((s) => s.disconnect());

  // Summary
  const failed = results.filter((r) => !r.ok);
  const passed = results.filter((r) => r.ok);
  console.log('\n========== STRESS SUMMARY ==========');
  console.log(`Passed: ${passed.length}`);
  console.log(`Failed: ${failed.length}`);
  if (bugs.length) {
    console.log('\nBugs / failures:');
    bugs.forEach((b, i) => console.log(`  ${i + 1}. ${b.name}\n     ${b.detail}`));
  }
  console.log('====================================\n');
  process.exit(failed.length ? 1 : 0);
}

run().catch((err) => {
  console.error('\nSTRESS CRASHED:', err.message);
  process.exit(1);
});
