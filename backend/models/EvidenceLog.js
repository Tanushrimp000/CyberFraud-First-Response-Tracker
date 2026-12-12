const mongoose = require("mongoose");

const evidenceLogSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Incident",
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    evidenceType: {
      type: String,
      enum: [
        "Bank Statement / SMS Alert",
        "UPI Transaction Screenshot",
        "Phishing Link / URL",
        "Suspect Phone / VPA Handle",
        "Call Recording / Chat Log",
        "NCRP / Bank Ticket Receipt",
      ],
      required: true,
    },
    label: {
      type: String,
      required: [true, "Evidence label is required"],
      trim: true,
    },
    referenceValue: {
      type: String,
      required: [true, "Reference URL, hash, or identifier is required"],
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    verifiedByAnalyst: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EvidenceLog", evidenceLogSchema);
