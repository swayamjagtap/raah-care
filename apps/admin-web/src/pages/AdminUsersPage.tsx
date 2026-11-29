import React from 'react';
import {
  Users,
  Shield,
  Info,
  KeyRound,
} from 'lucide-react';
import { UserRole, getRoleDisplayName } from '@raah/shared-types';

export const AdminUsersPage: React.FC = () => {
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
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Provisioning API v1</span>
          </span>
        </div>
      </div>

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
    </div>
  );
};
