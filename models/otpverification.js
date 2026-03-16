const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        index: true,
    },
    otp: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        expires: '10m', // Automatically remove the OTP after 10 minutes
        default: Date.now,
    },
    verified: {
        type: Boolean,
        default: false,
    },
});

const OTPVerification = mongoose.model('OTPVerification', otpSchema);

module.exports = OTPVerification;
