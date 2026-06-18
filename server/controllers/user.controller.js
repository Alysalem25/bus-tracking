const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");

exports.addAdmin = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw new ApiError(400, "Name, email and password are required");
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(400, "Email already in use");
  const user = new User({ name, email, password, role: "admin" });
  await user.save();
  res.json({ success: true, user: { id: user._id, name: user.name, email: user.email } });
});

exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ _id: { $ne: req.user._id } }).select("-password");
  res.json(users);
});

exports.getAdmins = asyncHandler(async (req, res) => {
  const users = await User.find({ _id: { $ne: req.user._id }, role: "admin" }).select("-password");
  res.json(users);
});

exports.getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select("-password");
  if (!user) throw new ApiError(404, "User not found");
  res.json({ user });
});

exports.addUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, number, licenseNumber, studentCode } = req.body;
  if (!name || !email || !password || !role) {
    throw new ApiError(400, "Name, email, password, and role are required");
  }
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(400, "Email already in use");

  const userData = { name, email, password, role, number };
  if (role === "driver" && licenseNumber) {
    const duplicate = await User.findOne({ licenseNumber });
    if (duplicate) throw new ApiError(400, "License number already in use");
    userData.licenseNumber = licenseNumber;
  }
  if (role === "student" && studentCode) {
    const duplicate = await User.findOne({ studentCode });
    if (duplicate) throw new ApiError(400, "Student code already in use");
    userData.studentCode = studentCode;
  }

  const user = new User(userData);
  await user.save();

  const safe = user.toObject();
  delete safe.password;
  res.status(201).json({ success: true, user: safe });
});

exports.adminUpdate = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, "User not found");

  const {
    name,
    email,
    number,
    role,
    status,
    licenseNumber,
    studentCode,
    studentStatus,
    isAvailable,
    password
  } = req.body;

  if (email && email.toLowerCase() !== user.email.toLowerCase()) {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) throw new ApiError(400, "Email already in use");
    user.email = email.toLowerCase();
  }

  if (licenseNumber && licenseNumber !== user.licenseNumber) {
    const duplicate = await User.findOne({ licenseNumber });
    if (duplicate) throw new ApiError(400, "License number already in use");
    user.licenseNumber = licenseNumber;
  }

  if (studentCode && studentCode !== user.studentCode) {
    const duplicate = await User.findOne({ studentCode });
    if (duplicate) throw new ApiError(400, "Student code already in use");
    user.studentCode = studentCode;
  }

  if (name !== undefined) user.name = name;
  if (number !== undefined) user.number = number;
  if (role !== undefined) user.role = role;
  if (status !== undefined) user.status = status;
  if (studentStatus !== undefined) user.studentStatus = studentStatus;
  if (isAvailable !== undefined) user.isAvailable = isAvailable;
  if (password) user.password = password;

  await user.save();

  const safe = user.toObject();
  delete safe.password;
  res.json({ user: safe, message: "User updated successfully" });
});

exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new ApiError(404, "User not found");
  res.json({ success: true });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (String(req.user._id) !== id && req.user.role !== "admin") throw new ApiError(403, "Forbidden");
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, "User not found");

  const { name, email, phone, currentPassword, newPassword } = req.body;
  if (name) user.name = name;
  if (email) user.email = email;
  if (phone !== undefined) user.number = phone;
  if (newPassword) {
    if (!currentPassword) throw new ApiError(400, "Invalid current password");
    const validPassword = await user.comparePassword(currentPassword);
    if (!validPassword) throw new ApiError(400, "Invalid current password");
    user.password = newPassword;
  }
  await user.save();
  const safe = user.toObject();
  delete safe.password;
  res.json({ success: true, user: safe });
});

exports.uploadProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "No file uploaded");
  const userId = req.body.userId || req.user._id;
  if (String(req.user._id) !== String(userId) && req.user.role !== "admin") {
    throw new ApiError(403, "Forbidden");
  }

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");

  const profileImageUrl = `/uploads/${req.file.filename}`;
  user.profileImage = profileImageUrl;
  await user.save();

  res.json({
    success: true,
    data: {
      profileImage: profileImageUrl
    }
  });
});

// change status
exports.changeStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, "User not found");
  user.status = user.status === "active" ? "inactive" : "active";
  await user.save();
  res.json({ success: true, status: user.status });
});
