const User = require("../models/User")
const Rider = require("../models/Rider")

// @desc    Register as rider
// @route   POST /api/riders/register
// @access  Private
exports.registerRider = async (req, res) => {
    try {
        const userId = req.user.id
        const {
            licenseNumber,
            vehicleType,
            experience,
            vehicleDetails,
        } = req.body

        // Check if user is already a rider
        const existingRider = await Rider.findOne({ userId })
        if (existingRider) {
            return res.status(400).json({
                success: false,
                message: "You are already registered as a rider",
            })
        }

        // Validate required fields
        if (!licenseNumber || !vehicleType || experience === undefined) {
            return res.status(400).json({
                success: false,
                message: "Please provide license number, vehicle type, and experience",
            })
        }

        // Create rider profile
        const rider = await Rider.create({
            userId,
            licenseNumber,
            vehicleType,
            experience,
            vehicleDetails: vehicleDetails || {},
        })

        // Update user roles
        const user = await User.findById(userId)
        if (!user.roles.includes("rider")) {
            user.roles.push("rider")
            await user.save()
        }

        res.status(201).json({
            success: true,
            message: "Rider registration successful. Your application is under review.",
            rider: {
                id: rider._id,
                licenseNumber: rider.licenseNumber,
                vehicleType: rider.vehicleType,
                experience: rider.experience,
                isApproved: rider.isApproved,
            },
        })
    } catch (error) {
        console.error("Rider registration error:", error)

        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "License number already exists",
            })
        }

        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get rider profile
// @route   GET /api/riders/profile
// @access  Private
exports.getRiderProfile = async (req, res) => {
    try {
        const rider = await Rider.findOne({ userId: req.user.id }).populate('userId', 'firstName lastName email phone')

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found",
            })
        }

        res.status(200).json({
            success: true,
            rider,
        })
    } catch (error) {
        console.error("Get rider profile error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Update rider profile
// @route   PUT /api/riders/profile
// @access  Private
exports.updateRiderProfile = async (req, res) => {
    try {
        const {
            vehicleDetails,
            availability,
            bankDetails,
        } = req.body

        const rider = await Rider.findOneAndUpdate(
            { userId: req.user.id },
            {
                ...(vehicleDetails && { vehicleDetails }),
                ...(availability && { availability }),
                ...(bankDetails && { bankDetails }),
            },
            { new: true, runValidators: true }
        )

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider profile not found",
            })
        }

        res.status(200).json({
            success: true,
            message: "Rider profile updated successfully",
            rider,
        })
    } catch (error) {
        console.error("Update rider profile error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get all riders (Admin only)
// @route   GET /api/riders
// @access  Private/Admin
exports.getAllRiders = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1
        const limit = parseInt(req.query.limit) || 10
        const skip = (page - 1) * limit

        const riders = await Rider.find()
            .populate('userId', 'firstName lastName email phone')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)

        const total = await Rider.countDocuments()

        res.status(200).json({
            success: true,
            riders,
            pagination: {
                current: page,
                pages: Math.ceil(total / limit),
                total,
            },
        })
    } catch (error) {
        console.error("Get all riders error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Approve/Reject rider
// @route   PUT /api/riders/:id/approval
// @access  Private/Admin
exports.updateRiderApproval = async (req, res) => {
    try {
        const { isApproved } = req.body
        const riderId = req.params.id

        const rider = await Rider.findByIdAndUpdate(
            riderId,
            { isApproved },
            { new: true }
        ).populate('userId', 'firstName lastName email')

        if (!rider) {
            return res.status(404).json({
                success: false,
                message: "Rider not found",
            })
        }

        res.status(200).json({
            success: true,
            message: `Rider ${isApproved ? 'approved' : 'rejected'} successfully`,
            rider,
        })
    } catch (error) {
        console.error("Update rider approval error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}
