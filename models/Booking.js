const mongoose = require("mongoose")

const bookingSchema = new mongoose.Schema(
    {
        bookingId: {
            type: String,
            unique: true,
            required: true,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        vehicle: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vehicle",
            required: true,
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        startDate: {
            type: Date,
            required: true,
        },
        endDate: {
            type: Date,
            required: true,
        },
        status: {
            type: String,
            enum: ["pending", "confirmed", "active", "completed", "cancelled"],
            default: "pending",
        },
        pricing: {
            days: { type: Number, required: true },
            dailyRate: { type: Number, required: true },
            rentalCost: { type: Number, required: true },
            securityDeposit: { type: Number, required: true },
            totalCost: { type: Number, required: true },
            discount: { type: Number, default: 0 },
            finalAmount: { type: Number, required: true },
        },
        payment: {
            method: {
                type: String,
                enum: ["wallet", "card", "upi"],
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
        pickup: {
            method: {
                type: String,
                enum: ["self", "delivery"],
                default: "self",
            },
            address: String,
            scheduledTime: Date,
            actualTime: Date,
            otp: String,
            verified: { type: Boolean, default: false },
        },
        return: {
            scheduledTime: Date,
            actualTime: Date,
            condition: {
                type: String,
                enum: ["excellent", "good", "fair", "damaged"],
            },
            notes: String,
            damageCharges: { type: Number, default: 0 },
        },
        rating: {
            userRating: {
                rating: { type: Number, min: 1, max: 5 },
                comment: String,
                ratedAt: Date,
            },
            ownerRating: {
                rating: { type: Number, min: 1, max: 5 },
                comment: String,
                ratedAt: Date,
            },
        },
        cancellation: {
            cancelledBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
            reason: String,
            cancelledAt: Date,
            refundAmount: Number,
        },
    },
    {
        timestamps: true,
    },
)

// Indexes
bookingSchema.index({ bookingId: 1 })
bookingSchema.index({ user: 1 })
bookingSchema.index({ vehicle: 1 })
bookingSchema.index({ owner: 1 })
bookingSchema.index({ status: 1 })
bookingSchema.index({ startDate: 1, endDate: 1 })

// Pre-save middleware to generate booking ID
bookingSchema.pre("save", function (next) {
    if (!this.bookingId) {
        this.bookingId = "B" + Date.now() + Math.floor(Math.random() * 1000)
    }
    next()
})

// Method to generate pickup OTP
bookingSchema.methods.generatePickupOTP = function () {
    const otp = Math.floor(1000 + Math.random() * 9000).toString()
    this.pickup.otp = otp
    return otp
}

// Method to calculate refund amount
bookingSchema.methods.calculateRefund = function () {
    const now = new Date()
    const startDate = new Date(this.startDate)
    const hoursUntilStart = (startDate - now) / (1000 * 60 * 60)

    let refundPercentage = 0

    if (hoursUntilStart >= 24) {
        refundPercentage = 0.9 // 90% refund
    } else if (hoursUntilStart >= 12) {
        refundPercentage = 0.7 // 70% refund
    } else if (hoursUntilStart >= 6) {
        refundPercentage = 0.5 // 50% refund
    } else {
        refundPercentage = 0.2 // 20% refund
    }

    return Math.floor(this.pricing.finalAmount * refundPercentage)
}

module.exports = mongoose.model("Booking", bookingSchema)
