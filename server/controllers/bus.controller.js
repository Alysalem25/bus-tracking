const asyncHandler = require("../utils/asyncHandler");
const Bus = require("../models/Bus");

exports.listBuses = asyncHandler(async (_req, res) => {
  const buses = await Bus.find().sort({ createdAt: -1 });
  res.json(buses);
});

exports.addBus = asyncHandler(async (req, res) => {
  const bus = await Bus.create(req.body);
  res.status(201).json(bus);
});

exports.updateBus = asyncHandler(async (req, res) => {
  const bus = await Bus.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(bus);
});

exports.deleteBus = asyncHandler(async (req, res) => {
  await Bus.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});
