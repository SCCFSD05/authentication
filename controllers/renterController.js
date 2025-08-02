const User = require("../models/User")
const Renter = require("../models/Renter")

// @desc    Register as renter
// @route   POST /api/renters/register
// @access  Private
exports.registerRenter = async (req, res) => {
    try {
        const userId = req.user.id
        const {
            businessName,
            businessType,
            gstNumber,
            businessAddress,
            vehicleTypes,
            operatingAreas,
        } = req.body

        // Check if user is already a renter
        const existingRenter = await Renter.findOne({ userId })
        if (existingRenter) {
            return res.status(400).json({
                success: false,
                message: "You are already registered as a renter",
            })
        }

        // Validate required fields
        if (!businessName) {
            return res.status(400).json({
                success: false,
                message: "Please provide business name",
            })
        }

        // Create renter profile
        const renter = await Renter.create({
            userId,
            businessName,
            businessType: businessType || "individual",
            gstNumber,
            businessAddress: businessAddress || {},
            vehicleTypes: vehicleTypes || [],
            operatingAreas: operatingAreas || [],
        })

        // Update user roles
        const user = await User.findById(userId)
        if (!user.roles.includes("renter")) {
            user.roles.push("renter")
            await user.save()
        }

        res.status(201).json({
            success: true,
            message: "Renter registration successful. Your business profile is under review.",
            renter: {
                id: renter._id,
                businessName: renter.businessName,
                businessType: renter.businessType,
                isVerified: renter.isVerified,
                totalVehicles: renter.totalVehicles,
            },
        })
    } catch (error) {
        console.error("Renter registration error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get renter profile
// @route   GET /api/renters/profile
// @access  Private
exports.getRenterProfile = async (req, res) => {
    try {
        const renter = await Renter.findOne({ userId: req.user.id }).populate('userId', 'firstName lastName email phone')

        if (!renter) {
            return res.status(404).json({
                success: false,
                message: "Renter profile not found",
            })
        }

        res.status(200).json({
            success: true,
            renter,
        })
    } catch (error) {
        console.error("Get renter profile error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Update renter profile
// @route   PUT /api/renters/profile
// @access  Private
exports.updateRenterProfile = async (req, res) => {
    try {
        const {
            businessName,
            businessType,
            gstNumber,
            businessAddress,
            vehicleTypes,
            operatingAreas,
            bankDetails,
        } = req.body

        const renter = await Renter.findOne({ userId: req.user.id })

        if (!renter) {
            return res.status(404).json({
                success: false,
                message: "Renter profile not found",
            })
        }

        // Update fields
        if (businessName) renter.businessName = businessName
        if (businessType) renter.businessType = businessType
        if (gstNumber) renter.gstNumber = gstNumber
        if (businessAddress) renter.businessAddress = { ...renter.businessAddress, ...businessAddress }
        if (vehicleTypes) renter.vehicleTypes = vehicleTypes
        if (operatingAreas) renter.operatingAreas = operatingAreas
        if (bankDetails) renter.bankDetails = { ...renter.bankDetails, ...bankDetails }

        await renter.save()

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            renter,
        })
    } catch (error) {
        console.error("Update renter profile error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get all renters (Admin only)
// @route   GET /api/renters
// @access  Private/Admin
exports.getAllRenters = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1
        const limit = parseInt(req.query.limit) || 10
        const skip = (page - 1) * limit

        const renters = await Renter.find()
            .populate('userId', 'firstName lastName email phone')
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1 })

        const total = await Renter.countDocuments()

        res.status(200).json({
            success: true,
            count: renters.length,
            total,
            page,
            pages: Math.ceil(total / limit),
            renters,
        })
    } catch (error) {
        console.error("Get all renters error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Update renter verification status (Admin only)
// @route   PUT /api/renters/:id/verification
// @access  Private/Admin
exports.updateRenterVerification = async (req, res) => {
    try {
        const { isVerified, rejectionReason } = req.body

        const renter = await Renter.findById(req.params.id).populate('userId', 'firstName lastName email')

        if (!renter) {
            return res.status(404).json({
                success: false,
                message: "Renter not found",
            })
        }

        renter.isVerified = isVerified
        if (rejectionReason && !isVerified) {
            renter.rejectionReason = rejectionReason
        }

        await renter.save()

        res.status(200).json({
            success: true,
            message: `Renter ${isVerified ? 'verified' : 'rejected'} successfully`,
            renter,
        })
    } catch (error) {
        console.error("Update renter verification error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Add vehicles to renter profile
// @route   POST /api/renters/vehicles
// @access  Private
exports.addVehicle = async (req, res) => {
    try {
        const { count, vehicleType } = req.body

        if (!count || !vehicleType) {
            return res.status(400).json({
                success: false,
                message: "Please provide vehicle count and type",
            })
        }

        const renter = await Renter.findOne({ userId: req.user.id })

        if (!renter) {
            return res.status(404).json({
                success: false,
                message: "Renter profile not found",
            })
        }

        // Update total vehicles count
        renter.totalVehicles += parseInt(count)

        // Add to vehicle types if not already present
        if (!renter.vehicleTypes.includes(vehicleType)) {
            renter.vehicleTypes.push(vehicleType)
        }

        await renter.save()

        res.status(200).json({
            success: true,
            message: "Vehicles added successfully",
            renter: {
                totalVehicles: renter.totalVehicles,
                vehicleTypes: renter.vehicleTypes,
            },
        })
    } catch (error) {
        console.error("Add vehicles error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Get renter vehicles
// @route   GET /api/renters/vehicles
// @access  Private
exports.getRenterVehicles = async (req, res) => {
    try {
        const renter = await Renter.findOne({ userId: req.user.id }).select('totalVehicles vehicleTypes')

        if (!renter) {
            return res.status(404).json({
                success: false,
                message: "Renter profile not found",
            })
        }

        res.status(200).json({
            success: true,
            vehicles: {
                totalVehicles: renter.totalVehicles,
                vehicleTypes: renter.vehicleTypes,
            },
        })
    } catch (error) {
        console.error("Get renter vehicles error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Update vehicle information
// @route   PUT /api/renters/vehicles/:vehicleId
// @access  Private
exports.updateVehicle = async (req, res) => {
    try {
        const { vehicleType, count } = req.body

        const renter = await Renter.findOne({ userId: req.user.id })

        if (!renter) {
            return res.status(404).json({
                success: false,
                message: "Renter profile not found",
            })
        }

        if (vehicleType && !renter.vehicleTypes.includes(vehicleType)) {
            renter.vehicleTypes.push(vehicleType)
        }

        if (count) {
            renter.totalVehicles = Math.max(0, parseInt(count))
        }

        await renter.save()

        res.status(200).json({
            success: true,
            message: "Vehicle information updated successfully",
            renter: {
                totalVehicles: renter.totalVehicles,
                vehicleTypes: renter.vehicleTypes,
            },
        })
    } catch (error) {
        console.error("Update vehicle error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Remove vehicle type
// @route   DELETE /api/renters/vehicles/:vehicleId
// @access  Private
exports.deleteVehicle = async (req, res) => {
    try {
        const { vehicleId } = req.params // This will be the vehicle type to remove

        const renter = await Renter.findOne({ userId: req.user.id })

        if (!renter) {
            return res.status(404).json({
                success: false,
                message: "Renter profile not found",
            })
        }

        // Remove vehicle type from array
        renter.vehicleTypes = renter.vehicleTypes.filter(type => type !== vehicleId)

        await renter.save()

        res.status(200).json({
            success: true,
            message: "Vehicle type removed successfully",
            renter: {
                totalVehicles: renter.totalVehicles,
                vehicleTypes: renter.vehicleTypes,
            },
        })
    } catch (error) {
        console.error("Delete vehicle error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}
