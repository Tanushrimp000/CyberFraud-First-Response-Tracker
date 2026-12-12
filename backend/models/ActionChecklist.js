const mongoose = require("mongoose");

const actionChecklistSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Incident",
      required: true,
    },
    stepOrder: {
      type: Number,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    instruction: {
      type: String,
      required: true,
    },
    windowLabel: {
      type: String,
      default: "Immediate",
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ActionChecklist", actionChecklistSchema);
