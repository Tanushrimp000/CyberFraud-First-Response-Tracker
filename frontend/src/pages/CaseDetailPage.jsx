import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Circle,
  FilePlus2,
  Copy,
  Trash2,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const EVIDENCE_TYPES = [
  "Bank Statement / SMS Alert",
  "UPI Transaction Screenshot",
  "Phishing Link / URL",
  "Suspect Phone / VPA Handle",
  "Call Recording / Chat Log",
  "NCRP / Bank Ticket Receipt",
];

const CaseDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [incident, setIncident] = useState(null);
  const [checklist, setChecklist] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [allowedStatuses, setAllowedStatuses] = useState([]);

  const [nextStatus, setNextStatus] = useState("");
  const [ncrpAck, setNcrpAck] = useState("");
  const [analystNotes, setAnalystNotes] = useState("");

  const [evForm, setEvForm] = useState({
    evidenceType: EVIDENCE_TYPES[0],
    label: "",
    referenceValue: "",
    notes: "",
  });

  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadCase = useCallback(async () => {
    try {
      const { data } = await api.get(`/incidents/${id}`);
      const payload = data.data;
      setIncident(payload.incident);
      setChecklist(payload.checklist);
      setEvidence(payload.evidence);
      setAllowedStatuses(payload.allowedNextStatuses);
      setNextStatus(payload.incident.status);
      setNcrpAck(payload.incident.ncrpAckNumber || "");
      setAnalystNotes(payload.incident.analystNotes || "");
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load case details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCase();
  }, [loadCase]);

  const handleToggleStep = async (stepId) => {
    try {
      const { data } = await api.patch(`/incidents/${id}/checklist/${stepId}`);
      setChecklist((prev) => prev.map((s) => (s._id === stepId ? data.data : s)));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update checklist");
    }
  };

  const handleStatusSave = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch(`/incidents/${id}/status`, {
        status: nextStatus,
        ncrpAckNumber: ncrpAck,
        analystNotes,
      });
      setIncident((prev) => ({ ...prev, ...data.data }));
      setAllowedStatuses(data.allowedNextStatuses);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Status update failed");
    }
  };

  const handleAddEvidence = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/incidents/${id}/evidence`, evForm);
      setEvidence((prev) => [data.data, ...prev]);
      setEvForm({
        evidenceType: EVIDENCE_TYPES[0],
        label: "",
        referenceValue: "",
        notes: "",
      });
    } catch (err) {
      setError(err.response?.data?.message || "Could not log evidence");
    }
  };

  const handleVerifyEvidence = async (evidenceId) => {
    try {
      const { data } = await api.patch(`/incidents/${id}/evidence/${evidenceId}/verify`);
      setEvidence((prev) =>
        prev.map((ev) => (ev._id === evidenceId ? { ...ev, verifiedByAnalyst: data.data.verifiedByAnalyst } : ev))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed");
    }
  };

  const handleDeleteCase = async () => {
    if (!window.confirm("Delete this case file and all linked evidence permanently?")) return;
    try {
      await api.delete(`/incidents/${id}`);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Delete failed");
    }
  };

  const copyComplaintDossier = () => {
    if (!incident) return;
    const summary = [
      `CYBER FRAUD FORMAL COMPLAINT DOSSIER (${incident.caseNumber})`,
      `Complainant: ${incident.user?.name} (${incident.user?.phone})`,
      `Fraud Category: ${incident.fraudType}`,
      `Amount Disputed: INR ${incident.amountLost}`,
      `Bank / App: ${incident.bankOrWallet}`,
      `UTR / Transaction Ref: ${incident.transactionId}`,
      `Suspect VPA / Handle: ${incident.suspectIdentifier}`,
      `Incident Timestamp: ${new Date(incident.incidentOccurredAt).toLocaleString()}`,
      `Current Status: ${incident.status} | NCRP Ack: ${incident.ncrpAckNumber || "Pending"}`,
      `Summary: ${incident.description}`,
      `Logged Evidence Items (${evidence.length}):`,
      ...evidence.map((e, i) => `  ${i + 1}. [${e.evidenceType}] ${e.label}: ${e.referenceValue}`),
    ].join("\n");

    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (loading) return <div className="container">Loading case dossier...</div>;
  if (!incident) return <div className="container alert-error">{error || "Case not found"}</div>;

  const completedCount = checklist.filter((c) => c.isCompleted).length;

  return (
    <div className="container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.75rem" }}>
        <button className="btn btn-outline btn-sm" onClick={() => navigate("/")}>
          <ArrowLeft size={15} /> Back to Dashboard
        </button>

        <div style={{ display: "flex", gap: "0.6rem" }}>
          <button className="btn btn-primary btn-sm" onClick={copyComplaintDossier}>
            <Copy size={15} />
            {copied ? "Dossier Copied!" : "Copy Bank/NCRP Complaint Dossier"}
          </button>
          <button className="btn btn-outline btn-sm" onClick={handleDeleteCase} style={{ color: "#f87171" }}>
            <Trash2 size={15} /> Delete Case
          </button>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {/* Header Dossier Card */}
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div className="mono" style={{ color: "#38bdf8", fontWeight: 700, fontSize: "0.9rem" }}>
              {incident.caseNumber} • {incident.fraudType}
            </div>
            <h1 style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "0.2rem" }}>{incident.title}</h1>
            <p style={{ color: "#cbd5e1", marginTop: "0.5rem", fontSize: "0.92rem" }}>{incident.description}</p>
          </div>

          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "1.65rem", fontWeight: 800, color: "#f87171" }}>
              ₹{incident.amountLost.toLocaleString("en-IN")}
            </div>
            <span className="badge badge-critical" style={{ marginTop: "0.3rem" }}>
              Urgency: {incident.urgencyScore}/100 ({incident.priorityLevel})
            </span>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "0.85rem",
            marginTop: "1.15rem",
            paddingTop: "1rem",
            borderTop: "1px solid #334155",
            fontSize: "0.86rem",
          }}
        >
          <div>
            <span style={{ color: "#94a3b8" }}>UTR / Ref ID:</span>
            <div className="mono" style={{ fontWeight: 600 }}>{incident.transactionId}</div>
          </div>
          <div>
            <span style={{ color: "#94a3b8" }}>Bank / Wallet:</span>
            <div style={{ fontWeight: 600 }}>{incident.bankOrWallet}</div>
          </div>
          <div>
            <span style={{ color: "#94a3b8" }}>Suspect Handle:</span>
            <div className="mono" style={{ fontWeight: 600 }}>{incident.suspectIdentifier}</div>
          </div>
          <div>
            <span style={{ color: "#94a3b8" }}>Occurred At:</span>
            <div style={{ fontWeight: 600 }}>{new Date(incident.incidentOccurredAt).toLocaleString()}</div>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        {/* Left Column: Action Checklist & Evidence Vault */}
        <div>
          <div className="card" style={{ marginBottom: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.9rem" }}>
              <h2 style={{ fontSize: "1.08rem", fontWeight: 700 }}>First-Response Action Checklist</h2>
              <span className="badge badge-success">
                {completedCount} / {checklist.length} Completed
              </span>
            </div>

            {checklist.map((step) => (
              <div
                key={step._id}
                className={`checklist-item ${step.isCompleted ? "done" : ""}`}
                onClick={() => handleToggleStep(step._id)}
              >
                {step.isCompleted ? (
                  <CheckCircle2 size={20} color="#10b981" style={{ flexShrink: 0, marginTop: "2px" }} />
                ) : (
                  <Circle size={20} color="#64748b" style={{ flexShrink: 0, marginTop: "2px" }} />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                    <strong style={{ textDecoration: step.isCompleted ? "line-through" : "none" }}>
                      {step.stepOrder}. {step.title}
                    </strong>
                    <span className="badge badge-high">{step.windowLabel}</span>
                  </div>
                  <p style={{ fontSize: "0.84rem", color: "#94a3b8", marginTop: "0.25rem" }}>
                    {step.instruction}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Evidence Vault */}
          <div className="card">
            <h2 style={{ fontSize: "1.08rem", fontWeight: 700, marginBottom: "0.9rem" }}>
              Digital Evidence Vault ({evidence.length})
            </h2>

            <form onSubmit={handleAddEvidence} style={{ marginBottom: "1.1rem", paddingBottom: "1rem", borderBottom: "1px solid #334155" }}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Evidence Type</label>
                  <select
                    value={evForm.evidenceType}
                    onChange={(e) => setEvForm({ ...evForm, evidenceType: e.target.value })}
                  >
                    {EVIDENCE_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Evidence Label *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., HDFC Debit SMS"
                    value={evForm.label}
                    onChange={(e) => setEvForm({ ...evForm, label: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Reference Value (URL, UTR, Phone, or File Hash) *</label>
                <input
                  type="text"
                  required
                  placeholder="https://... or UTR634910284712"
                  value={evForm.referenceValue}
                  onChange={(e) => setEvForm({ ...evForm, referenceValue: e.target.value })}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-sm">
                <FilePlus2 size={15} /> Log Evidence Item
              </button>
            </form>

            {evidence.length === 0 ? (
              <p style={{ color: "#94a3b8", fontSize: "0.88rem" }}>No evidence artifacts logged yet.</p>
            ) : (
              evidence.map((ev) => (
                <div
                  key={ev._id}
                  style={{
                    padding: "0.75rem",
                    border: "1px solid #334155",
                    borderRadius: "8px",
                    marginBottom: "0.6rem",
                    background: "#0f172a",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.75rem",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "0.78rem", color: "#38bdf8", fontWeight: 600 }}>
                      {ev.evidenceType}
                    </div>
                    <div style={{ fontWeight: 600 }}>{ev.label}</div>
                    <div className="mono" style={{ fontSize: "0.82rem", color: "#94a3b8" }}>
                      {ev.referenceValue}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    {ev.verifiedByAnalyst && (
                      <span className="badge badge-success">
                        <ShieldCheck size={13} /> Verified
                      </span>
                    )}
                    {user?.role === "analyst" && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleVerifyEvidence(ev._id)}
                      >
                        {ev.verifiedByAnalyst ? "Unverify" : "Verify"}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Case State Machine & Official Tracking */}
        <div>
          <div className="card">
            <h2 style={{ fontSize: "1.08rem", fontWeight: 700, marginBottom: "0.9rem" }}>
              Case Lifecycle & Escalation Control
            </h2>

            <form onSubmit={handleStatusSave}>
              <div className="form-group">
                <label>Current State: <strong>{incident.status}</strong></label>
                <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                  <option value={incident.status}>{incident.status} (Current)</option>
                  {allowedStatuses.map((st) => (
                    <option key={st} value={st}>
                      Transition to → {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>NCRP 1930 Acknowledgement Number</label>
                <input
                  type="text"
                  placeholder="NCRP-2026-XXXXXXXX"
                  value={ncrpAck}
                  onChange={(e) => setNcrpAck(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Bank Nodal / Cyber Cell Investigation Notes</label>
                <textarea
                  rows="4"
                  placeholder="Record bank lien reference, nodal officer response, or freeze confirmation..."
                  value={analystNotes}
                  onChange={(e) => setAnalystNotes(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
                Save Lifecycle Update
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CaseDetailPage;
