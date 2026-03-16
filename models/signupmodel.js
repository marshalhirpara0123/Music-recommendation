// const mongoose = require('mongoose');
// const bcrypt = require('bcrypt');

// const SignupSchema = new mongoose.Schema({
//     name: {
//         type: String,
//         required: true,
//     },
//     email: {
//         type: String,
//         required: true,
//         unique: true,
//         lowercase: true,
//     },
//     password: {
//         type: String,
//         required: true,
//     }
// });

// // Virtual field for confirmPassword
// // SignupSchema.virtual('confirmPassword')
// //     .get(function() {
// //         return this._confirmPassword;
// //     })
// //     .set(function(value) {
// //         this._confirmPassword = value;
// //     });

// // Pre-validate hook to ensure password and confirmPassword match, but only during signup
// // SignupSchema.pre('validate', function(next) {
// //     if (this.isModified('password') && this._confirmPassword !== undefined) {
// //         if (this._confirmPassword !== this.password) {
// //             this.invalidate('confirmPassword', 'Passwords do not match');
// //         }
// //     }
// //     next();
// // });

// // Pre-save hook to hash the password before saving it in the database
// // SignupSchema.pre('save', async function(next) {
// //     const user = this;
// //     if (user.isModified('password')) {
// //         const salt = await bcrypt.genSalt(10);
// //         user.password = await bcrypt.hash(user.password, salt);
// //     }
// //     next();
// // });

// const Signup = mongoose.model('Signup', SignupSchema);
// module.exports = Signup;


const mongoose = require('mongoose');

// Song schema
const songSchema = new mongoose.Schema({
  title: { type: String, required: true },
  artist: { type: String },
  album: { type: String },
  url: { type: String },
  albumArt: { type: String }
});

const playlistSchema = new mongoose.Schema({
  name: { type: String, required: true },
  songs: [songSchema]
});

// History schema
const historySchema = new mongoose.Schema({
  title: { type: String, required: true },
  artist: { type: String },
  album: { type: String },
  url: { type: String },
  playedAt: { type: Date, default: Date.now }
});

// Main user schema
const signupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  playlists: [playlistSchema],   // 👈 Add playlists here
  history: [historySchema]       // 👈 Add history here
});

const Signup = mongoose.model('Signup', signupSchema);
module.exports = Signup;
