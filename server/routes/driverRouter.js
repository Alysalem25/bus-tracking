const express = require("express");
const driverController = require("../controllers/driver.controller");
const authMiddleware = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorizeMiddleware");

const router = express.Router();

// Apply authMiddleware to all routes logically belonging to drivers
router.use(authMiddleware);

// Get all drivers
router.get("/", driverController.listDrivers);

// Get specific driver by ID
router.get("/:id", driverController.getDriver);

// Add a driver (Admin only)
router.post("/", authorize("admin"), driverController.addDriver);

// Update a driver (Admin only)
router.put("/:id", authorize("admin"), driverController.updateDriver);

// Delete a driver by ID (Admin only)
router.delete("/:id", authorize("admin"), driverController.deleteDriver);

// Update driver location
router.put("/:id/location", driverController.updateLocation);

module.exports = router;
