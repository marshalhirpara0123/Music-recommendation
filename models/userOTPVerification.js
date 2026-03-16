const mongoose = require('mongoose');

// Define the OTP Verification schema
const userOTPVerificationSchema = new mongoose.Schema({
    user_ID: {
        type: mongoose.Schema.Types.ObjectId, // Reference to User model
        required: true,
        ref: 'User' // Assuming you have a User model
    },
    otp: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: '1h' // Automatically remove the document after 1 hour
    },
    expiresAt: {
        type: Date,
        required: true
    }
});

// Create the model from the schema
const UserOTPVerification = mongoose.model('UserOTPVerification', userOTPVerificationSchema);

module.exports = UserOTPVerification;
