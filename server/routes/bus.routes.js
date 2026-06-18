const express = require("express");
const c = require("../controllers/bus.controller");
const authMiddleware = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorizeMiddleware");


const router = express.Router();
router.use(authMiddleware);

// All routes protected + admin-only except list (optional: add auth to GET too)
router.get("/",  c.listBuses);
// http://localhost:5000/api/buses
router.post("/", authorize("admin"), c.addBus);
router.put("/:id", authorize("admin"), c.updateBus);
router.delete("/:id", authorize("admin"), c.deleteBus);

module.exports = router;