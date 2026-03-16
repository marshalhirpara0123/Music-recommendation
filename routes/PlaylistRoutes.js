const express = require('express');
const router = express.Router();
const Login = require('../models/Login');

// ➤ Create a new playlist for a user
router.post('/:email/playlists', async (req, res) => {
  try {
    const { email } = req.params;
    const { name, songs } = req.body;

    const user = await Login.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    user.playlists.push({ name, songs });
    await user.save();

    res.status(201).json({ message: "Playlist created", playlists: user.playlists });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ➤ Get all playlists of a user
router.get('/:email/playlists', async (req, res) => {
  try {
    const { email } = req.params;
    const user = await Login.findOne({ email });

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user.playlists);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ➤ Add a song to a specific playlist
router.post('/:email/playlists/:playlistName/songs', async (req, res) => {
  try {
    const { email, playlistName } = req.params;
    const { title, artist, album, url } = req.body;

    const user = await Login.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const playlist = user.playlists.find(pl => pl.name === playlistName);
    if (!playlist) return res.status(404).json({ message: "Playlist not found" });

    playlist.songs.push({ title, artist, album, url });
    await user.save();

    res.status(201).json({ message: "Song added", playlist });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
