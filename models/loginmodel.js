// const mongoose = require('mongoose');
// const loginSchema = new mongoose.Schema({
//     email: {
//         type: String,
//         required: true,
//         unique: true,
//         match: [/.+\@.+\..+/, 'Please enter a valid email address']
//     },
//     password: {
//         type: String,
//         required: true,
//         minlength: 6
//     },
//     isLoggedIn: {
//         type: Boolean,
//         default: false
//     }
// });

// const Login = mongoose.model('Login', loginSchema);

// module.exports = Login;



const mongoose = require('mongoose');

// Sub-schema for songs
const songSchema = new mongoose.Schema({
  title: { type: String, required: true },
  artist: { type: String },
  album: { type: String },
  url: { type: String } // optional, link to audio/video
});

// Sub-schema for playlists
const playlistSchema = new mongoose.Schema({
  name: { type: String, required: true },  // Playlist name
  songs: [songSchema] // Array of songs
});

// Sub-schema for history
const historySchema = new mongoose.Schema({
  title: { type: String, required: true },
  artist: { type: String },
  album: { type: String },
  url: { type: String },
  playedAt: { type: Date, default: Date.now }
});

// Main Login/User schema
const loginSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    match: [/.+\@.+\..+/, 'Please enter a valid email address']
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  isLoggedIn: {
    type: Boolean,
    default: false
  },
  playlists: [playlistSchema], // 👈 embed playlists directly inside user
  history: [historySchema] // 👈 embed history directly inside user
});

const Login = mongoose.model('Login', loginSchema);
module.exports = Login;
