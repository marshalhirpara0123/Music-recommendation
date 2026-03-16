const mongoose = require('mongoose');

const connect = mongoose.connect('mongodb://127.0.0.1:27017/Music Recommendation System') // No need for useNewUrlParser or useUnifiedTopology
    .then(() => {
        console.log('Database connected successfully');
    })
    .catch((err) => {
        console.error('Database connection failed:', err);
    });
