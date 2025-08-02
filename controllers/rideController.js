const Ride = require("../models/Ride")
const User = require("../models/User")

// @desc    Book a ride
// @route   POST /api/rides/book
// @access  Private (User only)
exports.bookRide = async (req, res) => {
    try {
        const { pickup, destination, vehicleType, scheduledTime } = req.body

        // Validate required fields
        if (!pickup || !destination || !vehicleType) {
            return res.status(400).json({
                success: false,
                message: "Please provide pickup, destination, and vehicle type",
            })
        }

        // Calculate estimated distance and fare
        const distance = calculateDistance(pickup.coordinates, destination.coordinates)

        const ride = new Ride({
            user: req.user.id,
            pickup,
            destination,
            vehicleType,
            scheduledTime: scheduledTime || new Date(),
            distance,
            payment: {
                method: req.user.preferences?.paymentMethod || "wallet",
            },
        })

        // Calculate fare
        ride.calculateFare()

        // Generate ride OTP
        ride.generateRideOTP()

        await ride.save()

        // Find nearby riders (simplified logic)
        const nearbyRiders = await findNearbyRiders(pickup.coordinates, vehicleType)

        res.status(201).json({
            success: true,
            message: "Ride booked successfully",
            data: {
                ride,
                nearbyRiders: nearbyRiders.length,
                estimatedArrival: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
            },
        })
    } catch (error) {
        console.error("Book ride error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message, // Add error details for debugging
        })
    }
}

// @desc    Get rides (user's rides or rider's available rides)
// @route   GET /api/rides/my-rides
// @access  Private
exports.getRides = async (req, res) => {
    try {
        const page = Number.parseInt(req.query.page) || 1
        const limit = Number.parseInt(req.query.limit) || 10
        const skip = (page - 1) * limit
        const status = req.query.status

        let query = {}

        if (req.user.userType === "user") {
            query.user = req.user.id
        } else if (req.user.userType === "rider") {
            if (status === "available") {
                query = {
                    status: "requested",
                    rider: null,
                    vehicleType: {
                        $in:
                            req.user.riderInfo.vehicleType === "both"
                                ? ["cycle", "electric-vehicle"]
                                : [req.user.riderInfo.vehicleType],
                    },
                }
            } else {
                query.rider = req.user.id
            }
        }

        if (status && status !== "available") {
            query.status = status
        }

        const rides = await Ride.find(query)
            .populate("user", "firstName lastName profileImage userInfo.rating")
            .populate("rider", "firstName lastName profileImage riderInfo.rating")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)

        const total = await Ride.countDocuments(query)

        res.status(200).json({
            success: true,
            data: rides,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        })
    } catch (error) {
        console.error("Get rides error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get single ride
// @route   GET /api/rides/:id
// @access  Private
exports.getRide = async (req, res) => {
    try {
        const ride = await Ride.findById(req.params.id)
            .populate("user", "firstName lastName profileImage phone userInfo.rating")
            .populate("rider", "firstName lastName profileImage phone riderInfo.rating")

        if (!ride) {
            return res.status(404).json({
                success: false,
                message: "Ride not found",
            })
        }

        // Check if user is authorized to view this ride
        if (ride.user._id.toString() !== req.user.id && (!ride.rider || ride.rider._id.toString() !== req.user.id)) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to view this ride",
            })
        }

        res.status(200).json({
            success: true,
            data: ride,
        })
    } catch (error) {
        console.error("Get ride error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Cancel a ride
// @route   PUT /api/rides/:id/cancel
// @access  Private
exports.cancelRide = async (req, res) => {
    try {
        const { reason } = req.body
        const ride = await Ride.findById(req.params.id)

        if (!ride) {
            return res.status(404).json({
                success: false,
                message: "Ride not found",
            })
        }

        // Check if user is authorized to cancel
        if (ride.user.toString() !== req.user.id && (!ride.rider || ride.rider.toString() !== req.user.id)) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to cancel this ride",
            })
        }

        // Check if ride can be cancelled
        if (["completed", "cancelled"].includes(ride.status)) {
            return res.status(400).json({
                success: false,
                message: "Cannot cancel this ride",
            })
        }

        ride.status = "cancelled"
        ride.cancelledAt = new Date()
        ride.cancellationReason = reason

        await ride.save()

        res.status(200).json({
            success: true,
            message: "Ride cancelled successfully",
            data: ride,
        })
    } catch (error) {
        console.error("Cancel ride error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Accept a ride (Rider only)
// @route   PUT /api/rides/:id/accept
// @access  Private (Rider only)
exports.acceptRide = async (req, res) => {
    try {
        const ride = await Ride.findById(req.params.id)

        if (!ride) {
            return res.status(404).json({
                success: false,
                message: "Ride not found",
            })
        }

        if (ride.status !== "requested") {
            return res.status(400).json({
                success: false,
                message: "Ride is not available for acceptance",
            })
        }

        // Check if rider is online and approved
        if (!req.user.riderInfo.isOnline || !req.user.riderInfo.isApproved) {
            return res.status(403).json({
                success: false,
                message: "Rider must be online and approved",
            })
        }

        // Check vehicle type compatibility
        const riderVehicleTypes =
            req.user.riderInfo.vehicleType === "both" ? ["cycle", "electric-vehicle"] : [req.user.riderInfo.vehicleType]

        if (!riderVehicleTypes.includes(ride.vehicleType)) {
            return res.status(400).json({
                success: false,
                message: "Vehicle type mismatch",
            })
        }

        ride.rider = req.user.id
        ride.status = "accepted"
        ride.acceptedAt = new Date()
        ride.estimatedArrival = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

        await ride.save()

        res.status(200).json({
            success: true,
            message: "Ride accepted successfully",
            data: ride,
        })
    } catch (error) {
        console.error("Accept ride error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Start a ride (Rider only)
// @route   PUT /api/rides/:id/start
// @access  Private (Rider only)
exports.startRide = async (req, res) => {
    try {
        const { otp } = req.body
        const ride = await Ride.findById(req.params.id)

        if (!ride) {
            return res.status(404).json({
                success: false,
                message: "Ride not found",
            })
        }

        if (ride.rider.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to start this ride",
            })
        }

        if (ride.status !== "rider_arrived") {
            return res.status(400).json({
                success: false,
                message: "Ride cannot be started at this time",
            })
        }

        // Verify OTP
        if (ride.otp.code !== otp) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP",
            })
        }

        ride.status = "in_progress"
        ride.startedAt = new Date()
        ride.otp.verified = true

        await ride.save()

        res.status(200).json({
            success: true,
            message: "Ride started successfully",
            data: ride,
        })
    } catch (error) {
        console.error("Start ride error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Complete a ride (Rider only)
// @route   PUT /api/rides/:id/complete
// @access  Private (Rider only)
exports.completeRide = async (req, res) => {
    try {
        const { finalDistance, finalDuration } = req.body
        const ride = await Ride.findById(req.params.id).populate("user")

        if (!ride) {
            return res.status(404).json({
                success: false,
                message: "Ride not found",
            })
        }

        if (ride.rider.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to complete this ride",
            })
        }

        if (ride.status !== "in_progress") {
            return res.status(400).json({
                success: false,
                message: "Ride is not in progress",
            })
        }

        // Update ride details
        ride.status = "completed"
        ride.completedAt = new Date()

        if (finalDistance) ride.distance = finalDistance
        if (finalDuration) ride.duration = finalDuration

        // Recalculate fare with actual distance/duration
        ride.calculateFare()

        // Process payment
        if (ride.payment.method === "wallet") {
            const user = ride.user
            if (user.userInfo.walletBalance >= ride.fare.finalAmount) {
                user.userInfo.walletBalance -= ride.fare.finalAmount
                user.userInfo.totalSpent = (user.userInfo.totalSpent || 0) + ride.fare.finalAmount
                user.userInfo.totalRides = (user.userInfo.totalRides || 0) + 1

                // Calculate CO2 saved (approximate)
                const co2Saved = ride.distance * (ride.vehicleType === "cycle" ? 0.21 : 0.15) // kg CO2 per km
                user.userInfo.co2Saved = (user.userInfo.co2Saved || 0) + co2Saved

                await user.save()

                ride.payment.status = "completed"
                ride.payment.paidAt = new Date()
            } else {
                ride.payment.status = "failed"
            }
        }

        // Update rider stats
        const rider = await User.findById(req.user.id)
        rider.riderInfo.totalRides = (rider.riderInfo.totalRides || 0) + 1
        rider.riderInfo.totalEarnings = (rider.riderInfo.totalEarnings || 0) + ride.fare.finalAmount * 0.8 // 80% to rider
        await rider.save()

        await ride.save()

        res.status(200).json({
            success: true,
            message: "Ride completed successfully",
            data: ride,
        })
    } catch (error) {
        console.error("Complete ride error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get nearby riders
// @route   GET /api/rides/nearby-riders
// @access  Private (User only)
exports.getNearbyRiders = async (req, res) => {
    try {
        const { latitude, longitude, vehicleType, radius = 5 } = req.query

        if (!latitude || !longitude) {
            return res.status(400).json({
                success: false,
                message: "Please provide latitude and longitude",
            })
        }

        const riders = await findNearbyRiders(
            { latitude: Number.parseFloat(latitude), longitude: Number.parseFloat(longitude) },
            vehicleType,
            Number.parseFloat(radius),
        )

        res.status(200).json({
            success: true,
            data: riders,
        })
    } catch (error) {
        console.error("Get nearby riders error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Update rider location
// @route   PUT /api/rides/location/update
// @access  Private (Rider only)
exports.updateLocation = async (req, res) => {
    try {
        const { latitude, longitude } = req.body

        if (!latitude || !longitude) {
            return res.status(400).json({
                success: false,
                message: "Please provide latitude and longitude",
            })
        }

        const rider = await User.findById(req.user.id)

        rider.riderInfo.currentLocation = {
            latitude,
            longitude,
            updatedAt: new Date(),
        }

        await rider.save()

        res.status(200).json({
            success: true,
            message: "Location updated successfully",
        })
    } catch (error) {
        console.error("Update location error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// Helper function to calculate distance between two coordinates
function calculateDistance(coord1, coord2) {
    const R = 6371 // Radius of the Earth in kilometers
    const dLat = ((coord2.latitude - coord1.latitude) * Math.PI) / 180
    const dLon = ((coord2.longitude - coord1.longitude) * Math.PI) / 180
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((coord1.latitude * Math.PI) / 180) *
        Math.cos((coord2.latitude * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    const distance = R * c // Distance in kilometers
    return Math.round(distance * 100) / 100 // Round to 2 decimal places
}

// Helper function to find nearby riders
async function findNearbyRiders(coordinates, vehicleType, radius = 5) {
    const query = {
        userType: "rider",
        "riderInfo.isOnline": true,
        "riderInfo.isApproved": true,
        "riderInfo.currentLocation": {
            $near: {
                $geometry: {
                    type: "Point",
                    coordinates: [coordinates.longitude, coordinates.latitude],
                },
                $maxDistance: radius * 1000, // Convert km to meters
            },
        },
    }

    if (vehicleType && vehicleType !== "both") {
        query.$or = [{ "riderInfo.vehicleType": vehicleType }, { "riderInfo.vehicleType": "both" }]
    }

    const riders = await User.find(query)
        .select("firstName lastName profileImage riderInfo.rating riderInfo.currentLocation riderInfo.vehicleType")
        .limit(10)

    return riders
}
