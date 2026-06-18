const express = require("express");
const userController = require("../controllers/user.controller");
const authMiddleware = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorizeMiddleware");

const router = express.Router();

// Apply authMiddleware to all routes logically belonging to users
router.use(authMiddleware);

// GET /users - Get all users
router.get("/", userController.getUsers);

// GET /users/admins - Get all admins
router.get("/admins", userController.getAdmins);

// GET /users/:id - Get specific user
router.get("/:id", userController.getUser);

// POST /users - Create new user (Admin only)
router.post("/", authorize("admin"), userController.addUser);

// PUT /users/:id/admin - Admin full update
router.put("/:id/admin", authorize("admin"), userController.adminUpdate);

// PUT /users/:id - Update profile
router.put("/:id", userController.updateProfile);

// DELETE /users/:id - Delete user
router.delete("/:id", authorize("admin"), userController.deleteUser);

//change status PUT /users/:id/status - Change user status
router.put("/:id/status", authorize("admin"), userController.changeStatus);

module.exports = router;
