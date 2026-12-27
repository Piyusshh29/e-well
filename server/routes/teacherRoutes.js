const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { requireTeacher } = require("../middleware/roleMiddleware");
const { getCampusStress, getTeacherAdvice } = require("../controllers/teacherController");
const { aiLimiter } = require("../middleware/rateLimit");

router.get("/stress", authMiddleware, requireTeacher, getCampusStress);
router.get("/advice", authMiddleware, requireTeacher, aiLimiter, getTeacherAdvice);

module.exports = router;
