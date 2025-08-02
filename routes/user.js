const express = require("express")
const {
    getProfile,
    updateProfile,
    uploadProfileImage,
    getWallet,
    addMoney,
    getTransactions,
    getFavoriteLocations,
    addFavoriteLocation,
    updateFavoriteLocation,
    deleteFavoriteLocation,
    getRideHistory,
    rateRide,
    resetRoles,
    debugUser,
} = require("../controllers/userController")
const { protect, authorize } = require("../middleware/auth")

const router = express.Router()

// Debug route (temporary, no auth required)
router.post("/debug-user", debugUser)

// All other routes are protected and for users only
router.use(protect)

// Profile routes
router.get("/profile", getProfile)
router.put("/profile", updateProfile)
router.post("/profile/image", uploadProfileImage)
router.post("/reset-roles", resetRoles) // Testing endpoint

// User-specific routes
router.use(authorize("user"))

// Wallet routes
router.get("/wallet", getWallet)
router.post("/wallet/add-money", addMoney)
router.get("/wallet/transactions", getTransactions)

// Favorite locations
router.get("/favorites", getFavoriteLocations)
router.post("/favorites", addFavoriteLocation)
router.put("/favorites/:id", updateFavoriteLocation)
router.delete("/favorites/:id", deleteFavoriteLocation)

// Ride history
router.get("/rides", getRideHistory)
router.post("/rides/:id/rate", rateRide)

module.exports = router
