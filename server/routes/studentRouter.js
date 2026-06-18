const express = require("express");
const studentController = require("../controllers/student.controller");
const authMiddleware = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorizeMiddleware");

const router = express.Router();

// Apply authMiddleware to all routes logically belonging to students
router.use(authMiddleware);

// Get all students
router.get("/", studentController.listStudents);

// Get specific student by ID
router.get("/:id", studentController.getStudent);

// Add a student (Admin only)
router.post("/", authorize("admin"), studentController.addStudent);

// Update a student (Admin only)
router.put("/:id", authorize("admin"), studentController.updateStudent);

// Delete a student by ID (Admin only)
router.delete("/:id", authorize("admin"), studentController.deleteStudent);

module.exports = router;
