const pythonPath = "/Library/Frameworks/Python.framework/Versions/3.10/bin/python3";

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const csv = require("csv-parser");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const session = require("express-session");
const { PythonShell } = require("python-shell");
const { spawn } = require("child_process");
const Signup = require("../models/signupmodel"); // adjust if path differs
require("dotenv").config();

// Dynamic import for node-fetch
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
const PORT = process.env.PORT || 3001;

const frontendPath = path.join(__dirname, "..", "frontend");
app.use(express.static(frontendPath));
app.use(cors());
app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET || "supersecretkey",
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },
  })
);

// Nodemailer setup
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

// ===== Dataset Loading =====
let TRACKS = [];
let spotifyToken = null;
let tokenExpiry = 0;

async function getSpotifyToken() {
  if (spotifyToken && Date.now() < tokenExpiry) return spotifyToken;

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(
          process.env.SPOTIFY_CLIENT_ID +
            ":" +
            process.env.SPOTIFY_CLIENT_SECRET
        ).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  const data = await response.json();
  spotifyToken = data.access_token;
  tokenExpiry = Date.now() + data.expires_in * 1000 - 60000;
  return spotifyToken;
}

async function fetchAlbumArt(title, artist) {
  try {
    const token = await getSpotifyToken();
    const query = encodeURIComponent(`${title} ${artist}`);
    const url = `https://api.spotify.com/v1/search?q=${query}&type=track&limit=1`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.tracks?.items?.length > 0) {
      return data.tracks.items[0].album.images[0].url;
    }
  } catch (err) {
    console.error("Spotify fetch error:", err);
  }
  return "https://via.placeholder.com/400x400?text=No+Image";
}

function loadSongs() {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(path.join(__dirname, "Complete_dataset.csv"))
      .pipe(csv())
      .on("data", (row) => {
        results.push({
          title: row.song,
          artist: row["Artist(s)"] || "Unknown",
          genre: row["Genre"] || "Unknown",
          image_url:
            row["image_url"] ||
            "https://via.placeholder.com/400x400?text=No+Image",
        });
      })
      .on("end", () => {
        console.log("CSV Loaded ✅");
        resolve(results);
      })
      .on("error", (err) => reject(err));
  });
}

async function init() {
  TRACKS = await loadSongs();

  // Start the Python recommendation service
  const pythonProcess = spawn(pythonPath, ["model/recommend_service.py"]);

//   const pythonProcess = spawn("python3", [
//   "/Users/marshalhirpara/Desktop/Desktop/music-recommendation/music recommendation system/backend/model/venv/bin/python"
// ]);

    // const pythonProcess = "/Library/Frameworks/Python.framework/Versions/3.10/bin/python3";


  pythonProcess.stdout.on('data', (data) => {
    console.log(`[Python stdout]: ${data.toString()}`);
  });

  pythonProcess.stderr.on('data', (data) => {
    console.error(`[Python stderr]: ${data.toString()}`);
  });

  pythonProcess.on('error', (err) => {
    console.error('Failed to start Python process:', err);
  });

  pythonProcess.on('exit', (code, signal) => {
    console.log(`Python process exited with code ${code} and signal ${signal}`);
  });

  pythonProcess.unref();
  console.log("Python recommendation service started.");
}
init();

// ===== Middleware =====
function requireLogin(req, res, next) {
  if (!req.session.isLoggedIn) {
    return res
      .status(401)
      .json({ success: false, message: "Unauthorized. Please login." });
  }
  next();
}

// ===== Routes =====
app.get("/ping", (req, res) => res.json({ ok: true, time: Date.now() }));

app.get("/api/session-status", (req, res) => {
  res.json({ isLoggedIn: req.session.isLoggedIn || false, email: req.session.email || null });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true, message: "Logged out" });
  });
});

// 🔹 Fetch album art on-demand (for frontend fallback)
app.get("/api/fetch-album-art", async (req, res) => {
  const { title, artist } = req.query;
  if (!title) {
    return res.status(400).json({ url: null, error: "Title required" });
  }

  try {
    const url = await fetchAlbumArt(title, artist || "");
    res.json({ url });
  } catch (err) {
    console.error("Error in /api/fetch-album-art:", err);
    res.json({ url: null });
  }
});

// Recommendations (public)
app.get("/api/recommend", async (req, res) => {
  const query = (req.query.query || "").toLowerCase();
  const type = (req.query.type || "song").toLowerCase();

  let results = [];
  if (!query) {
    // If no query, return random tracks
    results = TRACKS.slice(0, 10);
  } else if (type === "song") {
    results = TRACKS.filter((t) => t.title && t.title.toLowerCase().includes(query));
  } else if (type === "artist") {
    results = TRACKS.filter((t) => t.artist && t.artist.toLowerCase().includes(query));
  } else if (type === "genre") {
    results = TRACKS.filter((t) => t.genre && t.genre.toLowerCase().includes(query));
  }

  if (!results.length) results = TRACKS.slice(0, 10);

  // return with CSV image_url
  const finalResults = results.map((track) => ({
    ...track,
    albumArt: track.image_url,
  }));

  res.json(finalResults);
});

// proxy route to ML_Model microservice
app.post("/api/ML_Model/recommend", async (req, res) => {
  const { title = "", artist = "", n = 5 } = req.body || {};
  try {
    const modelUrl = `http://127.0.0.1:5001/recommend`;
    const r = await fetch(modelUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, artist, n }),
    });
    const j = await r.json();
    // send ML_Model response through (ensure it's in an easy-to-use format)
    res.json(j);
  } catch (err) {
    console.error("Model proxy error", err);
    res
      .status(500)
      .json({ success: false, message: "Model service unavailable" });
  }
});

// ===== Auth Routes =====

// ===== Playlist Routes =====

// Get all playlists of logged-in user
app.get("/api/playlists", requireLogin, async (req, res) => {
  try {
    // find logged-in user (email is stored in session at login)
    const user = await Signup.findOne({ email: req.session.email });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    res.json({ success: true, playlists: user.playlists });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Error fetching playlists" });
  }
});

// Create a new playlist
app.post("/api/playlists", requireLogin, async (req, res) => {
  try {
    const { name, songs } = req.body;
    const user = await Signup.findOne({ email: req.session.email });

    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    user.playlists.push({ name, songs });
    await user.save();

    res.json({
      success: true,
      message: "Playlist created",
      playlists: user.playlists,
    });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Error creating playlist" });
  }
});

// Add song to playlist (session-based)
app.post("/api/playlists/:playlistName/songs", async (req, res) => {
  const { title, artist, album, url } = req.body;
  const { playlistName } = req.params;

  try {
    // ✅ read email from session
    const email = req.session.email;
    if (!email) {
      return res.status(401).json({ success: false, message: "Not logged in" });
    }

    const user = await Signup.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // find or create playlist
    let playlist = user.playlists.find((p) => p.name === playlistName);
    if (!playlist) {
      playlist = { name: playlistName, songs: [] };
      user.playlists.push(playlist);
    }

    // prevent duplicate songs
    const exists = playlist.songs.some(
      (s) => s.title === title && s.artist === artist
    );
    if (exists) {
      return res.json({ success: true, message: "Song already saved" });
    }

    playlist.songs.push({
      title,
      artist,
      album,
      albumArt: req.body.albumArt || null,
      url: req.body.url || null,
    });
    await user.save();

    res.json({ success: true, message: "Song saved successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Fetch songs from a specific playlist
app.get("/api/playlists/:playlistName/songs", async (req, res) => {
  if (!req.session.email) {
    return res.status(401).json({ success: false, message: "Not logged in" });
  }

  try {
    const user = await Signup.findOne({ email: req.session.email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const playlist = user.playlists.find(
      (p) => p.name === req.params.playlistName
    );
    if (!playlist) {
      return res.json({ success: true, songs: [] });
    }

    res.json({ success: true, songs: playlist.songs });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Server error fetching playlist" });
  }
});

// Signup - request OTP
app.post("/api/signup", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "All fields are required." });
  }

  try {
    const existingUser = await Signup.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res
        .status(400)
        .json({ success: false, message: "Email already registered." });
    }

    const otp = crypto.randomInt(100000, 999999).toString();

    // store temp user data in session (password NOT hashed yet)
    req.session.tempUser = { name, email: email.toLowerCase(), password };
    req.session.signupOtp = otp;

    const startTime = Date.now();
    transporter.sendMail({
      from: process.env.MAIL_USER,
      to: email,
      subject: "Verify your Email - Music Recommender",
      text: `Your OTP is ${otp}. It will expire in 10 minutes.`,
    }, (err, info) => {
      const duration = Date.now() - startTime;
      if (err) {
        console.error("Error sending signup OTP email:", err);
      } else {
        console.log(`Signup OTP email sent in ${duration}ms: ${info.response}`);
      }
    });

    res.json({
      success: true,
      message: "OTP sent to your email. Please verify.",
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ success: false, message: "Error during signup." });
  }
});

// Verify OTP & Create Account
app.post("/api/verify-otp", async (req, res) => {
  const { otp } = req.body;

  if (!req.session.signupOtp || req.session.signupOtp !== otp) {
    return res.status(400).json({ success: false, message: "Invalid OTP." });
  }

  const { name, email, password } = req.session.tempUser || {};
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Session expired. Please sign up again.",
    });
  }

  try {
    // ✅ hash password here
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new Signup({
      name,
      email,
      password: hashedPassword,
    });

    await newUser.save();

    // Auto-login after signup
    req.session.isLoggedIn = true;
    req.session.email = email;

    // cleanup session
    req.session.signupOtp = null;
    req.session.tempUser = null;

    res.json({ success: true, message: "Email verified and account created. You are now logged in." });
  } catch (err) {
    console.error("Verify OTP error:", err);
    res.status(500).json({ success: false, message: "Error verifying OTP." });
  }
});

// Login
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "Email and password required." });
  }

  try {
    const user = await Signup.findOne({ email: email.toLowerCase() });
    if (!user)
      return res.status(400).json({ success: false, message: "Invalid email" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res
        .status(400)
        .json({ success: false, message: "Invalid password." });

    // ✅ Save both flags
    req.session.isLoggedIn = true;
    req.session.email = user.email; // <-- add this line

    res.json({ success: true, message: "Login successful." });
  } catch (err) {
    console.error("Login error:", err);
    res
      .status(500)
      .json({ success: false, message: "Server error during login." });
  }
});

// Remove song from playlist by index
app.delete(
  "/api/playlists/:playlistName/songs/:index",
  requireLogin,
  async (req, res) => {
    try {
      const { playlistName, index } = req.params;
      const user = await Signup.findOne({ email: req.session.email });
      if (!user)
        return res
          .status(404)
          .json({ success: false, message: "User not found" });

      const playlist = user.playlists.find((pl) => pl.name === playlistName);
      if (!playlist)
        return res
          .status(404)
          .json({ success: false, message: "Playlist not found" });

      playlist.songs.splice(index, 1);
      await user.save();

      res.json({ success: true, message: "Song removed", playlist });
    } catch (err) {
      console.error("Error removing song:", err);
      res.status(500).json({ success: false, message: "Error removing song" });
    }
  }
);

// ===== History Routes =====

// Add song to history
app.post("/api/history", requireLogin, async (req, res) => {
  try {
    const { title, artist, album, url } = req.body;
    const user = await Signup.findOne({ email: req.session.email });

    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    user.history.push({ title, artist, album, url });
    await user.save();

    res.json({ success: true, message: "Song added to history" });
  } catch (err) {
    console.error("Error adding to history:", err);
    res.status(500).json({ success: false, message: "Error adding to history" });
  }
});

// Get user's history
app.get("/api/history", requireLogin, async (req, res) => {
  try {
    const user = await Signup.findOne({ email: req.session.email });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    // Sort by playedAt descending (newest first)
    const history = user.history.sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt));

    res.json({ success: true, history });
  } catch (err) {
    console.error("Error fetching history:", err);
    res.status(500).json({ success: false, message: "Error fetching history" });
  }
});

// Clear user's history
app.delete("/api/history", requireLogin, async (req, res) => {
  try {
    const user = await Signup.findOne({ email: req.session.email });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    user.history = [];
    await user.save();

    res.json({ success: true, message: "History cleared" });
  } catch (err) {
    console.error("Error clearing history:", err);
    res.status(500).json({ success: false, message: "Error clearing history" });
  }
});

// Forgot password: send OTP
app.post("/api/forget-password", async (req, res) => {
  const { email } = req.body;
  const user = await Signup.findOne({ email });
  if (!user)
    return res
      .status(400)
      .json({ success: false, message: "Email not registered." });

  const otp = crypto.randomInt(100000, 999999).toString();
  req.session.resetOtp = otp;
  req.session.resetEmail = email;

  const startTime = Date.now();
  transporter.sendMail({
    from: process.env.MAIL_USER,
    to: email,
    subject: "Password Reset OTP",
    text: `Your OTP is ${otp}. It will expire in 10 minutes.`,
  }, (err, info) => {
    const duration = Date.now() - startTime;
    if (err) {
      console.error("Error sending reset OTP email:", err);
      return res.status(500).json({ success: false, message: "Error sending OTP." });
    } else {
      console.log(`Reset OTP email sent in ${duration}ms: ${info.response}`);
      return res.json({ success: true, message: "OTP sent to email." });
    }
  });
});

// Reset Password with OTP
app.post("/api/reset-password", async (req, res) => {
  const { otp, password } = req.body;
  if (req.session.resetOtp !== otp) {
    return res.status(400).json({ success: false, message: "Invalid OTP." });
  }

  const email = req.session.resetEmail;
  if (!email)
    return res
      .status(400)
      .json({ success: false, message: "Session expired." });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await Signup.updateOne({ email }, { password: hashedPassword });
    req.session.resetOtp = null;
    req.session.resetEmail = null;
    res.json({ success: true, message: "Password reset successful." });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Error resetting password." });
  }
});

// ===== Protect APIs =====
app.get("/api/playlist", requireLogin, (req, res) => {
  res.json({ success: true, message: "Playlist data (protected)" });
});

// API endpoint for ML model recommendations
app.post("/api/model/recommend", async (req, res) => {
  const { song, n } = req.body; // match frontend payload
  if (!song) {
    return res.status(400).json({ success: false, error: "Missing song name-" });
  }
  console.log("[Backend] Calling Python service for:", song);

  try {
    const response = await fetch("http://127.0.0.1:5001/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ song, n: n || 5 }),
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error("[Backend] Service error:", err);
    res.status(500).json({ success: false, error: "Model service unavailable" });
  }
});

// ===== Serve Frontend =====
app.use(express.static(frontendPath));
app.get("*", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

// ===== Database =====
mongoose
  .connect("mongodb://127.0.0.1:27017/MusicRecommendationSystem")
  .then(() => console.log("Database connected"))
  .catch((err) => console.error("DB connection error:", err));

// ===== Start Server =====
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
