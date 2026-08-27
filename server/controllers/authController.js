const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { ROLES } = require('../models/User');
const { signToken } = require('../middleware/auth');

const register = async (req, res) => {
  try {
    const {
      email,
      password,
      displayName,
      defaultRole,
      phone = '',
      truckLabel = '',
    } = req.body;

    if (!email || !password || !displayName || !defaultRole) {
      return res.status(400).json({
        message: 'email, password, displayName, and defaultRole are required',
      });
    }

    if (!ROLES.includes(defaultRole)) {
      return res.status(400).json({ message: `defaultRole must be one of: ${ROLES.join(', ')}` });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      email: email.toLowerCase().trim(),
      passwordHash,
      displayName: displayName.trim(),
      defaultRole,
      phone: phone.trim(),
      truckLabel: truckLabel.trim(),
    });

    const token = signToken(user);
    return res.status(201).json({ token, user: user.toPublicJSON() });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Registration failed' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user);
    return res.status(200).json({ token, user: user.toPublicJSON() });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Login failed' });
  }
};

const me = async (req, res) => {
  return res.status(200).json({ user: req.user.toPublicJSON() });
};

module.exports = { register, login, me };
