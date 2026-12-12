const mongoose = require("mongoose");

const incidentSchema = new mongoose.Schema(
  {
    caseNumber: {
      type: String,
      unique: true,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Incident title is required"],
      trim: true,
    },
    fraudType: {
      type: String,
      enum: [
        "UPI / QR Phishing",
        "Card Skimming / Unauthorized Debit",
        "Fake Customer Care / Remote Access",
        "Investment / Task Scam",
        "OTP / SIM Swap Fraud",
        "Other Digital Fraud",
      ],
      required: true,
    },
    amountLost: {
      type: Number,
      required: [true, "Amount lost is required"],
      min: [1, "Amount must be greater than 0"],
    },
    currency: {
      type: String,
      default: "INR",
    },
    transactionId: {
      type: String,
      required: [true, "UTR / Transaction Reference ID is required"],
      trim: true,
    },
    bankOrWallet: {
      type: String,
      required: [true, "Bank or payment app name is required"],
      trim: true,
    },
    suspectIdentifier: {
      type: String,
      trim: true,
      default: "Unknown",
    },
    incidentOccurredAt: {
      type: Date,
      required: [true, "Incident timestamp is required"],
    },
    description: {
      type: String,
      required: [true, "Incident summary is required"],
      minlength: 10,
    },
    urgencyScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    priorityLevel: {
      type: String,
      enum: ["CRITICAL (Golden Hour)", "HIGH", "MODERATE"],
      required: true,
    },
    status: {
      type: String,
      enum: ["Reported", "Frozen", "Escalated", "Resolved"],
      default: "Reported",
    },
    ncrpAckNumber: {
      type: String,
      trim: true,
      default: "",
    },
    analystNotes: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Incident", incidentSchema);
