const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { requireTeacher } = require("../middleware/roleMiddleware");
const { getCampusStress } = require("../controllers/teacherController");

router.get("/stress", authMiddleware, requireTeacher, getCampusStress);

module.exports = router;
