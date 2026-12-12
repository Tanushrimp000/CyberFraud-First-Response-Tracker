const express = require("express");
const router = express.Router();
const {
  createIncident,
  getIncidents,
  getDashboardStats,
  getIncidentById,
  updateIncidentStatus,
  deleteIncident,
  toggleChecklistStep,
  addEvidence,
  verifyEvidence,
  deleteEvidence,
} = require("../controllers/incidentController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/stats", getDashboardStats);
router.route("/").get(getIncidents).post(createIncident);

router.route("/:id").get(getIncidentById).delete(deleteIncident);
router.patch("/:id/status", updateIncidentStatus);
router.patch("/:id/checklist/:stepId", toggleChecklistStep);

router.post("/:id/evidence", addEvidence);
router.patch("/:id/evidence/:evidenceId/verify", authorizeRoles("analyst"), verifyEvidence);
router.delete("/:id/evidence/:evidenceId", deleteEvidence);

module.exports = router;
