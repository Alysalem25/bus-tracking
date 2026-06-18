// const asyncHandler = require("../utils/asyncHandler");
// const ApiError = require("../utils/ApiError");
// const Trip = require("../models/Trip");
// const User = require("../models/User");
// const LocationLog = require("../models/LocationLog");
// const { makeTripJoinQr } = require("../utils/qr");
// const { emitTripLocation } = require("../services/socket.service");

// const tripPopulate = [
//   { path: "bus" },
//   { path: "driver", select: "-password" },
//   { path: "students.student", select: "-password" },
//   { path: "route", populate: { path: "stations" } }
// ];

// exports.listTrips = asyncHandler(async (_req, res) => {
//   const trips = await Trip.find().populate(tripPopulate).sort({ tripDate: 1 });
//   res.json(trips);
// });

// exports.getTripById = asyncHandler(async (req, res) => {
//   const trip = await Trip.findById(req.params.id).populate(tripPopulate);
//   if (!trip) throw new ApiError(404, "Trip not found");
  
//   if (req.user.role === "student") {
//     const allowed = trip.students.some((s) => String(s.student?._id || s.student) === String(req.user._id));
//     if (!allowed) throw new ApiError(403, "Forbidden");
//   }
//   res.json({ success: true, trip });
// });

// exports.addTrip = asyncHandler(async (req, res) => {
//   const trip = await Trip.create({ ...req.body, students: req.body.students || [] });
//   const joinUrl = `/qr-page/${trip._id}`;
//   trip.qrCode = await makeTripJoinQr(joinUrl);
//   await trip.save();
//   const full = await Trip.findById(trip._id).populate(tripPopulate);
//   res.status(201).json({ success: true, trip: full });
// });

// exports.updateTrip = asyncHandler(async (req, res) => {
//   const trip = await Trip.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate(tripPopulate);
//   if (!trip) throw new ApiError(404, "Trip not found");
//   res.json({ success: true, trip });
// });

// exports.deleteTrip = asyncHandler(async (req, res) => {
//   await Trip.findByIdAndDelete(req.params.id);
//   res.json({ success: true });
// });

// exports.startTrip = asyncHandler(async (req, res) => {
//   const trip = await Trip.findById(req.params.id).populate("driver");
//   if (!trip) throw new ApiError(404, "Trip not found");
  
//   if (req.user.role === "driver") {
//     if (String(trip.driver?._id || trip.driver) !== String(req.user._id)) {
//       throw new ApiError(403, "Only assigned driver can start trip");
//     }
//   }
//   trip.status = "ongoing";
//   await trip.save();
//   res.json({ success: true, trip });
// });

// exports.pauseTrip = asyncHandler(async (req, res) => {
//   const trip = await Trip.findByIdAndUpdate(req.params.id, { status: "paused" }, { new: true });
//   if (!trip) throw new ApiError(404, "Trip not found");
//   res.json({ success: true, trip });
// });

// exports.endTrip = asyncHandler(async (req, res) => {
//   const trip = await Trip.findByIdAndUpdate(req.params.id, { status: "completed" }, { new: true });
//   if (!trip) throw new ApiError(404, "Trip not found");
//   res.json({ success: true, trip });
// });

// exports.updateLocation = asyncHandler(async (req, res) => {
//   const tripId = req.body.tripId || req.params.tripId;
//   const { lat, lng } = req.body;
  
//   if (req.user.role === "driver") {
//     const driver = await User.findById(req.user._id);
//     if (!driver || driver.role !== "driver") throw new ApiError(403, "Forbidden");
//   }

//   const trip = await Trip.findByIdAndUpdate(
//     tripId,
//     { driverLocation: { lat, lng, updatedAt: new Date() } },
//     { new: true }
//   );
//   if (!trip) throw new ApiError(404, "Trip not found");
  
//   await LocationLog.create({
//     trip: tripId,
//     driver: req.user._id,
//     location: { lat, lng },
//     timestamp: new Date()
//   });
  
//   emitTripLocation(tripId, { tripId, lat, lng, updatedAt: new Date().toISOString() });
//   res.json({ success: true, trip });
// });

// exports.driverTrips = asyncHandler(async (req, res) => {
//   const trips = await Trip.find({ driver: req.params.driverId }).populate(tripPopulate).sort({ tripDate: 1 });
//   res.json({ success: true, trips });
// });

// exports.activeTrips = asyncHandler(async (_req, res) => {
//   const trips = await Trip.find({ status: { $in: ["scheduled", "ongoing", "paused"] } }).populate(tripPopulate);
//   res.json({ success: true, trips });
// });

// exports.upcomingTrips = asyncHandler(async (_req, res) => {
//   const now = new Date();
//   const in30m = new Date(now.getTime() + 30 * 60 * 1000);
//   const trips = await Trip.find({
//     status: "scheduled",
//     tripDate: { $gte: now, $lte: in30m }
//   }).populate(tripPopulate);
//   res.json({ success: true, trips });
// });

// exports.busTripById = asyncHandler(async (req, res) => {
//   const trip = await Trip.findById(req.params.id).populate(tripPopulate);
//   if (!trip) return res.json({ success: true, trips: [] });
//   const joinUrl = `/qr-page/${trip._id}`;
//   const qrCode = trip.qrCode || (await makeTripJoinQr(joinUrl));
//   res.json({ success: true, trips: [trip], qrCode, joinUrl });
// });

// exports.addStudentByCode = asyncHandler(async (req, res) => {
//   const { id } = req.params;
//   const { studentCode } = req.body;
  
//   const student = await User.findOne({ studentCode, role: "student" });
//   if (!student) throw new ApiError(404, "Student not found");

//   const trip = await Trip.findById(id);
//   if (!trip) throw new ApiError(404, "Trip not found");

//   if (!trip.students.map((s) => String(s.student)).includes(String(student._id))) {
//     trip.students.push({ student: student._id, status: "joined" });
//   }
  
//   await trip.save();
//   await User.findByIdAndUpdate(student._id, { studentStatus: "joined" });
//   const full = await Trip.findById(id).populate(tripPopulate);
//   res.json({ success: true, trip: full });
// });




const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const Trip = require("../models/Trip");
const User = require("../models/User");
const LocationLog = require("../models/LocationLog");
const { makeTripJoinQr } = require("../utils/qr");
const { emitTripLocation } = require("../services/socket.service");
const { getIO } = require("../services/socket.service");
const { createLog } = require("../services/log.service");

const tripPopulate = [
  { path: "bus" },
  { path: "driver", select: "-password" },
  { path: "students.student", select: "-password" },
  { path: "route", populate: { path: "stations.station" } }
];

// Helper: Convert array of student IDs to tripStudentSchema format
const formatStudents = (studentIds) => {
  if (!Array.isArray(studentIds)) return [];
  return studentIds.map(id => ({
    student: id,
    status: "enrolled"
  }));
};

exports.listTrips = asyncHandler(async (_req, res) => {
  const trips = await Trip.find().populate(tripPopulate).sort({ tripDate: 1 });
  res.json({ success: true, trips });
});

exports.getTripById = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id).populate(tripPopulate);
  if (!trip) throw new ApiError(404, "Trip not found");
  
  if (req.user.role === "student") {
    const allowed = trip.students.some((s) => 
      String(s.student?._id || s.student) === String(req.user._id)
    );
    if (!allowed) throw new ApiError(403, "Forbidden");
  }
  res.json({ success: true, trip });
});

exports.addTrip = asyncHandler(async (req, res) => {
  const { bus, driver, students, route, tripDate, departureTime, daysOfWeek, repeatWeekly } = req.body;
  
  const tripData = {
    bus,
    driver,
    students: formatStudents(students),
    route,
    tripDate: new Date(tripDate),
    departureTime,
    daysOfWeek: daysOfWeek || [],
    repeatWeekly: repeatWeekly || false
  };

  const trip = await Trip.create(tripData);
  const joinUrl = `/qr-page/${trip._id}`;
  trip.qrCode = await makeTripJoinQr(joinUrl);
  await trip.save();
  
  const full = await Trip.findById(trip._id).populate(tripPopulate);
  res.status(201).json({ success: true, trip: full });
});

exports.updateTrip = asyncHandler(async (req, res) => {
  const updateData = { ...req.body };
  
  // Convert student IDs to proper format if provided
  if (updateData.students) {
    updateData.students = formatStudents(updateData.students);
  }
  
  if (updateData.tripDate) {
    updateData.tripDate = new Date(updateData.tripDate);
  }

  const trip = await Trip.findByIdAndUpdate(
    req.params.id, 
    updateData, 
    { new: true, runValidators: true }
  ).populate(tripPopulate);
  
  if (!trip) throw new ApiError(404, "Trip not found");
  res.json({ success: true, trip });
});

exports.deleteTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findByIdAndDelete(req.params.id);
  if (!trip) throw new ApiError(404, "Trip not found");
  res.json({ success: true, message: "Trip deleted successfully" });
});

// ... rest of your controller remains the same
exports.startTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id).populate("driver");
  if (!trip) throw new ApiError(404, "Trip not found");
  
  if (req.user.role === "driver") {
    if (String(trip.driver?._id || trip.driver) !== String(req.user._id)) {
      throw new ApiError(403, "Only assigned driver can start trip");
    }
  }
  trip.status = "ongoing";
  await trip.save();
  res.json({ success: true, trip });
});

exports.pauseTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findByIdAndUpdate(req.params.id, { status: "paused" }, { new: true });
  if (!trip) throw new ApiError(404, "Trip not found");
  res.json({ success: true, trip });
});

exports.endTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findByIdAndUpdate(req.params.id, { status: "completed" }, { new: true });
  if (!trip) throw new ApiError(404, "Trip not found");
  res.json({ success: true, trip });
});

// exports.updateLocation = asyncHandler(async (req, res) => {
//   const tripId = req.params.id || req.body.tripId;
//     console.log(tripId)
//   const { lat, lng } = req.body;
  
//   if (req.user.role === "driver") {
//     const driver = await User.findById(req.user._id);
//     if (!driver || driver.role !== "driver") throw new ApiError(403, "Forbidden");
//   }

//   const trip = await Trip.findByIdAndUpdate(
//     tripId,
//     { driverLocation: { lat, lng, updatedAt: new Date() } },
//     { new: true }
//   );
//   if (!trip) throw new ApiError(404, "Trip not found");
  
//   await LocationLog.create({
//     trip: tripId,
//     driver: req.user._id,
//     location: { lat, lng },
//     timestamp: new Date()
//   });
  
//   emitTripLocation(tripId, { tripId, lat, lng, updatedAt: new Date().toISOString() });
//   res.json({ success: true, trip });
// });
exports.updateLocation = asyncHandler(async (req, res) => {
  const tripId = req.body.tripId || req.params.tripId || req.params.id;
  const { lat, lng } = req.body;
  
  if (!lat || !lng) {
    throw new ApiError(400, "Latitude and longitude are required");
  }

  if (req.user.role === "driver") {
    const trip = await Trip.findById(tripId);
    if (!trip) throw new ApiError(404, "Trip not found");
    
    const driverId = String(trip.driver?._id || trip.driver);
    if (driverId !== String(req.user._id)) {
      throw new ApiError(403, "Only assigned driver can update location");
    }
  }

  const trip = await Trip.findByIdAndUpdate(
    tripId,
    { 
      driverLocation: { 
        lat: parseFloat(lat), 
        lng: parseFloat(lng), 
        updatedAt: new Date() 
      } 
    },
    { new: true }
  );

  if (!trip) throw new ApiError(404, "Trip not found");

  // Emit via WebSocket to all clients watching this trip
  const io = getIO();
  io.to(`trip:${tripId}`).emit("bus:location-update", {
    tripId,
    lat: parseFloat(lat),
    lng: parseFloat(lng),
    updatedAt: new Date().toISOString(),
  });

  res.json({ success: true, trip });
});




exports.driverTrips = asyncHandler(async (req, res) => {
  const trips = await Trip.find({ driver: req.params.driverId }).populate(tripPopulate).sort({ tripDate: 1 });
  res.json({ success: true, trips });
});

exports.activeTrips = asyncHandler(async (_req, res) => {
  const trips = await Trip.find({ status: { $in: ["scheduled", "ongoing", "paused"] } }).populate(tripPopulate);
  res.json({ success: true, trips });
});

exports.upcomingTrips = asyncHandler(async (_req, res) => {
  const now = new Date();
  const in30m = new Date(now.getTime() + 30 * 60 * 1000);
  const trips = await Trip.find({
    status: "scheduled",
    tripDate: { $gte: now, $lte: in30m }
  }).populate(tripPopulate);
  res.json({ success: true, trips });
});

exports.busTripById = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id).populate(tripPopulate);
  if (!trip) return res.json({ success: true, trips: [] });
  const joinUrl = `/qr-page/${trip._id}`;
  const qrCode = trip.qrCode || (await makeTripJoinQr(joinUrl));
  res.json({ success: true, trips: [trip], qrCode, joinUrl });
});

exports.addStudentByCode = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { studentCode } = req.body;
  
  const student = await User.findOne({ studentCode, role: "student" });
  if (!student) throw new ApiError(404, "Student not found");

  const trip = await Trip.findById(id);
  if (!trip) throw new ApiError(404, "Trip not found");

  const studentIdStr = String(student._id);
  
  // Find student in trip's assigned student list
  const studentIndex = trip.students.findIndex((s) => 
    String(s.student?._id || s.student) === studentIdStr
  );

  if (studentIndex === -1) {
    throw new ApiError(403, "Student is not assigned to this trip");
  }

  if (trip.students[studentIndex].status === "joined") {
    throw new ApiError(400, "Student has already joined this trip");
  }

  // Update status to joined
  trip.students[studentIndex].status = "joined";
  await trip.save();
  
  // Also update user's studentStatus
  await User.findByIdAndUpdate(student._id, { studentStatus: "joined" });
  
  const full = await Trip.findById(id).populate(tripPopulate);

  // Broadcast real-time student join event via Socket.IO
  try {
    const io = getIO();
    io.to(`trip:${id}`).emit("student:joined", {
      studentId: student._id,
      name: student.name,
      studentCode: student.studentCode,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    logger.warn(`Failed to broadcast student join via socket: ${err.message}`);
  }

  // Log to database audit log
  await createLog({
    user: student._id,
    type: "student",
    action: "STUDENT_JOINED_TRIP_QR",
    details: { tripId: id, studentCode },
    req
  });

  res.json({ success: true, trip: full });
});