const mongoose = require('mongoose');
const Signup = require('../models/signupmodel');

mongoose.connect('mongodb://127.0.0.1:27017/MusicRecommendationSystem')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Update all users to add history: [] if missing
    const result = await Signup.updateMany(
      { history: { $exists: false } },
      { $set: { history: [] } }
    );
    
    console.log(`Updated ${result.modifiedCount} users with history field`);
    
    mongoose.connection.close();
  })
  .catch(err => {
    console.error('Error connecting to MongoDB:', err);
    process.exit(1);
  });
