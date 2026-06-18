const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");

exports.listStudents = asyncHandler(async (_req, res) => {
  const students = await User.find({ role: "student" })
    .select("-password")
    .sort({ createdAt: -1 });
  res.json({ success: true, students });
});

exports.getStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const student = await User.findOne({ _id: id, role: "student" }).select("-password");
  if (!student) throw new ApiError(404, "Student not found");
  res.json({ success: true, student });
});

exports.addStudent = asyncHandler(async (req, res) => {
  const { name, email, password, number, studentCode } = req.body;
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, "Email already in use");
  
  if (studentCode) {
    const duplicateCode = await User.findOne({ studentCode });
    if (duplicateCode) throw new ApiError(409, "Student code already in use");
  }

  const user = await User.create({ 
    name, 
    email, 
    password, 
    number, 
    role: "student",
    studentCode, 
    studentStatus: "enrolled" 
  });
  
  const safe = user.toObject();
  delete safe.password;
  res.status(201).json({ success: true, student: safe });
});

exports.updateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, number, studentCode, studentStatus, password } = req.body;
  
  const student = await User.findOne({ _id: id, role: "student" });
  if (!student) throw new ApiError(404, "Student not found");
  
  if (email && email !== student.email) {
    const existing = await User.findOne({ email });
    if (existing) throw new ApiError(409, "Email already in use");
    student.email = email;
  }
  
  if (studentCode && studentCode !== student.studentCode) {
    const duplicateCode = await User.findOne({ studentCode });
    if (duplicateCode) throw new ApiError(409, "Student code already in use");
    student.studentCode = studentCode;
  }
  
  if (name) student.name = name;
  if (number !== undefined) student.number = number;
  if (studentStatus) student.studentStatus = studentStatus;
  if (password) student.password = password; // pre-save hook will hash it
  
  await student.save();
  
  const safe = student.toObject();
  delete safe.password;
  res.json({ success: true, student: safe });
});

exports.deleteStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);
  if (!user || user.role !== "student") {
    throw new ApiError(404, "Student not found");
  }
  await User.findByIdAndDelete(id);
  res.json({ success: true });
});
