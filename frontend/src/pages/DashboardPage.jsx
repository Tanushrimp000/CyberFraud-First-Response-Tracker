import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { PhoneCall, PlusCircle, Search, ArrowUpRight, ShieldCheck } from "lucide-react";
import api from "../services/api";

const DashboardPage = () => {
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState({
    totalCases: 0,
    totalAmountAtRisk: 0,
    frozenOrResolvedAmount: 0,
    criticalCount: 0,
    byStatus: {},
  });
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, listRes] = await Promise.all([
        api.get("/incidents/stats"),
        api.get("/incidents", {
          params: { status: statusFilter, search },
        }),
      ]);
      setStats(statsRes.data.data);
      setIncidents(listRes.data.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getPriorityBadge = (priority) => {
    if (priority?.includes("CRITICAL")) return "badge badge-critical";
    if (priority === "HIGH") return "badge badge-high";
    return "badge badge-moderate";
  };

  return (
    <div className="container">
      {/* Emergency Golden Hour Banner */}
      <div className="alert-banner">
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <PhoneCall size={22} color="#ef4444" />
          <div>
            <strong style={{ color: "#fecaca" }}>Golden-Hour Emergency Protocol:</strong>{" "}
            <span style={{ fontSize: "0.9rem", color: "#e2e8f0" }}>
              Dial <strong>1930</strong> (India National Cyber Helpline) within 2 hours of unauthorized debit to freeze beneficiary accounts.
            </span>
          </div>
        </div>
        <Link to="/report" className="btn btn-danger btn-sm">
          <PlusCircle size={16} />
          Launch Triage Wizard
        </Link>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {/* KPI Metrics */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Active Case Files</div>
          <div className="kpi-value">{stats.totalCases}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Critical (Golden Hour)</div>
          <div className="kpi-value" style={{ color: "#f87171" }}>
            {stats.criticalCount}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Amount Reported</div>
          <div className="kpi-value">₹{stats.totalAmountAtRisk.toLocaleString("en-IN")}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Frozen / Protected Funds</div>
          <div className="kpi-value" style={{ color: "#34d399" }}>
            ₹{stats.frozenOrResolvedAmount.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Filters & Case Table */}
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap",
            marginBottom: "1.1rem",
          }}
        >
          <h2 style={{ fontSize: "1.15rem", fontWeight: 700 }}>Incident Case Registry</h2>

          <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
            <div style={{ position: "relative" }}>
              <Search
                size={15}
                style={{ position: "absolute", left: "10px", top: "12px", color: "#94a3b8" }}
              />
              <input
                type="text"
                placeholder="Search case #, UTR, bank..."
                style={{ paddingLeft: "2rem" }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="Reported">Reported</option>
              <option value="Frozen">Frozen</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p style={{ color: "#94a3b8", padding: "1rem 0" }}>Loading case telemetry...</p>
        ) : incidents.length === 0 ? (
          <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "#94a3b8" }}>
            <ShieldCheck size={36} style={{ marginBottom: "0.5rem", opacity: 0.6 }} />
            <p>No fraud cases found matching your filters.</p>
            <Link to="/report" className="btn btn-primary btn-sm" style={{ marginTop: "0.85rem" }}>
              Report First Incident
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Case ID</th>
                  <th>Incident & Vector</th>
                  <th>Amount</th>
                  <th>Risk Score</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((item) => (
                  <tr key={item._id}>
                    <td className="mono" style={{ fontWeight: 600, color: "#38bdf8" }}>
                      {item.caseNumber}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.title}</div>
                      <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
                        {item.fraudType} • {item.bankOrWallet} • UTR:{" "}
                        <span className="mono">{item.transactionId}</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 700 }}>₹{item.amountLost.toLocaleString("en-IN")}</td>
                    <td>
                      <span className={getPriorityBadge(item.priorityLevel)}>
                        {item.urgencyScore}/100 • {item.priorityLevel}
                      </span>
                    </td>
                    <td>
                      <span
                        className={
                          item.status === "Resolved" || item.status === "Frozen"
                            ? "badge badge-success"
                            : "badge badge-status"
                        }
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <Link to={`/cases/${item._id}`} className="btn btn-outline btn-sm">
                        Open Dossier <ArrowUpRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
