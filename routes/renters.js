const express = require("express")
const {
    registerRenter,
    getRenterProfile,
    updateRenterProfile,
    getAllRenters,
    updateRenterVerification,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    getRenterVehicles,
} = require("../controllers/renterController")
const { protect, authorize } = require("../middleware/auth")

const router = express.Router()

// Protected routes (require authentication)
router.post("/register", protect, registerRenter)
router.get("/profile", protect, getRenterProfile)
router.put("/profile", protect, updateRenterProfile)

// Vehicle management routes
router.get("/vehicles", protect, getRenterVehicles)
router.post("/vehicles", protect, addVehicle)
router.put("/vehicles/:vehicleId", protect, updateVehicle)
router.delete("/vehicles/:vehicleId", protect, deleteVehicle)

// Admin only routes
router.get("/", protect, authorize("admin"), getAllRenters)
router.put("/:id/verification", protect, authorize("admin"), updateRenterVerification)

module.exports = router
