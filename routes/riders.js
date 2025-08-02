const express = require("express")
const {
    registerRider,
    getRiderProfile,
    updateRiderProfile,
    getAllRiders,
    updateRiderApproval,
} = require("../controllers/riderController")
const { protect, authorize } = require("../middleware/auth")

const router = express.Router()

// Protected routes (require authentication)
router.post("/register", protect, registerRider)
router.get("/profile", protect, getRiderProfile)
router.put("/profile", protect, updateRiderProfile)

// Admin only routes
router.get("/", protect, authorize("admin"), getAllRiders)
router.put("/:id/approval", protect, authorize("admin"), updateRiderApproval)

module.exports = router
