const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    studentCode: { type: String, required: true, unique: true },  
    status: { type: String, enum: ["enrolled", "joined"], default: "enrolled" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Student", studentSchema);
