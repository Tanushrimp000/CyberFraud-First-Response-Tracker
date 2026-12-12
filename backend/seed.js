const dotenv = require("dotenv");
const connectDB = require("./config/db");
const User = require("./models/User");
const Incident = require("./models/Incident");
const EvidenceLog = require("./models/EvidenceLog");
const ActionChecklist = require("./models/ActionChecklist");
const { calculateRiskProfile, generateInitialChecklist } = require("./utils/riskEngine");

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Incident.deleteMany({}),
      EvidenceLog.deleteMany({}),
      ActionChecklist.deleteMany({}),
    ]);

    const victim = await User.create({
      name: "Tanushri Palleda",
      email: "tanushri@example.com",
      phone: "+91 98765 43210",
      password: "Password123!",
      role: "victim",
    });

    const analyst = await User.create({
      name: "Inspector R. Kulkarni",
      email: "analyst@cybercell.gov.in",
      phone: "+91 99000 11223",
      password: "Analyst123!",
      role: "analyst",
    });

    const now = Date.now();

    const sampleIncidents = [
      {
        caseNumber: "CF-2026-841209",
        user: victim._id,
        title: "Unauthorized UPI Collect Request via Fake Courier Link",
        fraudType: "UPI / QR Phishing",
        amountLost: 48500,
        transactionId: "UTR634910284712",
        bankOrWallet: "HDFC Bank / GPay",
        suspectIdentifier: "expressdelivery.refund@okicici",
        incidentOccurredAt: new Date(now - 45 * 60 * 1000), // 45 mins ago
        description:
          "Received SMS claiming parcel address update required Rs 5 fee. Entered UPI PIN on spoofed payment gateway; Rs 48,500 debited immediately.",
        status: "Frozen",
        ncrpAckNumber: "NCRP-2026-99182736",
        analystNotes: "Lien marked on beneficiary ICICI account; awaiting NPCI dispute confirmation.",
      },
      {
        caseNumber: "CF-2026-519034",
        user: victim._id,
        title: "Remote Access Screen-Share Bank Account Drain",
        fraudType: "Fake Customer Care / Remote Access",
        amountLost: 125000,
        transactionId: "IMPS99281746501",
        bankOrWallet: "SBI YONO",
        suspectIdentifier: "+91-9123498765",
        incidentOccurredAt: new Date(now - 6 * 60 * 60 * 1000), // 6 hours ago
        description:
          "Caller impersonated telecom support and guided installation of screen-sharing APK, capturing netbanking credentials.",
        status: "Escalated",
        ncrpAckNumber: "NCRP-2026-77412098",
        analystNotes: "Escalated to Nodal Officer SBI Cyber Cell & Telecom Fraud Unit.",
      },
    ];

    for (const item of sampleIncidents) {
      const risk = calculateRiskProfile(item);
      const created = await Incident.create({
        ...item,
        urgencyScore: risk.urgencyScore,
        priorityLevel: risk.priorityLevel,
      });

      const steps = generateInitialChecklist(item.fraudType, item.bankOrWallet);
      await ActionChecklist.insertMany(
        steps.map((s, idx) => ({
          ...s,
          incident: created._id,
          isCompleted: idx < 2,
          completedAt: idx < 2 ? new Date() : null,
        }))
      );

      await EvidenceLog.create({
        incident: created._id,
        uploadedBy: victim._id,
        evidenceType: "UPI Transaction Screenshot",
        label: "Debit Alert & UTR Reference",
        referenceValue: item.transactionId,
        notes: "Captured immediately after unauthorized debit SMS.",
        verifiedByAnalyst: true,
      });
    }

    console.log("Database seeded successfully!");
    console.log("Victim Login: tanushri@example.com / Password123!");
    console.log("Analyst Login: analyst@cybercell.gov.in / Analyst123!");
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err);
    process.exit(1);
  }
};

seedData();
