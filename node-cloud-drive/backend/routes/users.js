const express = require('express');
const User = require('../models/User');
const { createToken } = require('../utils/jwtUtils');
const { sendRegistrationEmail } = require('../utils/emailUtils');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    const user = User.build({ username, email });
    await user.setPassword(password);
    await user.save();

    try {
      await sendRegistrationEmail(email, username);
    } catch (emailError) {
      console.warn('Registration email failed:', emailError.message || emailError);
    }

    res.status(201).json({
      message: 'User registered successfully',
      emailConfirmation: 'A confirmation email has been sent to your address if email is configured.'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ where: { email } });
    if (!user || !(await user.checkPassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = createToken(user.id);
    req.session.user = user.username;
    req.session.userId = user.id;
    req.session.token = token;
    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out' });
});

module.exports = router;