const { findUserById } = require("../models/userModel");

const requireTeacher = async (req, res, next) => {
  try {
    const user = await findUserById(req.user.id);
    if (!user || user.role !== "teacher") {
      return res.status(403).json({
        success: false,
        message: "Teacher access only.",
      });
    }
    req.user.role = user.role;
    next();
  } catch (error) {
    console.error("Teacher access error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to check teacher access.",
    });
  }
};

module.exports = { requireTeacher };
