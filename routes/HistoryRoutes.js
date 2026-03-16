const express = require('express');
const router = express.Router();
const Login = require('../models/Login');

// ➤ Add a song to the user's history
router.post('/:email/history', async (req, res) => {
  try {
    const { email } = req.params;
    const { title, artist, album, url } = req.body;

    const user = await Login.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    user.history.push({ title, artist, album, url });
    await user.save();

    res.status(201).json({ message: "Song added to history" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ➤ Get the user's history
router.get('/:email/history', async (req, res) => {
  try {
    const { email } = req.params;
    const user = await Login.findOne({ email });

    if (!user) return res.status(404).json({ message: "User not found" });

    // Sort by playedAt descending (newest first)
    const history = user.history.sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt));

    res.json(history);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
