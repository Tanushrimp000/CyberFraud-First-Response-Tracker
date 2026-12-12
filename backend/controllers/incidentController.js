const Incident = require("../models/Incident");
const EvidenceLog = require("../models/EvidenceLog");
const ActionChecklist = require("../models/ActionChecklist");
const {
  calculateRiskProfile,
  generateInitialChecklist,
  ALLOWED_TRANSITIONS,
} = require("../utils/riskEngine");

const buildCaseNumber = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `CF-${year}-${rand}`;
};

// @desc    Create new cyberfraud incident + auto-generate checklist
// @route   POST /api/incidents
const createIncident = async (req, res, next) => {
  try {
    const {
      title,
      fraudType,
      amountLost,
      transactionId,
      bankOrWallet,
      suspectIdentifier,
      incidentOccurredAt,
      description,
      ncrpAckNumber,
    } = req.body;

    if (!title || !fraudType || !amountLost || !transactionId || !bankOrWallet || !incidentOccurredAt || !description) {
      res.status(400);
      throw new Error("All required incident fields must be provided");
    }

    if (Number(amountLost) <= 0) {
      res.status(422);
      throw new Error("Amount lost must be a positive number");
    }

    const { urgencyScore, priorityLevel } = calculateRiskProfile({
      fraudType,
      amountLost: Number(amountLost),
      incidentOccurredAt,
    });

    const incident = await Incident.create({
      caseNumber: buildCaseNumber(),
      user: req.user._id,
      title,
      fraudType,
      amountLost: Number(amountLost),
      transactionId,
      bankOrWallet,
      suspectIdentifier: suspectIdentifier || "Unknown",
      incidentOccurredAt,
      description,
      urgencyScore,
      priorityLevel,
      ncrpAckNumber: ncrpAckNumber || "",
    });

    const templateSteps = generateInitialChecklist(fraudType, bankOrWallet);
    const checklistDocs = await ActionChecklist.insertMany(
      templateSteps.map((step) => ({
        ...step,
        incident: incident._id,
      }))
    );

    res.status(201).json({
      success: true,
      data: {
        incident,
        checklist: checklistDocs,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all incidents (victim sees own, analyst sees all) with filtering
// @route   GET /api/incidents
const getIncidents = async (req, res, next) => {
  try {
    const { status, priority, search } = req.query;
    const query = {};

    if (req.user.role !== "analyst") {
      query.user = req.user._id;
    }

    if (status && status !== "ALL") {
      query.status = status;
    }

    if (priority && priority !== "ALL") {
      query.priorityLevel = priority;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { caseNumber: regex },
        { title: regex },
        { transactionId: regex },
        { bankOrWallet: regex },
      ];
    }

    const incidents = await Incident.find(query)
      .populate("user", "name email phone")
      .sort({ urgencyScore: -1, createdAt: -1 });

    res.json({ success: true, count: incidents.length, data: incidents });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard analytics summary
// @route   GET /api/incidents/stats
const getDashboardStats = async (req, res, next) => {
  try {
    const matchFilter = req.user.role === "analyst" ? {} : { user: req.user._id };
    const incidents = await Incident.find(matchFilter);

    const totalCases = incidents.length;
    const totalAmountAtRisk = incidents.reduce((sum, item) => sum + item.amountLost, 0);
    const frozenOrResolvedAmount = incidents
      .filter((i) => i.status === "Frozen" || i.status === "Resolved")
      .reduce((sum, item) => sum + item.amountLost, 0);

    const criticalCount = incidents.filter((i) => i.priorityLevel === "CRITICAL (Golden Hour)").length;
    const byStatus = {
      Reported: incidents.filter((i) => i.status === "Reported").length,
      Frozen: incidents.filter((i) => i.status === "Frozen").length,
      Escalated: incidents.filter((i) => i.status === "Escalated").length,
      Resolved: incidents.filter((i) => i.status === "Resolved").length,
    };

    res.json({
      success: true,
      data: {
        totalCases,
        totalAmountAtRisk,
        frozenOrResolvedAmount,
        criticalCount,
        byStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single incident + checklist + evidence logs
// @route   GET /api/incidents/:id
const getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id).populate("user", "name email phone");
    if (!incident) {
      res.status(404);
      throw new Error("Incident case not found");
    }

    if (req.user.role !== "analyst" && incident.user._id.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error("Not authorized to view this case");
    }

    const [checklist, evidence] = await Promise.all([
      ActionChecklist.find({ incident: incident._id }).sort({ stepOrder: 1 }),
      EvidenceLog.find({ incident: incident._id })
        .populate("uploadedBy", "name role")
        .sort({ createdAt: -1 }),
    ]);

    res.json({
      success: true,
      data: {
        incident,
        checklist,
        evidence,
        allowedNextStatuses: ALLOWED_TRANSITIONS[incident.status] || [],
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update incident status (enforces state machine) & NCRP / analyst notes
// @route   PATCH /api/incidents/:id/status
const updateIncidentStatus = async (req, res, next) => {
  try {
    const { status, ncrpAckNumber, analystNotes } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      res.status(404);
      throw new Error("Incident case not found");
    }

    if (req.user.role !== "analyst" && incident.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error("Not authorized to update this case");
    }

    if (status && status !== incident.status) {
      const allowed = ALLOWED_TRANSITIONS[incident.status] || [];
      if (!allowed.includes(status)) {
        res.status(400);
        throw new Error(
          `Invalid state transition from '${incident.status}' to '${status}'. Allowed: ${allowed.join(", ")}`
        );
      }
      incident.status = status;
    }

    if (typeof ncrpAckNumber === "string") {
      incident.ncrpAckNumber = ncrpAckNumber.trim();
    }

    if (typeof analystNotes === "string") {
      incident.analystNotes = analystNotes.trim();
    }

    await incident.save();

    res.json({
      success: true,
      data: incident,
      allowedNextStatuses: ALLOWED_TRANSITIONS[incident.status] || [],
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an incident and cascade delete checklist & evidence
// @route   DELETE /api/incidents/:id
const deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      res.status(404);
      throw new Error("Incident case not found");
    }

    if (req.user.role !== "analyst" && incident.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error("Not authorized to delete this case");
    }

    await Promise.all([
      ActionChecklist.deleteMany({ incident: incident._id }),
      EvidenceLog.deleteMany({ incident: incident._id }),
      incident.deleteOne(),
    ]);

    res.json({ success: true, message: "Case and associated records deleted" });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle completion of an emergency checklist item
// @route   PATCH /api/incidents/:id/checklist/:stepId
const toggleChecklistStep = async (req, res, next) => {
  try {
    const step = await ActionChecklist.findOne({
      _id: req.params.stepId,
      incident: req.params.id,
    });

    if (!step) {
      res.status(404);
      throw new Error("Checklist step not found");
    }

    step.isCompleted = !step.isCompleted;
    step.completedAt = step.isCompleted ? new Date() : null;
    await step.save();

    res.json({ success: true, data: step });
  } catch (error) {
    next(error);
  }
};

// @desc    Add evidence record to an incident
// @route   POST /api/incidents/:id/evidence
const addEvidence = async (req, res, next) => {
  try {
    const { evidenceType, label, referenceValue, notes } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      res.status(404);
      throw new Error("Incident case not found");
    }

    if (!evidenceType || !label || !referenceValue) {
      res.status(400);
      throw new Error("Evidence type, label, and reference value are required");
    }

    const evidence = await EvidenceLog.create({
      incident: incident._id,
      uploadedBy: req.user._id,
      evidenceType,
      label,
      referenceValue,
      notes: notes || "",
    });

    const populated = await evidence.populate("uploadedBy", "name role");
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify or delete evidence item
// @route   PATCH /api/incidents/:id/evidence/:evidenceId/verify
const verifyEvidence = async (req, res, next) => {
  try {
    const item = await EvidenceLog.findOne({
      _id: req.params.evidenceId,
      incident: req.params.id,
    });
    if (!item) {
      res.status(404);
      throw new Error("Evidence log not found");
    }
    item.verifiedByAnalyst = !item.verifiedByAnalyst;
    await item.save();
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

const deleteEvidence = async (req, res, next) => {
  try {
    const item = await EvidenceLog.findOne({
      _id: req.params.evidenceId,
      incident: req.params.id,
    });
    if (!item) {
      res.status(404);
      throw new Error("Evidence log not found");
    }
    await item.deleteOne();
    res.json({ success: true, message: "Evidence removed" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
