const mongoose = require("mongoose")

const rideSchema = new mongoose.Schema(
    {
        // rideId: {
        //     type: String,
        //     unique: true,
        //     // required: true, // Removed - will be generated in pre-save hook
        // },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        rider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        pickup: {
            address: {
                type: String,
                required: true,
            },
            coordinates: {
                latitude: { type: Number, required: true },
                longitude: { type: Number, required: true },
            },
        },
        destination: {
            address: {
                type: String,
                required: true,
            },
            coordinates: {
                latitude: { type: Number, required: true },
                longitude: { type: Number, required: true },
            },
        },
        vehicleType: {
            type: String,
            enum: ["cycle", "electric-vehicle"],
            required: true,
        },
        status: {
            type: String,
            enum: ["requested", "accepted", "rider_assigned", "rider_arrived", "in_progress", "completed", "cancelled"],
            default: "requested",
        },
        scheduledTime: {
            type: Date,
            default: null,
        },
        acceptedAt: Date,
        startedAt: Date,
        completedAt: Date,
        cancelledAt: Date,
        cancellationReason: String,
        distance: {
            type: Number, // in kilometers
            default: 0,
        },
        duration: {
            type: Number, // in minutes
            default: 0,
        },
        fare: {
            baseFare: { type: Number, required: true },
            distanceFare: { type: Number, required: true },
            timeFare: { type: Number, default: 0 },
            totalFare: { type: Number, required: true },
            discount: { type: Number, default: 0 },
            finalAmount: { type: Number, required: true },
        },
        payment: {
            method: {
                type: String,
                enum: ["wallet", "card", "upi", "cash"],
                required: true,
            },
            status: {
                type: String,
                enum: ["pending", "completed", "failed", "refunded"],
                default: "pending",
            },
            transactionId: String,
            paidAt: Date,
        },
        rating: {
            userRating: {
                rating: { type: Number, min: 1, max: 5 },
                comment: String,
                ratedAt: Date,
            },
            riderRating: {
                rating: { type: Number, min: 1, max: 5 },
                comment: String,
                ratedAt: Date,
            },
        },
        route: [
            {
                latitude: Number,
                longitude: Number,
                timestamp: Date,
            },
        ],
        estimatedArrival: Date,
        actualArrival: Date,
        otp: {
            code: String,
            verified: { type: Boolean, default: false },
        },
    },
    {
        timestamps: true,
    },
)

// Indexes
rideSchema.index({ rideId: 1 })
rideSchema.index({ user: 1 })
rideSchema.index({ rider: 1 })
rideSchema.index({ status: 1 })
rideSchema.index({ createdAt: -1 })
rideSchema.index({ "pickup.coordinates": "2dsphere" })
rideSchema.index({ "destination.coordinates": "2dsphere" })

// Pre-save middleware to generate ride ID
rideSchema.pre("save", function (next) {
    if (!this.rideId) {
        this.rideId = "R" + Date.now() + Math.floor(Math.random() * 1000)
    }
    next()
})

// Method to calculate fare
rideSchema.methods.calculateFare = function () {
    const rates = {
        cycle: { base: 10, perKm: 5, perMin: 0.5 },
        "electric-vehicle": { base: 20, perKm: 12, perMin: 1 },
    }

    const rate = rates[this.vehicleType]

    this.fare.baseFare = rate.base
    this.fare.distanceFare = this.distance * rate.perKm
    this.fare.timeFare = this.duration * rate.perMin
    this.fare.totalFare = this.fare.baseFare + this.fare.distanceFare + this.fare.timeFare
    this.fare.finalAmount = this.fare.totalFare - this.fare.discount

    return this.fare.finalAmount
}

// Method to generate ride OTP
rideSchema.methods.generateRideOTP = function () {
    const otp = Math.floor(1000 + Math.random() * 9000).toString()
    this.otp.code = otp
    return otp
}

module.exports = mongoose.model("Ride", rideSchema)
