const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require("../utils/jwt");
const { createLog } = require("../services/log.service");

function safeUser(user) {
  const u = user.toObject ? user.toObject() : user;
  delete u.password;
  return u;
}

function getCookieOptions(req) {
  const isSecure = req.secure || req.headers["x-forwarded-proto"] === "https";
  const isDev = process.env.NODE_ENV !== "production";
  const isLocalhost = req.hostname === "localhost" || req.hostname === "127.0.0.1";
  
  let sameSite = "lax";
  let secure = isSecure;
  
  if (isDev && isLocalhost) {
    // Local development uses a cross-port frontend/backend setup,
    // so we need SameSite=None to allow the refresh token cookie.
    sameSite = "none";
    secure = false;
  } else if (isSecure) {
    sameSite = "none";
    secure = true;
  }
  
  return {
    httpOnly: true,
    secure: secure,
    sameSite: sameSite,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
}

exports.login = asyncHandler(
   async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 🔹 Check for brute force attempts
    // const suspiciousCheck = await checkSuspiciousActivity(
    //   getIPAddress(req),
    //   "LOGIN_FAILED",
    //   5,
    //   15
    // );
    // if (suspiciousCheck.isSuspicious) {
    //   await logError(null, "LOGIN_FAILED", "User", req, "Too many failed attempts", { email, attempt: suspiciousCheck.failedAttempts });
    //   return res.status(429).json({ error: "Too many failed login attempts. Try again later." });
    // }

    // console.log("Login attempt for email:", email);

    // Find user and explicitly select password field (normally excluded)
    const user = await User.findOne({ email }).select("+password");

    // console.log("User found:", !!user);/

    // Validate email exists
    if (!user) {
      await createLog({ 
        type: "auth", 
        action: "LOGIN_FAILED", 
        details: { email, reason: "User not found" }, 
        req 
      });
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }


    // Check if password field exists
    if (!user.password) {
      console.error("User password field is missing");
      return res.status(500).json({ success: false, message: "Account configuration error" });
    }



    // console.log("Comparing passwords");

    // Compare passwords using bcrypt
    const isPasswordValid = await user.comparePassword(password);

    // console.log("Password valid:", isPasswordValid);

    if (!isPasswordValid) {
      await createLog({ 
        type: "auth", 
        action: "LOGIN_FAILED", 
        details: { email, reason: "Incorrect password" }, 
        req 
      });
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }


    const accessToken = signAccessToken({ userId: user._id, role: user.role });
    const refreshToken = signRefreshToken({ userId: user._id });
    res.cookie("refreshToken", refreshToken, getCookieOptions(req));

    await createLog({ 
      user: user._id, 
      type: "auth", 
      action: "LOGIN_SUCCESS", 
      details: { email, role: user.role }, 
      req 
    });

    return res.json({
      success: true,
      data: {
        user: safeUser(user),
        accessToken
      }
    });
  } catch (err) {
    // 🔹 Log server error
    // await logError(null, "LOGIN_FAILED", "User", req, `Server error: ${err.message}`);
    console.error("Login error:", err);
    next(err);
  }
});

exports.register = asyncHandler(async (req, res, next) => {
  try {
    const { name, email, password, number, role = "student" } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const user = new User({ name, email, password, number, role });
    await user.save();

    const accessToken = signAccessToken({ userId: user._id, role: user.role });
    const refreshToken = signRefreshToken({ userId: user._id });
    res.cookie("refreshToken", refreshToken, getCookieOptions(req));

    await createLog({ 
      user: user._id, 
      type: "auth", 
      action: "USER_REGISTERED", 
      details: { email, role: user.role }, 
      req 
    });

    return res.status(201).json({
      success: true,
      data: {
        user: safeUser(user),
        accessToken
      }
    });
  } catch (err) {
    console.error("Register error:", err);
    next(err);
  }
});

exports.refresh = asyncHandler(async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, message: "Missing refresh token" });
    }
    
    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch (err) {
      return res.status(401).json({ success: false, message: "Invalid refresh token" });
    }
    
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }
    
    const accessToken = signAccessToken({ userId: user._id, role: user.role });
    const newRefreshToken = signRefreshToken({ userId: user._id });
    res.cookie("refreshToken", newRefreshToken, getCookieOptions(req));
    
    res.json({ success: true, data: { accessToken } });
  } catch (err) {
    console.error("Refresh error:", err);
    res.status(401).json({ success: false, message: "Token refresh failed" });
  }
});

exports.logout = asyncHandler(async (req, res) => {
  const options = getCookieOptions(req);
  res.clearCookie("refreshToken", { path: options.path, secure: options.secure, sameSite: options.sameSite, httpOnly: true });
  res.json({ success: true, message: "Logged out successfully" });
});

exports.me = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "User not authenticated" });
  }
  res.json({ success: true, data: { user: safeUser(req.user) } });
});

// ========== ROLE-BASED ENDPOINTS ==========

exports.getUsers = asyncHandler(async (req, res) => {
  const { role } = req.query;
  const filter = role ? { role } : {};
  const users = await User.find(filter).select("-password");
  res.json({ success: true, data: { users } });
});

exports.createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, number, licenseNumber, studentCode } = req.body;
  
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ success: false, message: "Email already registered" });
  }

  const userData = { name, email, password, role, number };
  
  // Add role-specific fields
  if (role === "driver" && licenseNumber) {
    userData.licenseNumber = licenseNumber;
  }
  if (role === "student" && studentCode) {
    userData.studentCode = studentCode;
  }

  const user = new User(userData);
  await user.save();

  res.status(201).json({
    success: true,
    data: { user: safeUser(user) },
    message: `${role} user created successfully`
  });
});

exports.getDriverProfile = asyncHandler(async (req, res) => {
  const driver = await User.findById(req.user._id).select("-password");
  if (!driver || driver.role !== "driver") {
    return res.status(404).json({ success: false, message: "Driver profile not found" });
  }
  res.json({ success: true, data: { user: safeUser(driver) } });
});

exports.getStudentProfile = asyncHandler(async (req, res) => {
  const student = await User.findById(req.user._id).select("-password");
  if (!student || student.role !== "student") {
    return res.status(404).json({ success: false, message: "Student profile not found" });
  }
  res.json({ success: true, data: { user: safeUser(student) } });
});

exports.signup = exports.register;
