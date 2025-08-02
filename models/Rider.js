const mongoose = require("mongoose")

const riderSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        licenseNumber: {
            type: String,
            required: [true, "License number is required"],
            unique: true,
            trim: true,
        },
        vehicleType: {
            type: String,
            required: [true, "Vehicle type is required"],
            enum: ["bicycle", "motorcycle", "scooter", "auto-rickshaw", "car"],
        },
        experience: {
            type: Number,
            required: [true, "Experience is required"],
            min: [0, "Experience cannot be negative"],
            max: [50, "Experience cannot exceed 50 years"],
        },
        isApproved: {
            type: Boolean,
            default: false,
        },
        isOnline: {
            type: Boolean,
            default: false,
        },
        rating: {
            average: {
                type: Number,
                default: 0,
                min: 0,
                max: 5,
            },
            count: {
                type: Number,
                default: 0,
            },
        },
        totalRides: {
            type: Number,
            default: 0,
        },
        totalEarnings: {
            type: Number,
            default: 0,
        },
        currentLocation: {
            type: {
                type: String,
                enum: ["Point"],
                default: "Point",
            },
            coordinates: {
                type: [Number], // [longitude, latitude]
                default: [0, 0],
            },
        },
        vehicleDetails: {
            make: String,
            model: String,
            year: Number,
            color: String,
            plateNumber: String,
        },
        documents: {
            license: {
                url: String,
                verified: {
                    type: Boolean,
                    default: false,
                },
            },
            vehicleRegistration: {
                url: String,
                verified: {
                    type: Boolean,
                    default: false,
                },
            },
            insurance: {
                url: String,
                verified: {
                    type: Boolean,
                    default: false,
                },
            },
        },
        availability: {
            isAvailable: {
                type: Boolean,
                default: true,
            },
            workingHours: {
                start: {
                    type: String,
                    default: "06:00",
                },
                end: {
                    type: String,
                    default: "22:00",
                },
            },
            workingDays: [{
                type: String,
                enum: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
            }],
        },
        bankDetails: {
            accountNumber: String,
            ifscCode: String,
            accountHolderName: String,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
)

// Index for geospatial queries
riderSchema.index({ currentLocation: "2dsphere" })

// Index for user reference
riderSchema.index({ userId: 1 })

module.exports = mongoose.model("Rider", riderSchema)
