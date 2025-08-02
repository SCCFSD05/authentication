const express = require("express")
const mongoose = require("mongoose")
const cors = require("cors")
const dotenv = require("dotenv")
const rateLimit = require("express-rate-limit")
const helmet = require("helmet")
const morgan = require("morgan")

// Import routes
const authRoutes = require("./routes/auth")
const userRoutes = require("./routes/user")
const riderRoutes = require("./routes/riders")
const renterRoutes = require("./routes/renters")
// const adminRoutes = require("./routes/admin")
const rideRoutes = require("./routes/ride")
// const vehicleRoutes = require("./routes/vehicle")

// Load environment variables
dotenv.config()

const app = express()

// Security middleware
app.use(helmet())
app.use(
    cors({
        origin: true, // Allow all origins in development
        credentials: true,
    }),
)

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: "Too many requests from this IP, please try again later.",
})
app.use(limiter)

// Stricter rate limiting for auth routes
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'development' ? 50 : 10, // More requests in development
    message: "Too many authentication attempts, please try again later.",
})

// Body parsing middleware
app.use(express.json({ limit: "10mb" }))
app.use(express.urlencoded({ extended: true, limit: "10mb" }))

// Logging middleware
app.use(morgan("combined"))

// Connect to MongoDB Atlas
mongoose
    .connect(process.env.MONGODB_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
    })
    .then(() => {
        console.log("Connected to MongoDB Atlas")
    })
    .catch((error) => {
        console.error("MongoDB connection error:", error)
        process.exit(1)
    })

// Routes
app.use("/api/auth", authLimiter, authRoutes)
app.use("/api/user", userRoutes)
app.use("/api/riders", riderRoutes)
app.use("/api/renters", renterRoutes)
// app.use("/api/admin", adminRoutes)
app.use("/api/rides", rideRoutes)
// app.use("/api/vehicles", vehicleRoutes)

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "EcoRide API is running",
        timestamp: new Date().toISOString(),
    })
})

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack)

    if (err.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Validation Error",
            errors: Object.values(err.errors).map((e) => e.message),
        })
    }

    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: "Invalid ID format",
        })
    }

    if (err.code === 11000) {
        return res.status(400).json({
            success: false,
            message: "Duplicate field value entered",
        })
    }

    res.status(500).json({
        success: false,
        message: "Internal Server Error",
    })
})

// 404 handler
app.use("*", (req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    })
})

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
})

module.exports = app
