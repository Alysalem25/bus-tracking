const mongoose = require("mongoose");

const busSchema = new mongoose.Schema(
  {
    plateNumber: { type: String, required: true, unique: true, trim: true },
    capacity: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["active", "maintenance", "inactive"], default: "active" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bus", busSchema);
