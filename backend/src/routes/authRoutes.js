const express = require('express');
const authService = require('../services/authService');

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const user = await authService.registerUser(req.body || {});
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const result = await authService.loginUser(req.body || {});
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
