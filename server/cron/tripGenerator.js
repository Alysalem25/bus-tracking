const cron = require("node-cron");
const Trip = require("../models/Trip");
const { makeTripJoinQr } = require("../utils/qr");
const logger = require("../utils/logger");
const { createLog } = require("../services/log.service");

/**
 * Generates trips automatically for templates configured with repeatWeekly = true
 */
async function generateRepeatedTrips() {
  try {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sunday, 6 = Saturday

    logger.info(`Running cron: generating repeated trips for weekday ${dayOfWeek}`);

    // Query trips marked for weekly repetition that include today's day of week
    const templates = await Trip.find({
      repeatWeekly: true,
      daysOfWeek: dayOfWeek
    });

    logger.info(`Found ${templates.length} repeated trip templates to process`);

    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    let generatedCount = 0;

    for (const template of templates) {
      // Check if a trip for this template already exists today to prevent duplication
      const duplicate = await Trip.findOne({
        route: template.route,
        driver: template.driver,
        bus: template.bus,
        departureTime: template.departureTime,
        tripDate: { $gte: startOfDay, $lte: endOfDay }
      });

      if (duplicate) {
        logger.info(`Trip already generated today for template ${template._id}. Skipping.`);
        continue;
      }

      // Format students to default enrolled state
      const students = template.students.map(s => ({
        student: s.student,
        status: "enrolled"
      }));

      // Create new trip copy
      const newTrip = new Trip({
        bus: template.bus,
        driver: template.driver,
        students,
        route: template.route,
        tripDate: startOfDay, // Scheduled for today
        departureTime: template.departureTime,
        daysOfWeek: template.daysOfWeek,
        repeatWeekly: true,
        status: "scheduled"
      });

      // Save and generate QR code
      await newTrip.save();
      const joinUrl = `/qr-page/${newTrip._id}`;
      newTrip.qrCode = await makeTripJoinQr(joinUrl);
      await newTrip.save();

      generatedCount++;

      // Log action to DB
      await createLog({
        type: "trip",
        action: "CRON_TRIP_GENERATED",
        details: { templateTripId: template._id, newTripId: newTrip._id, date: startOfDay }
      });
    }

    logger.info(`Cron run completed: generated ${generatedCount} trips`);
  } catch (err) {
    logger.error(`Error in generateRepeatedTrips cron job: ${err.message}`, err);
    await createLog({
      type: "error",
      action: "CRON_JOB_ERROR",
      details: { error: err.message }
    });
  }
}

/**
 * Initialize cron schedule
 */
function initCron() {
  // Run daily at midnight: '0 0 * * *'
  cron.schedule("0 0 * * *", () => {
    generateRepeatedTrips();
  });
  logger.info("📅 Weekly repeated trip generator cron job initialized (daily at midnight)");

  // Run a manual trigger helper on startup if in dev/testing mode
  if (process.env.NODE_ENV === "development" || process.env.TRIGGER_CRON_ON_STARTUP === "true") {
    logger.info("Executing startup check for repeated trips...");
    generateRepeatedTrips();
  }
}

module.exports = {
  initCron,
  generateRepeatedTrips
};
