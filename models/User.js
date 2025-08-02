const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")

const userSchema = new mongoose.Schema(
    {
        firstName: {
            type: String,
            required: [true, "First name is required"],
            trim: true,
            maxlength: [50, "First name cannot exceed 50 characters"],
        },
        lastName: {
            type: String,
            required: [true, "Last name is required"],
            trim: true,
            maxlength: [50, "Last name cannot exceed 50 characters"],
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, "Please enter a valid email"],
        },
        phone: {
            type: String,
            required: [true, "Phone number is required"],
            unique: true,
            match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit phone number starting with 6-9"],
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: [6, "Password must be at least 6 characters"],
            select: false,
        },
        userType: {
            type: String,
            required: [true, "User type is required"],
            enum: ["user", "rider", "renter", "admin"],
            default: "user",
        },
        roles: [{
            type: String,
            enum: ["user", "rider", "renter"],
        }],
        primaryRole: {
            type: String,
            enum: ["user", "rider", "renter"],
            default: "user",
        },
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        isPhoneVerified: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        profileImage: {
            type: String,
            default: null,
        },
        address: {
            street: String,
            city: String,
            state: String,
            pincode: String,
            coordinates: {
                latitude: Number,
                longitude: Number,
            },
        },
        preferences: {
            preferredVehicle: {
                type: String,
                enum: ["cycle", "electric-vehicle", "both"],
                default: "cycle",
            },
            paymentMethod: {
                type: String,
                enum: ["wallet", "card", "upi"],
                default: "wallet",
            },
            notifications: {
                email: { type: Boolean, default: true },
                sms: { type: Boolean, default: true },
                push: { type: Boolean, default: true },
            },
        },
        // User specific fields
        userInfo: {
            totalRides: { type: Number, default: 0 },
            totalSpent: { type: Number, default: 0 },
            co2Saved: { type: Number, default: 0 },
            rating: {
                average: { type: Number, default: 0 },
                count: { type: Number, default: 0 },
            },
            walletBalance: { type: Number, default: 0 },
            favoriteLocations: [
                {
                    name: String,
                    address: String,
                    coordinates: {
                        latitude: Number,
                        longitude: Number,
                    },
                    icon: String,
                    usageCount: { type: Number, default: 0 },
                },
            ],
        },
        // OTP fields
        otp: {
            code: String,
            expiresAt: Date,
            purpose: {
                type: String,
                enum: ["email_verification", "phone_verification", "password_reset", "login"],
            },
            attempts: { type: Number, default: 0 },
        },
        // Password reset
        resetPasswordToken: String,
        resetPasswordExpire: Date,
        // Login tracking
        lastLogin: Date,
        loginAttempts: { type: Number, default: 0 },
        lockUntil: Date,
    },
    {
        timestamps: true,
    },
)

// Indexes for better performance
userSchema.index({ email: 1 })
userSchema.index({ phone: 1 })
userSchema.index({ userType: 1 })
userSchema.index({ roles: 1 })

// Virtual for full name
userSchema.virtual("fullName").get(function () {
    return `${this.firstName} ${this.lastName}`
})

// Pre-save middleware to hash password
userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next()

    try {
        const salt = await bcrypt.genSalt(12)
        this.password = await bcrypt.hash(this.password, salt)
        next()
    } catch (error) {
        next(error)
    }
})

// Method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password)
}

// Method to generate JWT token
userSchema.methods.generateAuthToken = function () {
    return jwt.sign(
        {
            id: this._id,
            email: this.email,
            userType: this.userType,
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || "7d" },
    )
}

// Method to generate OTP
userSchema.methods.generateOTP = function (purpose = "email_verification") {
    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    this.otp = {
        code: otp,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
        purpose: purpose,
        attempts: 0,
    }

    return otp
}

// Method to verify OTP
userSchema.methods.verifyOTP = function (candidateOTP, purpose) {
    if (!this.otp || !this.otp.code) {
        return { success: false, message: "No OTP found" }
    }

    if (this.otp.expiresAt < new Date()) {
        return { success: false, message: "OTP has expired" }
    }

    if (this.otp.purpose !== purpose) {
        return { success: false, message: "Invalid OTP purpose" }
    }

    if (this.otp.attempts >= 3) {
        return { success: false, message: "Too many OTP attempts" }
    }

    this.otp.attempts += 1

    if (this.otp.code !== candidateOTP) {
        return { success: false, message: "Invalid OTP" }
    }

    // Clear OTP after successful verification
    this.otp = undefined

    return { success: true, message: "OTP verified successfully" }
}

// Method to check if account is locked
userSchema.methods.isLocked = function () {
    return !!(this.lockUntil && this.lockUntil > Date.now())
}

// Method to increment login attempts
userSchema.methods.incLoginAttempts = function () {
    // If we have a previous lock that has expired, restart at 1
    if (this.lockUntil && this.lockUntil < Date.now()) {
        return this.updateOne({
            $unset: { lockUntil: 1 },
            $set: { loginAttempts: 1 },
        })
    }

    const updates = { $inc: { loginAttempts: 1 } }

    // Lock account after 5 failed attempts for 2 hours
    if (this.loginAttempts + 1 >= 5 && !this.isLocked()) {
        updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }
    }

    return this.updateOne(updates)
}

// Method to reset login attempts
userSchema.methods.resetLoginAttempts = function () {
    return this.updateOne({
        $unset: { loginAttempts: 1, lockUntil: 1 },
    })
}

module.exports = mongoose.model("User", userSchema)
