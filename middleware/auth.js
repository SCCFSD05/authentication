const jwt = require("jsonwebtoken")
const User = require("../models/User")

// Protect routes - general authentication
exports.protect = async (req, res, next) => {
    try {
        let token

        // Get token from header
        if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
            token = req.headers.authorization.split(" ")[1]
        }

        // Make sure token exists
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized to access this route",
            })
        }

        try {
            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET)

            // Get user from token
            const user = await User.findById(decoded.id).select("-password")

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "No user found with this token",
                })
            }

            // Check if user is active
            if (!user.isActive) {
                return res.status(401).json({
                    success: false,
                    message: "User account is deactivated",
                })
            }

            req.user = user
            next()
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: "Not authorized to access this route",
            })
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// Grant access to specific roles
exports.authorize = (...roles) => {
    return (req, res, next) => {
        // Check if user has any of the required roles
        const hasRequiredRole = roles.some(role => req.user.roles.includes(role))

        if (!hasRequiredRole) {
            return res.status(403).json({
                success: false,
                message: `User with roles [${req.user.roles.join(', ')}] is not authorized to access this route`,
            })
        }
        next()
    }
}

// Check if user is verified
exports.requireVerification = (req, res, next) => {
    if (!req.user.isEmailVerified || !req.user.isPhoneVerified) {
        return res.status(403).json({
            success: false,
            message: "Please verify your email and phone number to access this feature",
        })
    }
    next()
}

// Check if user has specific role
exports.requireRole = (role) => {
    return (req, res, next) => {
        if (!req.user.roles.includes(role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. ${role} role required.`,
            })
        }
        next()
    }
}

// Check if rider is approved (now checks separate Rider collection)
exports.requireRiderApproval = async (req, res, next) => {
    try {
        if (req.user.roles.includes("rider")) {
            const Rider = require("../models/Rider")
            const rider = await Rider.findOne({ userId: req.user._id })

            if (!rider || !rider.isApproved) {
                return res.status(403).json({
                    success: false,
                    message: "Your rider application is still under review",
                })
            }
        }
        next()
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error checking rider approval status",
        })
    }
}

// Optional authentication - doesn't fail if no token
exports.optionalAuth = async (req, res, next) => {
    try {
        let token

        if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
            token = req.headers.authorization.split(" ")[1]
        }

        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET)
                const user = await User.findById(decoded.id).select("-password")

                if (user && user.isActive) {
                    req.user = user
                }
            } catch (error) {
                // Token invalid, but continue without user
            }
        }

        next()
    } catch (error) {
        next()
    }
}
