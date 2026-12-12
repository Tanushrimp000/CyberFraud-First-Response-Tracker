/**
 * Golden-Hour Fraud Risk & Triage Engine
 * Calculates urgency score (0-100), priority classification, and generates
 * tailored emergency action steps based on fraud vector & elapsed time.
 */

const calculateRiskProfile = ({ fraudType, amountLost, incidentOccurredAt }) => {
  const now = new Date();
  const occurred = new Date(incidentOccurredAt);
  const hoursElapsed = Math.max(0, (now - occurred) / (1000 * 60 * 60));

  let score = 35;

  // 1. Golden Hour proximity (faster reporting = higher recovery window)
  if (hoursElapsed <= 2) {
    score += 35;
  } else if (hoursElapsed <= 12) {
    score += 25;
  } else if (hoursElapsed <= 24) {
    score += 15;
  } else {
    score += 5;
  }

  // 2. Financial severity weight
  if (amountLost >= 100000) {
    score += 20;
  } else if (amountLost >= 25000) {
    score += 14;
  } else if (amountLost >= 5000) {
    score += 8;
  } else {
    score += 4;
  }

  // 3. Vector volatility weight
  const highVelocityVectors = [
    "UPI / QR Phishing",
    "OTP / SIM Swap Fraud",
    "Fake Customer Care / Remote Access",
  ];
  if (highVelocityVectors.includes(fraudType)) {
    score += 10;
  }

  const urgencyScore = Math.min(100, Math.round(score));

  let priorityLevel = "MODERATE";
  if (urgencyScore >= 75) {
    priorityLevel = "CRITICAL (Golden Hour)";
  } else if (urgencyScore >= 50) {
    priorityLevel = "HIGH";
  }

  return {
    urgencyScore,
    priorityLevel,
    hoursElapsed: Number(hoursElapsed.toFixed(1)),
  };
};

const generateInitialChecklist = (fraudType, bankOrWallet) => {
  const baseSteps = [
    {
      stepOrder: 1,
      title: "Call National Cyber Helpline (1930) & Freeze Debit",
      instruction: `Dial 1930 immediately and request an urgent lien/freeze on the beneficiary account via ${bankOrWallet}'s fraud desk.`,
      windowLabel: "0 - 15 Mins",
    },
    {
      stepOrder: 2,
      title: "Block Compromised Payment Channel",
      instruction: `Temporarily disable UPI ID, net-banking, or card international/online limits inside the ${bankOrWallet} mobile app.`,
      windowLabel: "0 - 30 Mins",
    },
    {
      stepOrder: 3,
      title: "Preserve Unaltered Digital Evidence",
      instruction: "Capture full-screen screenshots of the UTR number, SMS alert, suspect VPA/account, and call logs without cropping timestamps.",
      windowLabel: "Within 1 Hour",
    },
    {
      stepOrder: 4,
      title: "File Formal Complaint on NCRP Portal (cybercrime.gov.in)",
      instruction: "Submit the incident on the National Cyber Crime Reporting Portal and record the 14-digit Acknowledgement Number in this case.",
      windowLabel: "Within 2 Hours",
    },
  ];

  if (fraudType === "Fake Customer Care / Remote Access") {
    baseSteps.splice(1, 0, {
      stepOrder: 2,
      title: "Disconnect Internet & Uninstall Remote Access Apps",
      instruction: "Enable Airplane Mode immediately and uninstall AnyDesk, TeamViewer, QuickSupport, or unknown APK files before reconnecting.",
      windowLabel: "Immediate",
    });
  } else if (fraudType === "OTP / SIM Swap Fraud") {
    baseSteps.splice(1, 0, {
      stepOrder: 2,
      title: "Contact Telecom Operator for SIM Re-Verification",
      instruction: "Call your mobile carrier from another phone to lock SIM reissue and reset primary email passwords.",
      windowLabel: "Immediate",
    });
  }

  return baseSteps.map((step, idx) => ({
    ...step,
    stepOrder: idx + 1,
  }));
};

// State machine transitions allowed for case lifecycle
const ALLOWED_TRANSITIONS = {
  Reported: ["Frozen", "Escalated"],
  Frozen: ["Escalated", "Resolved"],
  Escalated: ["Resolved", "Frozen"],
  Resolved: ["Escalated"],
};

module.exports = {
  calculateRiskProfile,
  generateInitialChecklist,
  ALLOWED_TRANSITIONS,
};
