import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Send } from "lucide-react";
import api from "../services/api";

const FRAUD_TYPES = [
  "UPI / QR Phishing",
  "Card Skimming / Unauthorized Debit",
  "Fake Customer Care / Remote Access",
  "Investment / Task Scam",
  "OTP / SIM Swap Fraud",
  "Other Digital Fraud",
];

const ReportIncidentPage = () => {
  const navigate = useNavigate();

  // Default datetime-local string to current time
  const defaultDateTime = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  const [form, setForm] = useState({
    title: "",
    fraudType: FRAUD_TYPES[0],
    amountLost: "",
    transactionId: "",
    bankOrWallet: "",
    suspectIdentifier: "",
    incidentOccurredAt: defaultDateTime,
    ncrpAckNumber: "",
    description: "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/incidents", {
        ...form,
        amountLost: Number(form.amountLost),
        incidentOccurredAt: new Date(form.incidentOccurredAt).toISOString(),
      });
      navigate(`/cases/${data.data.incident._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create incident report");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "820px" }}>
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", marginBottom: "1.2rem" }}>
          <AlertTriangle size={26} color="#f59e0b" />
          <div>
            <h1 style={{ fontSize: "1.35rem", fontWeight: 800 }}>
              Emergency Fraud Triage Wizard
            </h1>
            <p style={{ fontSize: "0.86rem", color: "#94a3b8" }}>
              Logs incident details, computes Golden-Hour urgency score, and generates your freeze checklist.
            </p>
          </div>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Incident Headline *</label>
            <input
              type="text"
              required
              placeholder="e.g., Unauthorized UPI debit via fake electricity bill link"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label>Fraud Vector / Category *</label>
              <select
                value={form.fraudType}
                onChange={(e) => setForm({ ...form, fraudType: e.target.value })}
              >
                {FRAUD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Amount Lost (INR) *</label>
              <input
                type="number"
                min="1"
                required
                placeholder="25000"
                value={form.amountLost}
                onChange={(e) => setForm({ ...form, amountLost: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>UTR / Transaction Reference ID *</label>
              <input
                type="text"
                required
                placeholder="UTR439182736455"
                value={form.transactionId}
                onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Source Bank / Payment App *</label>
              <input
                type="text"
                required
                placeholder="SBI / HDFC / PhonePe / GPay"
                value={form.bankOrWallet}
                onChange={(e) => setForm({ ...form, bankOrWallet: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>When Did the Transaction Occur? *</label>
              <input
                type="datetime-local"
                required
                value={form.incidentOccurredAt}
                onChange={(e) => setForm({ ...form, incidentOccurredAt: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Suspect UPI ID / Phone / Account (Optional)</label>
              <input
                type="text"
                placeholder="fraudster@okaxis or +91-98XXXXXXXX"
                value={form.suspectIdentifier}
                onChange={(e) => setForm({ ...form, suspectIdentifier: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label>NCRP Acknowledgement Number (If already filed on 1930)</label>
            <input
              type="text"
              placeholder="Optional - can be added later"
              value={form.ncrpAckNumber}
              onChange={(e) => setForm({ ...form, ncrpAckNumber: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Chronological Incident Summary *</label>
            <textarea
              rows="4"
              required
              minLength={10}
              placeholder="Describe how contact happened, links clicked, and exact sequence of debits..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate("/")}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-danger" disabled={submitting}>
              <Send size={16} />
              {submitting ? "Generating Triage Plan..." : "Generate First-Response Dossier"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportIncidentPage;
