const mongoose = require("mongoose");
// const logger = require("../utils/logger");

async function connectDb() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/bus_tracking2");
    // logger.info("MongoDB connected");
  } catch (error) {
    // logger.error("MongoDB connection failed:", error.message || error);
    process.exit(1);
  }
}

module.exports = connectDb;
   