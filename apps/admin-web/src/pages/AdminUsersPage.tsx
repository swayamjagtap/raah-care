import React, { useState, useEffect } from 'react';
import {
  Users,
  Shield,
  KeyRound,
  Info,
  Plus,
  CheckCircle2,
  AlertCircle,
  Building2,
  Ambulance as AmbulanceIcon,
  X,
  UserCheck,
  Link2,
} from 'lucide-react';
import { useAuth } from '@raah/auth';
import type { Hospital, Ambulance } from '@raah/shared-types';
import { UserRole, getRoleDisplayName } from '@raah/shared-types';
import { usersApi, hospitalsApi, ambulancesApi } from '@raah/api-client';

export const AdminUsersPage: React.FC = () => {
  const { profile } = useAuth();
  const isSystemAdmin = profile ? profile.role === UserRole.SYSTEM_ADMIN : true;

  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);

  // Provisioning Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Link Identity Modal State
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [isLinking, setIsLinking] = useState(false);
  const [linkUserId, setLinkUserId] = useState('');
  const [linkSupabaseId, setLinkSupabaseId] = useState('');
  const [linkStaffEmail, setLinkStaffEmail] = useState('');
  const [linkStaffRole, setLinkStaffRole] = useState('');
  const [linkValidationError, setLinkValidationError] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.HOSPITAL_ADMIN);
  const [hospitalId, setHospitalId] = useState('');
  const [ambulanceId, setAmbulanceId] = useState('');
  const [supabaseId, setSupabaseId] = useState('');

  useEffect(() => {
    Promise.all([
      hospitalsApi.getAll().catch(() => ({ data: [] })),
      ambulancesApi.getAll().catch(() => ({ data: [] })),
    ]).then(([hRes, aRes]) => {
      const hItems = Array.isArray(hRes) ? hRes : hRes?.data || [];
      const aItems = Array.isArray(aRes) ? aRes : aRes?.data || [];
      setHospitals(hItems);
      setAmbulances(aItems);
      if (hItems.length > 0) setHospitalId(hItems[0].id);
      if (aItems.length > 0) setAmbulanceId(aItems[0].id);
    });
  }, []);

  const handleFillDemoHospitalAdmin = () => {
    const demoHosp = hospitals.find((h) => h.code === 'MH-MUM-TEST-001') || hospitals[0];
    setName('Dr. Ayesha Sen');
    setEmail('hospital.admin@raah-demo.internal');
    setPhone('+91-98200-11001');
    setRole(UserRole.HOSPITAL_ADMIN);
    if (demoHosp) setHospitalId(demoHosp.id);
    setAmbulanceId('');
    setSupabaseId('');
    setActionError(null);
  };

  const handleFillDemoParamedic = () => {
    const demoAmb = ambulances.find((a) => a.callSign === 'RAAH-DEMO-01') || ambulances[0];
    setName('Paramedic Vikram Rao');
    setEmail('paramedic.lead@raah-demo.internal');
    setPhone('+91-98200-22002');
    setRole(UserRole.PARAMEDIC);
    setHospitalId('');
    if (demoAmb) setAmbulanceId(demoAmb.id);
    setSupabaseId('');
    setActionError(null);
  };

  const handleFillLinkHospitalAdmin = () => {
    setLinkUserId('08ceed0a-1526-4dbf-b483-25b08c006542');
    setLinkSupabaseId('3d3f247f-3065-4733-b66c-341328fcfce7');
    setLinkStaffEmail('hospital.admin@raah-demo.internal');
    setLinkStaffRole('HOSPITAL_ADMIN');
    setLinkValidationError(null);
  };

  const handleFillLinkParamedic = () => {
    setLinkUserId('757f25b3-27b7-47da-9fbf-e928e7833614');
    setLinkSupabaseId('2fdc0b8b-9fbf-46af-85cb-fa60bfc2faf3');
    setLinkStaffEmail('paramedic.lead@raah-demo.internal');
    setLinkStaffRole('PARAMEDIC');
    setLinkValidationError(null);
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkValidationError(null);
    setActionError(null);
    setActionSuccess(null);

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(linkUserId.trim())) {
      setLinkValidationError('Invalid PostgreSQL User ID: Must be a valid UUID');
      return;
    }
    if (!uuidRegex.test(linkSupabaseId.trim())) {
      setLinkValidationError('Invalid Supabase Auth UID: Must be a valid UUID');
      return;
    }

    if (linkStaffEmail) {
      if (linkStaffEmail === 'hospital.admin@raah-demo.internal' && linkStaffRole && linkStaffRole !== 'HOSPITAL_ADMIN') {
        setLinkValidationError('Role mismatch: hospital.admin@raah-demo.internal must have role HOSPITAL_ADMIN');
        return;
      }
      if (linkStaffEmail === 'paramedic.lead@raah-demo.internal' && linkStaffRole && linkStaffRole !== 'PARAMEDIC') {
        setLinkValidationError('Role mismatch: paramedic.lead@raah-demo.internal must have role PARAMEDIC');
        return;
      }
    }

    setIsLinking(true);
    try {
      await usersApi.linkIdentity(linkUserId.trim(), linkSupabaseId.trim());
      setIsLinkModalOpen(false);
      setActionSuccess(
        `Identity linked successfully: User ${linkUserId.trim()} mapped to Supabase UID ${linkSupabaseId.trim()}`,
      );
      setLinkUserId('');
      setLinkSupabaseId('');
      setLinkStaffEmail('');
      setLinkStaffRole('');
    } catch (err: unknown) {
      const error = err as { message?: string; details?: string | string[] };
      let msg = error.message || 'Failed to link staff identity.';
      if (error.details && Array.isArray(error.details)) {
        msg = error.details.join(', ');
      }
      setLinkValidationError(msg);
    } finally {
      setIsLinking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setActionSuccess(null);

    if (!name.trim()) {
      setActionError('Full name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await usersApi.create({
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        role,
        hospitalId: (role === UserRole.HOSPITAL_ADMIN || role === UserRole.DOCTOR) && hospitalId ? hospitalId : undefined,
        ambulanceId: (role === UserRole.PARAMEDIC || role === UserRole.AMBULANCE_DRIVER) && ambulanceId ? ambulanceId : undefined,
        supabaseId: supabaseId.trim() || undefined,
      });

      setIsModalOpen(false);
      setActionSuccess(`Staff user successfully provisioned: ${created.name} (${created.role}) [ID: ${created.id}]`);
      setName('');
      setEmail('');
      setPhone('');
      setSupabaseId('');
    } catch (err: unknown) {
      const error = err as { message?: string; details?: string | string[] };
      let msg = error.message || 'Failed to provision staff user.';
      if (error.details && Array.isArray(error.details)) {
        msg = error.details.join(', ');
      }
      setActionError(msg);
    } finally {
      setIsLinking(false);
      setIsSubmitting(false);
    }
  };

  const roleDefinitions = [
    {
      role: UserRole.SYSTEM_ADMIN,
      scope: 'Global Oversight',
      desc: 'System infrastructure, facility registration, fleet onboarding, and identity provisioning.',
    },
    {
      role: UserRole.DISPATCHER,
      scope: 'Emergency CAD',
      desc: 'Incident intake, priority triage, ambulance dispatch, and hospital routing coordination.',
    },
    {
      role: UserRole.AMBULANCE_DRIVER,
      scope: 'Ambulance Unit',
      desc: 'Vehicle turn-by-turn navigation, scene arrival, and spatial telemetry reporting.',
    },
    {
      role: UserRole.PARAMEDIC,
      scope: 'Ambulance Crew',
      desc: 'In-transit emergency clinical care, patient vitals monitoring, and trauma handover initiation.',
    },
    {
      role: UserRole.DOCTOR,
      scope: 'Hospital ED',
      desc: 'Emergency intake clinical evaluation, handover acceptance, and patient record review.',
    },
    {
      role: UserRole.HOSPITAL_ADMIN,
      scope: 'Hospital Ops',
      desc: 'Bed management, trauma capacity monitoring, and facility resource allocations.',
    },
    {
      role: UserRole.PATIENT,
      scope: 'Citizen Portal',
      desc: 'One-touch SOS activation, digital Cura Card emergency QR profile, and live response tracking.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-amber-600" />
            <span>Staff & User Management</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Access control governance, crew credentials, and role-based operational permissions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Provisioning API v1</span>
          </span>
          {isSystemAdmin && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setLinkValidationError(null);
                  setIsLinkModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors shadow-2xs"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Link Staff Identity</span>
              </button>
              <button
                onClick={() => {
                  setActionError(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 transition-colors shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Provision Staff User</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Action Messages */}
      {actionSuccess && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-semibold">{actionSuccess}</div>
        </div>
      )}

      {actionError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-semibold">{actionError}</div>
        </div>
      )}

      {/* Main Notice Box */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6 text-xs text-amber-900 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-800">
          <Info className="w-5 h-5 text-amber-600 shrink-0" />
          <span>Portal Provisioning Interface Pending</span>
        </div>
        <p className="leading-relaxed">
          Staff, emergency crew, and clinical user account creation is currently conducted via the backend administrative API contract (<code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono font-bold">POST /api/v1/auth/users</code>).
          Direct visual account provisioning and credential resets through this terminal will be released in an upcoming update.
        </p>
        <div className="pt-2 border-t border-amber-200/60 flex flex-wrap items-center gap-4 text-2xs text-amber-800 font-medium">
          <span>Supported Auth Provider: Supabase Identity</span>
          <span>·</span>
          <span>Access Level: SYSTEM_ADMIN Only</span>
          <span>·</span>
          <span>RBAC Enforcement: Active DB Verification</span>
        </div>
      </div>

      {/* Demonstration Staff Directory & Supabase Identity Status */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>Demonstration Staff Records &amp; Identity Mapping</span>
            </h2>
            <p className="text-2xs text-slate-500 mt-0.5">
              Verified PostgreSQL staff records and their corresponding Supabase Auth UIDs.
            </p>
          </div>
          <span className="text-2xs font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
            Active Records: 2
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Dr. Ayesha Sen */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-bold text-slate-900 text-sm">Dr. Ayesha Sen</div>
                <div className="text-2xs text-slate-500">hospital.admin@raah-demo.internal</div>
              </div>
              <span className="px-2 py-0.5 rounded text-2xs font-semibold bg-emerald-100 text-emerald-800">
                HOSPITAL_ADMIN
              </span>
            </div>
            <div className="space-y-1 font-mono text-3xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
              <div><span className="text-slate-400">PG User ID:</span> 08ceed0a-1526-4dbf-b483-25b08c006542</div>
              <div><span className="text-slate-400">Target UID:</span> 3d3f247f-3065-4733-b66c-341328fcfce7</div>
              <div><span className="text-slate-400">Facility:</span> RAAH Demonstration Hospital (MH-MUM-TEST-001)</div>
            </div>
            {isSystemAdmin && (
              <button
                type="button"
                onClick={() => {
                  handleFillLinkHospitalAdmin();
                  setIsLinkModalOpen(true);
                }}
                className="w-full py-1.5 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors flex items-center justify-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Link Supabase Identity</span>
              </button>
            )}
          </div>

          {/* Paramedic Vikram Rao */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-bold text-slate-900 text-sm">Paramedic Vikram Rao</div>
                <div className="text-2xs text-slate-500">paramedic.lead@raah-demo.internal</div>
              </div>
              <span className="px-2 py-0.5 rounded text-2xs font-semibold bg-blue-100 text-blue-800">
                PARAMEDIC
              </span>
            </div>
            <div className="space-y-1 font-mono text-3xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
              <div><span className="text-slate-400">PG User ID:</span> 757f25b3-27b7-47da-9fbf-e928e7833614</div>
              <div><span className="text-slate-400">Target UID:</span> 2fdc0b8b-9fbf-46af-85cb-fa60bfc2faf3</div>
              <div><span className="text-slate-400">Unit:</span> RAAH-SMOKE-01 <span className="text-amber-600 font-sans font-bold">(Intended: RAAH-DEMO-01 / MH-01-RAAH-9901)</span></div>
            </div>
            <div className="text-3xs text-slate-500 bg-amber-50 border border-amber-100 p-2 rounded-lg">
              <strong>Crew Reassignment Note:</strong> Current backend v1 contract does not expose an endpoint to re-assign an existing user&apos;s vehicle. Requires API enhancement.
            </div>
            {isSystemAdmin && (
              <button
                type="button"
                onClick={() => {
                  handleFillLinkParamedic();
                  setIsLinkModalOpen(true);
                }}
                className="w-full py-1.5 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors flex items-center justify-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Link Supabase Identity</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Role Hierarchy Reference */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-600" />
            <span>Role-Based Access Control (RBAC) Specification</span>
          </h2>
          <span className="text-2xs text-slate-400 font-mono">schema.prisma @ UserRole</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {roleDefinitions.map((item) => (
            <div
              key={item.role}
              className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">
                  {getRoleDisplayName(item.role)}
                </span>
                <span className="px-2 py-0.5 rounded text-2xs font-semibold bg-white border border-slate-200 text-slate-600">
                  {item.scope}
                </span>
              </div>
              <p className="text-slate-500 leading-relaxed text-2xs">{item.desc}</p>
              <div className="pt-1 font-mono text-3xs text-slate-400">
                ENUM: {item.role}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Provision Staff Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-slate-900 text-sm">Provision Staff Account</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Fast Fill Demo Buttons */}
              <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100">
                <span className="text-2xs font-semibold text-slate-400">Demo Profiles:</span>
                <button
                  type="button"
                  onClick={handleFillDemoHospitalAdmin}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-2xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                >
                  <Building2 className="w-3 h-3" />
                  <span>Hospital Admin (Dr. Sen)</span>
                </button>
                <button
                  type="button"
                  onClick={handleFillDemoParamedic}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-2xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
                >
                  <AmbulanceIcon className="w-3 h-3" />
                  <span>Paramedic (Vikram)</span>
                </button>
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dr. Ayesha Sen"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@hospital.internal"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91-98200-XXXXX"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Assigned Role *
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden bg-white"
                >
                  <option value={UserRole.HOSPITAL_ADMIN}>HOSPITAL_ADMIN (Hospital Operations & Triage)</option>
                  <option value={UserRole.DOCTOR}>DOCTOR (Clinical ED Evaluation & Handover Sign-off)</option>
                  <option value={UserRole.PARAMEDIC}>PARAMEDIC (Ambulance Lead & Handover Initiator)</option>
                  <option value={UserRole.AMBULANCE_DRIVER}>AMBULANCE_DRIVER (Emergency Navigation & Transport)</option>
                  <option value={UserRole.DISPATCHER}>DISPATCHER (CAD Incident Coordinator)</option>
                </select>
              </div>

              {(role === UserRole.HOSPITAL_ADMIN || role === UserRole.DOCTOR) && (
                <div>
                  <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Associated Hospital Facility *
                  </label>
                  <select
                    value={hospitalId}
                    onChange={(e) => setHospitalId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden bg-white"
                  >
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(role === UserRole.PARAMEDIC || role === UserRole.AMBULANCE_DRIVER) && (
                <div>
                  <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Associated Ambulance Unit *
                  </label>
                  <select
                    value={ambulanceId}
                    onChange={(e) => setAmbulanceId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden bg-white"
                  >
                    {ambulances.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.callSign} ({a.registrationNumber}) [{a.status}]
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Supabase User UUID (Optional Link)
                </label>
                <input
                  type="text"
                  value={supabaseId}
                  onChange={(e) => setSupabaseId(e.target.value)}
                  placeholder="auth.users sub UUID (optional at creation time)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
                <p className="text-3xs text-slate-400 mt-1">
                  If left empty, identity linking can be finalized via POST /api/v1/auth/users/link upon initial login.
                </p>
              </div>

              {actionError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {actionError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 shadow-xs"
                >
                  {isSubmitting ? 'Provisioning...' : 'Provision Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Link Staff Supabase Identity Modal */}
      {isLinkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Link2 className="w-4 h-4 text-amber-600" />
                <span>Link Staff Supabase Identity</span>
              </h3>
              <button
                onClick={() => setIsLinkModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleLinkSubmit} className="p-6 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <span className="text-2xs font-semibold text-slate-500 uppercase tracking-wider">
                  Fill Demo Preset:
                </span>
                <button
                  type="button"
                  onClick={handleFillLinkHospitalAdmin}
                  className="px-2 py-1 rounded-md text-2xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                >
                  Dr. Ayesha Sen
                </button>
                <button
                  type="button"
                  onClick={handleFillLinkParamedic}
                  className="px-2 py-1 rounded-md text-2xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
                >
                  Paramedic Vikram
                </button>
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  PostgreSQL User ID *
                </label>
                <input
                  type="text"
                  required
                  value={linkUserId}
                  onChange={(e) => setLinkUserId(e.target.value)}
                  placeholder="e.g. 08ceed0a-1526-4dbf-b483-25b08c006542"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Supabase Auth UID (sub claim) *
                </label>
                <input
                  type="text"
                  required
                  value={linkSupabaseId}
                  onChange={(e) => setLinkSupabaseId(e.target.value)}
                  placeholder="e.g. 3d3f247f-3065-4733-b66c-341328fcfce7"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Staff Email (Optional Check)
                  </label>
                  <input
                    type="email"
                    value={linkStaffEmail}
                    onChange={(e) => setLinkStaffEmail(e.target.value)}
                    placeholder="staff@raah-demo.internal"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Expected Role (Optional Check)
                  </label>
                  <input
                    type="text"
                    value={linkStaffRole}
                    onChange={(e) => setLinkStaffRole(e.target.value)}
                    placeholder="HOSPITAL_ADMIN / PARAMEDIC"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {linkValidationError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {linkValidationError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLinkModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLinking}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 shadow-xs"
                >
                  {isLinking ? 'Linking...' : 'Confirm & Link Identity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
