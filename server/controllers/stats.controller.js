const asyncHandler = require("../utils/asyncHandler");
const Trip = require("../models/Trip");
const Bus = require("../models/Bus");
const User = require("../models/User");

exports.getStats = asyncHandler(async (_req, res) => {
  const [totalTrips, activeTrips, scheduledTrips, completedTrips, totalBuses, activeBuses, totalStudents, totalDrivers] =
    await Promise.all([
      Trip.countDocuments(),
      Trip.countDocuments({ status: "ongoing" }),
      Trip.countDocuments({ status: "scheduled" }),
      Trip.countDocuments({ status: "completed" }),
      Bus.countDocuments(),
      Bus.countDocuments({ status: "active" }),
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "driver" })
    ]);

  res.json({
    success: true,
    stats: { activeTrips, activeBuses, totalStudents, totalDrivers, scheduledTrips, completedTrips, totalTrips, totalBuses }
  });
});
