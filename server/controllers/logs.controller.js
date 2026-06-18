const asyncHandler = require("../utils/asyncHandler");
const Log = require("../models/Log");

exports.listLogs = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.type) {
    filter.type = req.query.type;
  }
  if (req.query.action) {
    filter.action = req.query.action;
  }
  if (req.query.userId) {
    filter.user = req.query.userId;
  }

  const logs = await Log.find(filter)
    .populate("user", "name email role")
    .sort({ timestamp: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Log.countDocuments(filter);

  res.json({
    success: true,
    data: {
      logs,
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});
