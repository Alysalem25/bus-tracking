const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ["admin", "driver", "student"], required: true },
    number: { type: String, trim: true },
    profileImage: { type: String, default: "" },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    
    // Driver-specific fields
    licenseNumber: { 
      type: String, 
      sparse: true, 
      unique: true,
      trim: true
    },
    isAvailable: { 
      type: Boolean, 
      default: true 
    },
    
    // Student-specific fields
    studentCode: { 
      type: String, 
      sparse: true, 
      unique: true
    },
    studentStatus: { 
      type: String, 
      enum: ["enrolled", "joined"], 
      default: "enrolled" 
    }
  },
  { timestamps: true }
);

// 🔐 Hash password
UserSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// 🔑 Compare password
UserSchema.methods.comparePassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", UserSchema);
