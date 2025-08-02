const express = require("express")
const {
    bookRide,
    getRides,
    getRide,
    cancelRide,
    acceptRide,
    startRide,
    completeRide,
    getNearbyRiders,
    updateLocation,
} = require("../controllers/rideController")
const { protect, authorize, requireVerification } = require("../middleware/auth")

const router = express.Router()

// All routes require authentication
router.use(protect)
// router.use(requireVerification) // Temporarily disabled for testing

// User routes
router.post("/book", authorize("user"), bookRide)
router.get("/my-rides", getRides)
router.get("/:id", getRide)
router.put("/:id/cancel", cancelRide)

// Rider routes
router.get("/nearby-riders", authorize("user"), getNearbyRiders)
router.put("/:id/accept", authorize("rider"), acceptRide)
router.put("/:id/start", authorize("rider"), startRide)
router.put("/:id/complete", authorize("rider"), completeRide)
router.put("/location/update", authorize("rider"), updateLocation)

module.exports = router
