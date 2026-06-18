const express = require("express");
const auth = require("../middlewares/auth");
const c = require("../controllers/station.controller");
const validate = require("../middlewares/validate");
const schemas = require("../validators/schemas");
const authMiddleware = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/authorizeMiddleware");

const router = express.Router();

// Apply authMiddleware to all routes logically belonging to users
router.use(authMiddleware);

router.get("/stations",  c.listStations);
router.post("/stations",  authorize("admin"), validate(schemas.stationCreate), c.addStation);
router.put("/update-station/:id",  authorize("admin"), c.updateStation);
router.delete("/delete-station/:id",  authorize("admin"), c.deleteStation);

module.exports = router;
