const express = require("express")
const {
    register,
    login,
    logout,
    sendOTP,
    verifyOTP,
    forgotPassword,
    resetPassword,
    changePassword,
    refreshToken,
    adminLogin,
} = require("../controllers/authController")
const { protect } = require("../middleware/auth")

const router = express.Router()

// Public routes
router.post("/register", register)
router.post("/login", login)
router.post("/admin-login", adminLogin)
router.post("/send-otp", sendOTP)
router.post("/verify-otp", verifyOTP)
router.post("/forgot-password", forgotPassword)
router.post("/reset-password", resetPassword)
router.post("/refresh-token", refreshToken)

// Protected routes
router.post("/logout", protect, logout)
router.put("/change-password", protect, changePassword)

module.exports = router
