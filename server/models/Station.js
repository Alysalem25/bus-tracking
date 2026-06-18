const mongoose = require("mongoose");

const stationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, trim: true },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point"
      },
      coordinates: {
        type: [Number],
        validate: {
          validator: (v) => !v || v.length === 2,
          message: "Coordinates must be [lng, lat]"
        }
      }
    }
  },
  { timestamps: true }
);

stationSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Station", stationSchema);
