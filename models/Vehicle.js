const mongoose = require("mongoose")

const vehicleSchema = new mongoose.Schema(
    {
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        type: {
            type: String,
            enum: ["cycle", "electric-vehicle"],
            required: true,
        },
        brand: {
            type: String,
            required: true,
            trim: true,
        },
        model: {
            type: String,
            required: true,
            trim: true,
        },
        year: {
            type: Number,
            required: true,
            min: 2015,
            max: new Date().getFullYear(),
        },
        description: {
            type: String,
            maxlength: 500,
        },
        registrationNumber: {
            type: String,
            sparse: true,
            unique: true,
        },
        images: [
            {
                url: String,
                publicId: String,
            },
        ],
        pricing: {
            dailyRate: {
                type: Number,
                required: true,
                min: 10,
            },
            weeklyRate: {
                type: Number,
                min: 50,
            },
            monthlyRate: {
                type: Number,
                min: 200,
            },
            securityDeposit: {
                type: Number,
                required: true,
                min: 100,
            },
        },
        location: {
            address: {
                type: String,
                required: true,
            },
            coordinates: {
                latitude: { type: Number, required: true },
                longitude: { type: Number, required: true },
            },
        },
        availability: {
            isAvailable: {
                type: Boolean,
                default: true,
            },
            availableFrom: {
                type: Date,
                required: true,
            },
            availableUntil: Date,
            unavailableDates: [
                {
                    from: Date,
                    to: Date,
                    reason: String,
                },
            ],
        },
        specifications: {
            color: String,
            features: [String],
            condition: {
                type: String,
                enum: ["excellent", "good", "fair"],
                default: "good",
            },
            // Electric vehicle specific
            batteryCapacity: Number,
            range: Number,
            chargingTime: Number,
            // Cycle specific
            gearCount: Number,
            frameSize: String,
        },
        maintenance: {
            lastServiceDate: Date,
            nextServiceDue: Date,
            serviceHistory: [
                {
                    date: Date,
                    type: String,
                    description: String,
                    cost: Number,
                    serviceProvider: String,
                },
            ],
        },
        rental: {
            totalBookings: { type: Number, default: 0 },
            totalEarnings: { type: Number, default: 0 },
            rating: {
                average: { type: Number, default: 0 },
                count: { type: Number, default: 0 },
            },
            utilizationRate: { type: Number, default: 0 },
        },
        status: {
            type: String,
            enum: ["active", "inactive", "maintenance", "rented"],
            default: "active",
        },
        isVerified: {
            type: Boolean,
            default: false,
        },
        verifiedAt: Date,
        verifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    {
        timestamps: true,
    },
)

// Indexes
vehicleSchema.index({ owner: 1 })
vehicleSchema.index({ type: 1 })
vehicleSchema.index({ status: 1 })
vehicleSchema.index({ "availability.isAvailable": 1 })
vehicleSchema.index({ "location.coordinates": "2dsphere" })
vehicleSchema.index({ "rental.rating.average": -1 })

// Virtual for full name
vehicleSchema.virtual("fullName").get(function () {
    return `${this.brand} ${this.model}`
})

// Method to check availability for specific dates
vehicleSchema.methods.isAvailableForDates = function (startDate, endDate) {
    if (!this.availability.isAvailable) return false

    const start = new Date(startDate)
    const end = new Date(endDate)

    // Check if dates are within available range
    if (start < this.availability.availableFrom) return false
    if (this.availability.availableUntil && end > this.availability.availableUntil) return false

    // Check against unavailable dates
    for (const unavailable of this.availability.unavailableDates) {
        if (start <= unavailable.to && end >= unavailable.from) {
            return false
        }
    }

    return true
}

// Method to calculate rental cost
vehicleSchema.methods.calculateRentalCost = function (startDate, endDate) {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24))

    let cost = 0

    if (days >= 30 && this.pricing.monthlyRate) {
        const months = Math.floor(days / 30)
        const remainingDays = days % 30
        cost = months * this.pricing.monthlyRate + remainingDays * this.pricing.dailyRate
    } else if (days >= 7 && this.pricing.weeklyRate) {
        const weeks = Math.floor(days / 7)
        const remainingDays = days % 7
        cost = weeks * this.pricing.weeklyRate + remainingDays * this.pricing.dailyRate
    } else {
        cost = days * this.pricing.dailyRate
    }

    return {
        days,
        rentalCost: cost,
        securityDeposit: this.pricing.securityDeposit,
        totalCost: cost + this.pricing.securityDeposit,
    }
}

module.exports = mongoose.model("Vehicle", vehicleSchema)
