// const asyncHandler = require("../utils/asyncHandler");
// const Route = require("../models/Route");

// exports.listRoutes = asyncHandler(async (_req, res) => {
//   const routes = await Route.find().populate("stations").sort({ createdAt: -1 });
//   res.json({ success: true, routes });
// });

// exports.getRouteById = asyncHandler(async (req, res) => {
//   const route = await Route.findById(req.params.id).populate("stations");
//   res.json({ success: true, route });
// });

// exports.addRoute = asyncHandler(async (req, res) => {
//   const route = await Route.create(req.body);
//   res.status(201).json({ success: true, route });
// });

// exports.updateRoute = asyncHandler(async (req, res) => {
//   const route = await Route.findByIdAndUpdate(req.params.id, req.body, { new: true });
//   res.json({ success: true, route });
// });

// exports.deleteRoute = asyncHandler(async (req, res) => {
//   await Route.findByIdAndDelete(req.params.id);
//   res.json({ success: true });
// });




const asyncHandler = require("../utils/asyncHandler");
const Route = require("../models/Route");

exports.listRoutes = asyncHandler(async (_req, res) => {
  const routes = await Route.find()
    .populate("stations.station", "name address location")
    .sort({ createdAt: -1 });
  res.json({ success: true, routes });
});

exports.getRouteById = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id)
    .populate("stations.station", "name address location");
  
  if (!route) {
    return res.status(404).json({ success: false, message: "Route not found" });
  }
  
  res.json({ success: true, route });
});

exports.addRoute = asyncHandler(async (req, res) => {
  console.log("Add Route Body:", req.body);
  
  const { name, description, stations, isActive } = req.body;
  
  // Validate stations have unique orders
  const orders = stations.map(s => s.order);
  const uniqueOrders = new Set(orders);
  if (orders.length !== uniqueOrders.size) {
    return res.status(400).json({ 
      success: false, 
      message: "Station orders must be unique" 
    });
  }

  const route = await Route.create({
    name: name.trim(),
    description: description?.trim() || '',
    stations: stations.sort((a, b) => a.order - b.order),
    isActive: isActive !== undefined ? isActive : true
  });
  
  const populatedRoute = await Route.findById(route._id)
    .populate("stations.station", "name address location");
  
  res.status(201).json({ success: true, route: populatedRoute });
});

exports.updateRoute = asyncHandler(async (req, res) => {
  const { name, description, stations, isActive } = req.body;
  
  const updateData = {};
  if (name) updateData.name = name.trim();
  if (description !== undefined) updateData.description = description?.trim() || '';
  if (stations) {
    // Validate unique orders
    const orders = stations.map(s => s.order);
    const uniqueOrders = new Set(orders);
    if (orders.length !== uniqueOrders.size) {
      return res.status(400).json({ 
        success: false, 
        message: "Station orders must be unique" 
      });
    }
    updateData.stations = stations.sort((a, b) => a.order - b.order);
  }
  if (isActive !== undefined) updateData.isActive = isActive;

  const route = await Route.findByIdAndUpdate(
    req.params.id, 
    updateData, 
    { new: true, runValidators: true }
  ).populate("stations.station", "name address location");
  
  if (!route) {
    return res.status(404).json({ success: false, message: "Route not found" });
  }
  
  res.json({ success: true, route });
});

exports.deleteRoute = asyncHandler(async (req, res) => {
  const route = await Route.findByIdAndDelete(req.params.id);
  
  if (!route) {
    return res.status(404).json({ success: false, message: "Route not found" });
  }
  
  res.json({ success: true, message: "Route deleted successfully" });
});