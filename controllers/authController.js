const crypto = require("crypto")
const jwt = require("jsonwebtoken") // Import jwt
const User = require("../models/User")
const { sendEmail } = require("../utils/sendEmail")

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            phone,
            password,
            userType,
        } = req.body

        // Check if user already exists
        const existingUser = await User.findOne({
            $or: [{ email }, { phone }],
        })

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "User already exists with this email or phone number",
            })
        }

        // Create user object with role
        const userData = {
            firstName,
            lastName,
            email,
            phone,
            password,
            roles: [userType || "user"],
            primaryRole: userType || "user",
        }

        // Create user
        const user = await User.create(userData)

        // Generate OTP for email verification
        const emailOTP = user.generateOTP("email_verification")

        await user.save()

        // Send verification email
        try {
            await sendEmail({
                email: user.email,
                subject: "Welcome to EcoRide - Verify Your Email",
                message: `Hi ${user.firstName},\n\nWelcome to EcoRide! Your email verification OTP is: ${emailOTP}\n\nThis OTP will expire in 10 minutes.\n\nBest regards,\nThe EcoRide Team`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                        <h2 style="color: #4CAF50;">Welcome to EcoRide! 🚴‍♂️</h2>
                        <p>Hi <strong>${user.firstName}</strong>,</p>
                        <p>Thank you for joining EcoRide! To complete your registration, please verify your email address using the OTP below:</p>
                        <div style="background-color: #f5f5f5; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px;">
                            <h1 style="color: #333; font-size: 32px; margin: 0; letter-spacing: 5px;">${emailOTP}</h1>
                        </div>
                        <p><strong>Note:</strong> This OTP will expire in 10 minutes.</p>
                        <p>If you didn't create an account with EcoRide, please ignore this email.</p>
                        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
                        <p style="color: #666; font-size: 14px;">Best regards,<br>The EcoRide Team</p>
                    </div>
                `
            })
        } catch (error) {
            console.error("Error sending verification email:", error)
        }

        // Generate token
        const token = user.generateAuthToken()

        res.status(201).json({
            success: true,
            message: "User registered successfully. Please verify your email and phone number.",
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                roles: user.roles,
                primaryRole: user.primaryRole,
                isEmailVerified: user.isEmailVerified,
                isPhoneVerified: user.isPhoneVerified,
            },
        })
    } catch (error) {
        console.error("Registration error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message,
        })
    }
}

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const { email, password, userType } = req.body

        // Validate email and password
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password",
            })
        }

        // Check for user and include password
        const user = await User.findOne({ email }).select("+password")

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            })
        }

        // Check if account is locked
        if (user.isLocked()) {
            return res.status(423).json({
                success: false,
                message: "Account temporarily locked due to too many failed login attempts",
            })
        }

        // Check if user type matches (except for admin)
        if (userType && userType !== "admin" && !user.roles.includes(userType)) {
            await user.incLoginAttempts()
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            })
        }

        // Check password
        const isMatch = await user.comparePassword(password)

        if (!isMatch) {
            await user.incLoginAttempts()
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            })
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: "Account is deactivated",
            })
        }

        // Reset login attempts and update last login
        await user.resetLoginAttempts()
        user.lastLogin = new Date()
        await user.save()

        // Generate token
        const token = user.generateAuthToken()

        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                roles: user.roles,
                primaryRole: user.primaryRole,
                isEmailVerified: user.isEmailVerified,
                isPhoneVerified: user.isPhoneVerified,
                profileImage: user.profileImage,
            },
        })
    } catch (error) {
        console.error("Login error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Admin login
// @route   POST /api/auth/admin-login
// @access  Public
exports.adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body

        // Validate email and password
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password",
            })
        }

        // Check for admin user
        const user = await User.findOne({
            email,
            roles: "admin",
        }).select("+password")

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid admin credentials",
            })
        }

        // Check if account is locked
        if (user.isLocked()) {
            return res.status(423).json({
                success: false,
                message: "Account temporarily locked due to too many failed login attempts",
            })
        }

        // Check password
        const isMatch = await user.comparePassword(password)

        if (!isMatch) {
            await user.incLoginAttempts()
            return res.status(401).json({
                success: false,
                message: "Invalid admin credentials",
            })
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: "Admin account is deactivated",
            })
        }

        // Reset login attempts and update last login
        await user.resetLoginAttempts()
        user.lastLogin = new Date()
        await user.save()

        // Generate token
        const token = user.generateAuthToken()

        res.status(200).json({
            success: true,
            message: "Admin login successful",
            token,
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
        console.error("Admin login error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Send OTP
// @route   POST /api/auth/send-otp
// @access  Public
exports.sendOTP = async (req, res) => {
    try {
        const { email, phone, purpose } = req.body

        if (!email && !phone) {
            return res.status(400).json({
                success: false,
                message: "Please provide email or phone number",
            })
        }

        // Find user
        const query = {}
        if (email) query.email = email
        if (phone) query.phone = phone

        const user = await User.findOne(query)

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            })
        }

        // Generate OTP
        const otp = user.generateOTP(purpose || "email_verification")
        await user.save()

        // Send OTP
        try {
            if (email && (purpose === "email_verification" || purpose === "password_reset" || purpose === "login")) {
                await sendEmail({
                    email: user.email,
                    subject: `EcoRide - ${purpose === "password_reset" ? "Password Reset" : "Email Verification"} OTP`,
                    message: `Your OTP is: ${otp}. This OTP will expire in 10 minutes.`,
                })
            }

            res.status(200).json({
                success: true,
                message: "OTP sent successfully",
            })
        } catch (error) {
            console.error("Error sending OTP:", error)
            res.status(500).json({
                success: false,
                message: "Failed to send OTP",
            })
        }
    } catch (error) {
        console.error("Send OTP error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
exports.verifyOTP = async (req, res) => {
    try {
        const { email, phone, otp, purpose } = req.body

        if (!otp) {
            return res.status(400).json({
                success: false,
                message: "Please provide OTP",
            })
        }

        if (!email && !phone) {
            return res.status(400).json({
                success: false,
                message: "Please provide email or phone number",
            })
        }

        // Find user
        const query = {}
        if (email) query.email = email
        if (phone) query.phone = phone

        const user = await User.findOne(query)

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            })
        }

        // Verify OTP
        const verification = user.verifyOTP(otp, purpose || "email_verification")

        if (!verification.success) {
            await user.save() // Save the incremented attempts
            return res.status(400).json({
                success: false,
                message: verification.message,
            })
        }

        // Update verification status
        if (purpose === "email_verification") {
            user.isEmailVerified = true
        } else if (purpose === "phone_verification") {
            user.isPhoneVerified = true
        }

        await user.save()

        res.status(200).json({
            success: true,
            message: "OTP verified successfully",
        })
    } catch (error) {
        console.error("Verify OTP error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body

        const user = await User.findOne({ email })

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            })
        }

        // Generate OTP for password reset
        const resetOTP = user.generateOTP("password_reset")

        await user.save()

        // Send reset OTP email
        try {
            await sendEmail({
                email: user.email,
                subject: "EcoRide - Password Reset Code",
                message: `Hi ${user.firstName},\n\nYour password reset OTP is: ${resetOTP}\n\nThis OTP will expire in 10 minutes.\n\nIf you didn't request this, please ignore this email.\n\nBest regards,\nThe EcoRide Team`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                        <h2 style="color: #4CAF50;">Password Reset Request 🔐</h2>
                        <p>Hi <strong>${user.firstName}</strong>,</p>
                        <p>We received a request to reset your password. Use the OTP below to create a new password:</p>
                        <div style="background-color: #f5f5f5; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px;">
                            <h1 style="color: #333; font-size: 32px; margin: 0; letter-spacing: 5px;">${resetOTP}</h1>
                        </div>
                        <p><strong>Note:</strong> This OTP will expire in 10 minutes.</p>
                        <p>If you didn't request a password reset, please ignore this email. Your password will remain unchanged.</p>
                        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
                        <p style="color: #666; font-size: 14px;">Best regards,<br>The EcoRide Team</p>
                    </div>
                `
            })

            res.status(200).json({
                success: true,
                message: "Password reset OTP sent to your email",
            })
        } catch (error) {
            console.error("Email send error:", error)

            // Clear the OTP if email sending fails
            user.otp = undefined
            await user.save()

            return res.status(500).json({
                success: false,
                message: "Email could not be sent",
            })
        }
    } catch (error) {
        console.error("Forgot password error:", error)
        res.status(500).json({
            success: false,
            message: "Server error",
        })
    }
}

// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
    try {
        const { email, resetToken, newPassword } = req.body

        if (!email || !resetToken || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Please provide email, reset code, and new password",
            })
        }

        // Find user by email
        const user = await User.findOne({ email })

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            })
        }

        // Verify OTP
        const verification = user.verifyOTP(resetToken, "password_reset")

        if (!verification.success) {
            await user.save() // Save the incremented attempts
            return res.status(400).json({
                success: false,
                message: verification.message,
            })
        }

        // Set new password
        user.password = newPassword

        await user.save()

        // Generate token
        const authToken = user.generateAuthToken()

        res.status(200).json({
            success: true,
            message: "Password reset successful",
            token: authToken,
        })
    } catch (error) {
        console.error("Reset password error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Please provide current and new password",
            })
        }

        // Get user with password
        const user = await User.findById(req.user.id).select("+password")

        // Check current password
        const isMatch = await user.comparePassword(currentPassword)

        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect",
            })
        }

        // Set new password
        user.password = newPassword
        await user.save()

        res.status(200).json({
            success: true,
            message: "Password changed successfully",
        })
    } catch (error) {
        console.error("Change password error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
    try {
        // In a more complex setup, you might want to blacklist the token
        // For now, we'll just send a success response
        res.status(200).json({
            success: true,
            message: "Logged out successfully",
        })
    } catch (error) {
        console.error("Logout error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}

// @desc    Refresh token
// @route   POST /api/auth/refresh-token
// @access  Public
exports.refreshToken = async (req, res) => {
    try {
        const { token } = req.body

        if (!token) {
            return res.status(400).json({
                success: false,
                message: "Please provide token",
            })
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET)
            const user = await User.findById(decoded.id)

            if (!user || !user.isActive) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid token",
                })
            }

            const newToken = user.generateAuthToken()

            res.status(200).json({
                success: true,
                token: newToken,
            })
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: "Invalid token",
            })
        }
    } catch (error) {
        console.error("Refresh token error:", error)
        res.status(500).json({
            success: false,
            message: "Server Error",
        })
    }
}
