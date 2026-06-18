const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");

exports.listDrivers = asyncHandler(async (_req, res) => {
  const drivers = await User.find({ role: "driver" })
    .select("-password")
    .sort({ createdAt: -1 });
  res.json({ success: true, drivers });
});

exports.getDriver = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const driver = await User.findOne({ _id: id, role: "driver" }).select("-password");
  if (!driver) throw new ApiError(404, "Driver not found");
  res.json({ success: true, driver });
});

exports.addDriver = asyncHandler(async (req, res) => {
  const { name, email, password, number, licenseNumber } = req.body;
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, "Email already in use");
  
  if (licenseNumber) {
    const duplicateLicense = await User.findOne({ licenseNumber });
    if (duplicateLicense) throw new ApiError(409, "License number already in use");
  }
  
  const user = await User.create({ 
    name, 
    email, 
    password, 
    number, 
    role: "driver",
    licenseNumber,
    isAvailable: true
  });
  
  const safe = user.toObject();
  delete safe.password;
  res.status(201).json({ success: true, driver: safe });
});

exports.updateDriver = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, number, licenseNumber, isAvailable, password } = req.body;
  
  const driver = await User.findOne({ _id: id, role: "driver" });
  if (!driver) throw new ApiError(404, "Driver not found");
  
  if (email && email !== driver.email) {
    const existing = await User.findOne({ email });
    if (existing) throw new ApiError(409, "Email already in use");
    driver.email = email;
  }
  
  if (licenseNumber && licenseNumber !== driver.licenseNumber) {
    const duplicateLicense = await User.findOne({ licenseNumber });
    if (duplicateLicense) throw new ApiError(409, "License number already in use");
    driver.licenseNumber = licenseNumber;
  }
  
  if (name) driver.name = name;
  if (number !== undefined) driver.number = number;
  if (isAvailable !== undefined) driver.isAvailable = isAvailable;
  if (password) driver.password = password; // pre-save hook will hash it
  
  await driver.save();
  
  const safe = driver.toObject();
  delete safe.password;
  res.json({ success: true, driver: safe });
});

exports.deleteDriver = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);
  if (!user || user.role !== "driver") {
    throw new ApiError(404, "Driver not found");
  }
  await User.findByIdAndDelete(id);
  res.json({ success: true });
});

exports.updateLocation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { latitude, longitude } = req.body;
  const user = await User.findById(id);
  if (!user || user.role !== "driver") {
    throw new ApiError(404, "Driver not found");
  }
  user.location = { latitude, longitude };
  await user.save();
  res.json({ success: true });
});
