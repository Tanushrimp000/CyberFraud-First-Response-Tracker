/**
 * End-to-End API Smoke Test (Run while backend server is active on PORT 5000)
 * Usage: npm test
 */
const assert = require("assert");

const BASE_URL = process.env.API_URL || "http://localhost:5000/api";

async function runTests() {
  console.log("Running CyberFraud API Smoke Tests...");

  // 1. Health Check
  const healthRes = await fetch(`${BASE_URL}/health`);
  assert.strictEqual(healthRes.status, 200, "Health endpoint should return 200");
  console.log("PASS: /api/health");

  // 2. Register Temporary Test User
  const email = `test_${Date.now()}@example.com`;
  const regRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test User",
      email,
      phone: "9876543210",
      password: "Password123!",
    }),
  });
  const regData = await regRes.json();
  assert.strictEqual(regRes.status, 201, "User registration should return 201");
  const token = regData.data.token;
  console.log("PASS: /api/auth/register");

  // 3. Create Incident & Verify Golden-Hour Risk Scoring
  const incRes = await fetch(`${BASE_URL}/incidents`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: "Smoke Test UPI Fraud",
      fraudType: "UPI / QR Phishing",
      amountLost: 65000,
      transactionId: "UTR000111222333",
      bankOrWallet: "ICICI Bank",
      suspectIdentifier: "scammer@upi",
      incidentOccurredAt: new Date().toISOString(),
      description: "Automated end-to-end test case description.",
    }),
  });
  const incData = await incRes.json();
  assert.strictEqual(incRes.status, 201, "Incident creation should return 201");
  assert.ok(incData.data.incident.urgencyScore >= 75, "Recent high-value fraud should score CRITICAL");
  assert.ok(incData.data.checklist.length >= 4, "Initial action checklist should auto-generate");
  console.log("PASS: /api/incidents (Create + Risk Engine + Checklist)");

  // 4. Clean up test incident
  const caseId = incData.data.incident._id;
  const delRes = await fetch(`${BASE_URL}/incidents/${caseId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(delRes.status, 200, "Cleanup delete should return 200");
  console.log("PASS: /api/incidents/:id (Delete)");

  console.log("ALL SMOKE TESTS PASSED!");
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err.message);
  process.exit(1);
});
