const express = require("express");
const multer = require("multer");
const os = require("os");
const authMiddleware = require("../middleware/authMiddleware");
const controller = require("../controllers/futureverseController");

const router = express.Router();
const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(pdf|ics|csv|txt)$/i.test(file.originalname || "");
    cb(allowed ? null : new Error("Use a PDF, ICS, CSV, or TXT calendar."), allowed);
  },
});

router.use(authMiddleware);
router.post("/calendar", (req, res, next) => {
  upload.single("calendar")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "That file could not be uploaded.",
      });
    }
    return next();
  });
}, controller.uploadCalendar);
router.get("/context", controller.getContext);
router.post("/simulate", controller.simulate);
router.get("/simulations", controller.listSimulations);
router.post("/simulations", controller.saveSimulation);
router.get("/simulations/:id", controller.getSavedSimulation);
router.post("/academics", controller.createAcademic);
router.delete("/academics/:id", controller.deleteAcademic);

module.exports = router;
