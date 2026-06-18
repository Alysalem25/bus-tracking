const express = require("express");
const { createServer } = require("http");
const { Server } = require("socket.io");
require("dotenv").config();
const connectDb = require("./config/db");
const corsOptionsDelegate = require("./config/corsOptions");
const cors = require("cors");
const app = express();
const httpServer = createServer(app);


const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRouter");
const driverRoutes = require("./routes/driverRouter");
const busRoutes = require("./routes/bus.routes");


// CORS configuration for Express
app.use(cors(corsOptionsDelegate));

// CORS configuration for Express
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "http://localhost:3000");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
//   res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Access-Control-Allow-Credentials", "true");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/buses", busRoutes);
// Global error handler

// Socket.io configuration with CORS
const io = new Server(httpServer, { 
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true
  }
});

// Socket.io connection handler
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);
  socket.emit("message", "hello from socket");
  
  socket.on("message2", (message2) => {
    console.log("Received message from client:", message2);
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

// Start server and connect to database
const PORT = 5000;
async function startServer() {
  try {
    await connectDb();
    httpServer.listen(PORT, () => {
      console.log(`Server is listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer(); 