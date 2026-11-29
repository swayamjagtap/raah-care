# RAAH-CARE — Admin & Control Centre Portal Specification

**Application Directory:** `apps/admin-web`  
**Production Deployment:** [https://raah-care-admin.vercel.app](https://raah-care-admin.vercel.app)  
**Default Development Port:** `http://localhost:5176`  
**Primary User Roles:** `DISPATCHER`, `SYSTEM_ADMIN`  
**Status:** **Implemented & Deployed (Phase 1 Verified)**  
**Last Updated:** 30 November 2026  

---

## 1. Overview & Purpose

The Admin & Control Centre Portal is designed for dispatch supervisors, emergency call center operators, and healthcare system administrators. It provides macro-level oversight across the entire emergency care network, including dispatch supervision, ambulance fleet tracking, hospital diversion status, and compliance audit log reviews.

The portal connects directly to the live NestJS backend API (`https://raah-care-api.onrender.com/api/v1`) and displays real-time PostgreSQL-backed telemetry with zero mocked, seeded, or hardcoded operational metrics.

---

## 2. Route Structure & Verified Page Components (Phase 1)

In Phase 1, dedicated read-only operational pages and modular routing were implemented and deployed:

| Route | Page Component | Access Control | Operational Scope |
|---|---|---|---|
| `/login` | `AdminLoginPage.tsx` | Public | Administrator sign-in via Supabase Auth. |
| `/dashboard` | `AdminDashboardPage.tsx` | Protected (`DISPATCHER`, `SYSTEM_ADMIN`) | Real-time database telemetry: active emergencies, response SLA (`N/A` until calculated), fleet deployment, and connected hospital count. |
| `/control-centre`| `AdminControlCentrePage.tsx` | Protected | Operational overview of active incidents, unit readiness, and hospital network load without simulated dispatch activity. |
| `/emergencies` | `AdminEmergenciesPage.tsx` | Protected | Live incident table displaying real emergency cases, triage priority, status, and timestamps. |
| `/ambulances` | `AdminAmbulancesPage.tsx` | Protected | Live vehicle inventory listing registration, call sign, vehicle type, status, and readiness. Correctly handles `PATIENT_ONBOARD` as **Occupied / Patient Onboard**. |
| `/hospitals` | `AdminHospitalsPage.tsx` | Protected | Hospital network capacity, operational status, and bed availability. Renders an honest, informative empty state when no hospitals exist. |
| `/users` | `AdminUsersPage.tsx` | Protected (`SYSTEM_ADMIN`) | Read-only administrative reference outlining platform roles, RBAC boundaries, and provisioning protocols. |

---

## 3. Live Telemetry & Verification (Production State)

### 3.1 Live Production Data State
- **Fleet Metrics:** Accurately reflects 1 deployed vehicle (`MH01-AMB-001` / `RAAH-SMOKE-01`) with status `PATIENT_ONBOARD`.
  - Display: `1 Unit Deployed`
  - Readiness: `0 Available / 1 On Mission`
  - Vehicle Status: `Occupied / Patient Onboard` (unavailable for new dispatch).
- **Hospital Network:** Accurately reflects 0 registered hospitals in the production PostgreSQL database, rendering a clear empty state guiding administrators to register facilities during Phase A.
- **Incident Queue:** Displays real database emergency cases; excludes terminal statuses (`RESOLVED`, `CANCELLED`).
- **Dispatch SLA:** Explicitly displays `N/A` rather than an arbitrary fabricated metric until automated timestamp-based telemetry is established.

### 3.2 Verified Bugfixes
- **Commit `a05ad25` (`fix(admin-web): correct fleet mission count and readiness labels`):** Fixed an interpolation issue where active mission vehicles were evaluated as an array object (`[object Object]`) instead of a scalar count. Corrected vehicle readiness display and updated automated Vitest test suites.

---

## 4. Administrative Capabilities

### 4.1 Assisted Dispatch & Override
- While the backend `AllocationEngine` computes optimal ambulance-to-patient recommendations automatically via Haversine distance and clinical acuity, dispatchers retain supervision to manually assign or reassign ambulances based on real-world constraints.

### 4.2 Audit & Regulatory Oversight
- Evaluates system-wide event streams via the backend `AuditService`.
- Monitors Cura Card access logs (`CuraCardAudit`) to prevent clinical misuse or unauthorized patient record lookups.

---

## 5. Upcoming Roadmap

### 5.1 Phase D — Spatial Command Centre `[Planned]`
- Interactive live mapping in the Control Centre.
- Real-time cartographic visualization of incident coordinates, ambulance GPS telemetry, and hospital capacity markers.
- Multi-segment transit corridors (incident → ambulance → hospital) and real-time ETA estimates.

### 5.2 Phase E — Admin User Provisioning `[Planned]`
- Visual staff provisioning UI in `/users`.
- Role assignment for `DISPATCHER`, `HOSPITAL_ADMIN`, `DOCTOR`, `AMBULANCE_DRIVER`, and `PARAMEDIC`.
- Entity association linking staff to specific hospitals or ambulance units.
- Enforced `SYSTEM_ADMIN` RBAC authorization on all user lifecycle actions.
