const User = require("../models/User")
const Ride = require("../models/Ride")
const Rider = require("../models/Rider")
const Renter = require("../models/Renter")

// @desc    Debug user status (for testing only)
// @route   POST /api/user/debug-user
// @access  Public (temporary)
exports.debugUser = async (req, res) => {
    try {
        const { email } = req.body

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Please provide email",
            })
        }

        const user = await User.findOne({ email }).select("+password")

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            })
        }

        res.status(200).json({
            success: true,
            debug: {
                id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                roles: user.roles,
                isActive: user.isActive,
                isEmailVerified: user.isEmailVerified,
                isPhoneVerified: user.isPhoneVerified,
                loginAttempts: user.loginAttempts || 0,
                lockUntil: user.lockUntil,
                isLocked: user.isLocked(),
                hasPassword: !!user.password,
                lastLogin: user.lastLogin,
            },
        })
    } catch (error) {
        console.error("Debug user error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Reset user roles (for testing only)
// @route   POST /api/user/reset-roles
// @access  Private
exports.resetRoles = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            })
        }

        // Reset to only basic user role
        user.roles = ["user"]
        user.primaryRole = "user"
        await user.save()

        // Optionally remove from rider and renter collections
        await Rider.deleteOne({ userId: req.user.id })
        await Renter.deleteOne({ userId: req.user.id })

        res.status(200).json({
            success: true,
            message: "User roles reset successfully",
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                roles: user.roles,
                primaryRole: user.primaryRole,
            },
        })
    } catch (error) {
        console.error("Reset roles error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get user profile
// @route   GET /api/user/profile
// @access  Private
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password")

        res.status(200).json({
            success: true,
            data: user,
        })
    } catch (error) {
        console.error("Get profile error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Update user profile
// @route   PUT /api/user/profile
// @access  Private
exports.updateProfile = async (req, res) => {
    try {
        const { firstName, lastName, phone, address, preferences } = req.body

        const updateData = {}

        if (firstName) updateData.firstName = firstName
        if (lastName) updateData.lastName = lastName
        if (phone) updateData.phone = phone
        if (address) updateData.address = address
        if (preferences) updateData.preferences = preferences

        const user = await User.findByIdAndUpdate(req.user.id, updateData, {
            new: true,
            runValidators: true,
        }).select("-password")

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: user,
        })
    } catch (error) {
        console.error("Update profile error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get wallet information
// @route   GET /api/user/wallet
// @access  Private
exports.getWallet = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("userInfo.walletBalance")

        res.status(200).json({
            success: true,
            data: {
                balance: user.userInfo.walletBalance || 0,
            },
        })
    } catch (error) {
        console.error("Get wallet error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Add money to wallet
// @route   POST /api/user/wallet/add-money
// @access  Private
exports.addMoney = async (req, res) => {
    try {
        const { amount, paymentMethod, transactionId } = req.body

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid amount",
            })
        }

        const user = await User.findById(req.user.id)

        // Update wallet balance
        user.userInfo.walletBalance = (user.userInfo.walletBalance || 0) + amount
        await user.save()

        res.status(200).json({
            success: true,
            message: "Money added to wallet successfully",
            data: {
                balance: user.userInfo.walletBalance,
                amountAdded: amount,
            },
        })
    } catch (error) {
        console.error("Add money error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get transaction history
// @route   GET /api/user/wallet/transactions
// @access  Private
exports.getTransactions = async (req, res) => {
    try {
        const page = Number.parseInt(req.query.page) || 1
        const limit = Number.parseInt(req.query.limit) || 10
        const skip = (page - 1) * limit

        // Get rides for transaction history
        const rides = await Ride.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select("rideId fare.finalAmount payment.method createdAt status")

        const transactions = rides.map((ride) => ({
            id: ride._id,
            type: "ride_payment",
            amount: -ride.fare.finalAmount,
            method: ride.payment.method,
            description: `Ride payment - ${ride.rideId}`,
            date: ride.createdAt,
            status: ride.payment.status,
        }))

        res.status(200).json({
            success: true,
            data: transactions,
            pagination: {
                page,
                limit,
                total: rides.length,
            },
        })
    } catch (error) {
        console.error("Get transactions error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get favorite locations
// @route   GET /api/user/favorites
// @access  Private
exports.getFavoriteLocations = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("userInfo.favoriteLocations")

        res.status(200).json({
            success: true,
            data: user.userInfo.favoriteLocations || [],
        })
    } catch (error) {
        console.error("Get favorites error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Add favorite location
// @route   POST /api/user/favorites
// @access  Private
exports.addFavoriteLocation = async (req, res) => {
    try {
        const { name, address, coordinates, icon } = req.body

        if (!name || !address) {
            return res.status(400).json({
                success: false,
                message: "Please provide name and address",
            })
        }

        const user = await User.findById(req.user.id)

        const newFavorite = {
            name,
            address,
            coordinates,
            icon: icon || "fas fa-map-marker-alt",
            usageCount: 0,
        }

        user.userInfo.favoriteLocations.push(newFavorite)
        await user.save()

        res.status(201).json({
            success: true,
            message: "Favorite location added successfully",
            data: newFavorite,
        })
    } catch (error) {
        console.error("Add favorite error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Update favorite location
// @route   PUT /api/user/favorites/:id
// @access  Private
exports.updateFavoriteLocation = async (req, res) => {
    try {
        const { name, address, coordinates, icon } = req.body
        const favoriteId = req.params.id

        const user = await User.findById(req.user.id)
        const favorite = user.userInfo.favoriteLocations.id(favoriteId)

        if (!favorite) {
            return res.status(404).json({
                success: false,
                message: "Favorite location not found",
            })
        }

        if (name) favorite.name = name
        if (address) favorite.address = address
        if (coordinates) favorite.coordinates = coordinates
        if (icon) favorite.icon = icon

        await user.save()

        res.status(200).json({
            success: true,
            message: "Favorite location updated successfully",
            data: favorite,
        })
    } catch (error) {
        console.error("Update favorite error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Delete favorite location
// @route   DELETE /api/user/favorites/:id
// @access  Private
exports.deleteFavoriteLocation = async (req, res) => {
    try {
        const favoriteId = req.params.id

        const user = await User.findById(req.user.id)
        user.userInfo.favoriteLocations.pull(favoriteId)
        await user.save()

        res.status(200).json({
            success: true,
            message: "Favorite location deleted successfully",
        })
    } catch (error) {
        console.error("Delete favorite error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get ride history
// @route   GET /api/user/rides
// @access  Private
exports.getRideHistory = async (req, res) => {
    try {
        const page = Number.parseInt(req.query.page) || 1
        const limit = Number.parseInt(req.query.limit) || 10
        const skip = (page - 1) * limit
        const status = req.query.status

        const query = { user: req.user.id }
        if (status) query.status = status

        const rides = await Ride.find(query)
            .populate("rider", "firstName lastName profileImage")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)

        // Manually add rider ratings from the Rider collection
        const ridesWithRating = await Promise.all(
            rides.map(async (ride) => {
                const rideObj = ride.toObject()
                if (ride.rider) {
                    const riderProfile = await Rider.findOne({ userId: ride.rider._id }).select('rating')
                    if (riderProfile) {
                        rideObj.rider.rating = riderProfile.rating
                    }
                }
                return rideObj
            })
        )

        const total = await Ride.countDocuments(query)

        res.status(200).json({
            success: true,
            data: ridesWithRating,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        })
    } catch (error) {
        console.error("Get ride history error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Rate a ride
// @route   POST /api/user/rides/:id/rate
// @access  Private
exports.rateRide = async (req, res) => {
    try {
        const { rating, comment } = req.body
        const rideId = req.params.id

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid rating (1-5)",
            })
        }

        const ride = await Ride.findById(rideId)

        if (!ride) {
            return res.status(404).json({
                success: false,
                message: "Ride not found",
            })
        }

        if (ride.user.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to rate this ride",
            })
        }

        if (ride.status !== "completed") {
            return res.status(400).json({
                success: false,
                message: "Can only rate completed rides",
            })
        }

        if (ride.rating.userRating.rating) {
            return res.status(400).json({
                success: false,
                message: "Ride already rated",
            })
        }

        // Update ride rating
        ride.rating.userRating = {
            rating,
            comment,
            ratedAt: new Date(),
        }

        await ride.save()

        // Update rider's overall rating in the separate Rider collection
        if (ride.rider) {
            const rider = await Rider.findOne({ userId: ride.rider })
            if (rider) {
                const currentRating = rider.rating.average || 0
                const currentCount = rider.rating.count || 0

                const newCount = currentCount + 1
                const newAverage = (currentRating * currentCount + rating) / newCount

                rider.rating.average = Math.round(newAverage * 10) / 10
                rider.rating.count = newCount

                await rider.save()
            }
        }

        res.status(200).json({
            success: true,
            message: "Ride rated successfully",
        })
    } catch (error) {
        console.error("Rate ride error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Upload profile image
// @route   POST /api/user/profile/image
// @access  Private
exports.uploadProfileImage = async (req, res) => {
    try {
        // This would typically use multer and cloudinary
        // For now, we'll just return a placeholder response
        res.status(200).json({
            success: true,
            message: "Profile image upload functionality to be implemented",
        })
    } catch (error) {
        console.error("Upload image error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}
