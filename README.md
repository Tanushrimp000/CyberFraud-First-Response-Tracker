# CyberFraud First-Response & Case Tracker (MERN Stack)

A full-stack **React.js + Node.js/Express + MongoDB** application designed for digital payment fraud emergency triage, evidence logging, automated risk scoring, and case lifecycle tracking.

---

## Rubric Alignment (100 Marks)
1. **Prototype & Project Planning (15):** Emergency Golden-Hour Triage Wizard, automated action checklists, and end-to-end case workflow (`Reported` -> `Frozen` -> `Escalated` -> `Resolved`).
2. **Frontend Design - React.js (20):** Responsive dark/slate command-center UI, React Router v6, modular components, live dashboard KPIs, interactive checklists, and printable/copyable complaint dossier.
3. **Backend Implementation - Node.js (20):** RESTful Express API, JWT authentication, role-based access (`victim` / `analyst`), automated Golden-Hour Risk & Urgency Scoring engine, state-machine validation, and centralized error handling.
4. **Database Integration - MongoDB (15):** 4 relational Mongoose collections (`Users`, `Incidents`, `EvidenceLogs`, `ActionChecklists`) with `ObjectId` references, timestamps, and full CRUD operations.
5. **Testing & Functionality (15):** Input validation middleware, status transition guards, error boundaries/alerts, and automated API smoke test script (`backend/test/smokeTest.js`).
6. **Deployment (15):** Ready for Vercel/Netlify (frontend), Render/Railway (backend), and MongoDB Atlas with `.env.example` templates.

---

## Quick Start (Run Locally)

### 1. Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** (Local MongoDB Community Server running on `mongodb://127.0.0.1:27017` OR a MongoDB Atlas connection string)

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Optional: seed realistic demo cases & users
npm run seed
# Start Express server on http://localhost:5000
npm run dev
```

### 3. Frontend Setup
Open a second terminal:
```bash
cd frontend
npm install
cp .env.example .env
# Start React dev server on http://localhost:3000
npm start
```

### Demo Accounts (Available after `npm run seed`)
- **Victim / User:** `tanushri@example.com` / `Password123!`
- **Cyber Cell Analyst:** `analyst@cybercell.gov.in` / `Analyst123!`
