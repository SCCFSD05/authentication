const mongoose = require("mongoose")

const renterSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        businessName: {
            type: String,
            required: [true, "Business name is required"],
            trim: true,
            maxlength: [100, "Business name cannot exceed 100 characters"],
        },
        businessType: {
            type: String,
            enum: ["individual", "partnership", "private_limited", "llp", "proprietorship"],
            default: "individual",
        },
        gstNumber: {
            type: String,
            trim: true,
            match: [/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Please enter a valid GST number"],
        },
        businessAddress: {
            street: String,
            city: String,
            state: String,
            pincode: String,
            country: {
                type: String,
                default: "India",
            },
        },
        totalVehicles: {
            type: Number,
            default: 0,
        },
        vehicleTypes: [{
            type: String,
            enum: ["bicycle", "motorcycle", "scooter", "car", "van", "truck"],
        }],
        isVerified: {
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
        totalBookings: {
            type: Number,
            default: 0,
        },
        totalEarnings: {
            type: Number,
            default: 0,
        },
        commissionRate: {
            type: Number,
            default: 0.15, // 15% commission
            min: 0,
            max: 1,
        },
        operatingAreas: [{
            city: String,
            areas: [String],
        }],
        businessHours: {
            isAlwaysOpen: {
                type: Boolean,
                default: false,
            },
            hours: {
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
        documents: {
            businessLicense: {
                url: String,
                verified: {
                    type: Boolean,
                    default: false,
                },
            },
            gstCertificate: {
                url: String,
                verified: {
                    type: Boolean,
                    default: false,
                },
            },
            panCard: {
                url: String,
                verified: {
                    type: Boolean,
                    default: false,
                },
            },
            addressProof: {
                url: String,
                verified: {
                    type: Boolean,
                    default: false,
                },
            },
        },
        bankDetails: {
            accountNumber: String,
            ifscCode: String,
            accountHolderName: String,
            bankName: String,
        },
        policies: {
            cancellationPolicy: {
                type: String,
                enum: ["flexible", "moderate", "strict"],
                default: "moderate",
            },
            instantBooking: {
                type: Boolean,
                default: true,
            },
            minimumBookingDuration: {
                type: Number,
                default: 1, // hours
            },
            maximumBookingDuration: {
                type: Number,
                default: 168, // 7 days in hours
            },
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

// Index for user reference
renterSchema.index({ userId: 1 })

// Index for business queries
renterSchema.index({ businessName: "text" })

module.exports = mongoose.model("Renter", renterSchema)
