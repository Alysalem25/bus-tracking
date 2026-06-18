// const asyncHandler = require("../utils/asyncHandler");
// const Station = require("../models/Station");

// exports.listStations = asyncHandler(async (_req, res) => {
//   const stations = await Station.find().sort({ createdAt: -1 });
//   res.json({ success: true, stations });
// });

// exports.addStation = asyncHandler(async (req, res) => {
//   console.log(req.body);
//   const station = await Station.create(req.body);
//   res.status(201).json({ success: true, station });
// });

// exports.updateStation = asyncHandler(async (req, res) => {
//   const station = await Station.findByIdAndUpdate(req.params.id, req.body, { new: true });
//   res.json({ success: true, station });
// });

// exports.deleteStation = asyncHandler(async (req, res) => {
//   await Station.findByIdAndDelete(req.params.id);
//   res.json({ success: true });
// });


const asyncHandler = require("../utils/asyncHandler");
const Station = require("../models/Station");

exports.listStations = asyncHandler(async (_req, res) => {
  const stations = await Station.find().sort({ createdAt: -1 });
  res.json({ success: true, stations });
});

exports.addStation = asyncHandler(async (req, res) => {
  console.log("Add Station Body:", req.body);
  
  const { name, address, location, lat, lng } = req.body;
  
  // Build GeoJSON location from either format
  let geoLocation = null;
  
  if (location && location.coordinates) {
    // GeoJSON format from frontend
    geoLocation = {
      type: "Point",
      coordinates: location.coordinates // [lng, lat]
    };
  } else if (lat !== undefined && lng !== undefined) {
    // Flat format
    geoLocation = {
      type: "Point",
      coordinates: [parseFloat(lng), parseFloat(lat)]
    };
  }

  const stationData = {
    name: name.trim(),
    address: address?.trim(),
    ...(geoLocation && { location: geoLocation })
  };

  const station = await Station.create(stationData);
  res.status(201).json({ success: true, station });
});

exports.updateStation = asyncHandler(async (req, res) => {
  const { name, address, location, lat, lng } = req.body;
  
  let geoLocation = null;
  
  if (location && location.coordinates) {
    geoLocation = {
      type: "Point",
      coordinates: location.coordinates
    };
  } else if (lat !== undefined && lng !== undefined) {
    geoLocation = {
      type: "Point",
      coordinates: [parseFloat(lng), parseFloat(lat)]
    };
  }

  const updateData = {
    ...(name && { name: name.trim() }),
    ...(address !== undefined && { address: address?.trim() }),
    ...(geoLocation && { location: geoLocation })
  };

  const station = await Station.findByIdAndUpdate(
    req.params.id, 
    updateData, 
    { new: true, runValidators: true }
  );
  
  if (!station) {
    return res.status(404).json({ success: false, message: "Station not found" });
  }
  
  res.json({ success: true, station });
});

exports.deleteStation = asyncHandler(async (req, res) => {
  const station = await Station.findByIdAndDelete(req.params.id);
  
  if (!station) {
    return res.status(404).json({ success: false, message: "Station not found" });
  }
  
  res.json({ success: true, message: "Station deleted successfully" });
});