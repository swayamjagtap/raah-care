import React from 'react';
import { useAuth } from '@raah/auth';
import {
  Users,
  Building2,
  Stethoscope,
  PhoneCall,
  Clock,
  BadgeCheck,
} from 'lucide-react';

export const HospitalStaffPage: React.FC = () => {
  const { profile } = useAuth();

  const clinicalStaff = [
    {
      name: profile?.name || 'Dr. Ayesha Sen',
      email: profile?.email || 'hospital.admin@raah-demo.internal',
      role: 'Hospital Administrator & Senior ED Consultant',
      department: 'Emergency & Trauma Administration',
      status: 'ON_DUTY',
      shift: 'Day Shift (08:00 - 20:00)',
      extension: 'Ext. 401',
      badge: 'ADMIN-VERIFIED',
    },
    {
      name: 'Dr. Rajesh Deshmukh',
      email: 'r.deshmukh@raah-demo.internal',
      role: 'Attending Trauma Surgeon',
      department: 'Trauma & Critical Surgery',
      status: 'ON_DUTY',
      shift: 'Trauma Call (24 Hours)',
      extension: 'Ext. 402',
      badge: 'BOARD-CERTIFIED',
    },
    {
      name: 'Dr. Priyanka Mehra',
      email: 'p.mehra@raah-demo.internal',
      role: 'Emergency Medicine Specialist',
      department: 'Emergency Department',
      status: 'ON_DUTY',
      shift: 'Day Shift (08:00 - 18:00)',
      extension: 'Ext. 403',
      badge: 'BOARD-CERTIFIED',
    },
    {
      name: 'Nurse Superintendent Kavita Nair',
      email: 'k.nair@raah-demo.internal',
      role: 'Charge Nurse / Triage Lead',
      department: 'ED Triage & Resuscitation',
      status: 'ON_DUTY',
      shift: 'Shift Lead (07:00 - 19:00)',
      extension: 'Ext. 405',
      badge: 'TRIAGE-LEAD',
    },
    {
      name: 'Dr. Rohan Kulkarni',
      email: 'r.kulkarni@raah-demo.internal',
      role: 'Critical Care Fellow',
      department: 'Intensive Care Unit (ICU)',
      status: 'STANDBY',
      shift: 'On-Call ICU (20:00 - 08:00)',
      extension: 'Ext. 410',
      badge: 'FELLOW',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="h-6 w-6 text-emerald-600" />
            Clinical Staff &amp; Emergency Roster
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Active Emergency Department physicians, trauma surgeons, and triage clinical crew on shift.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            ED Roster Active &bull; 4 Clinicians On Duty
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {clinicalStaff.map((staff, i) => (
          <div
            key={i}
            className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
                    <Stethoscope className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-tight">{staff.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{staff.role}</p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    staff.status === 'ON_DUTY'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {staff.status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="py-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span className="text-slate-400">Department:</span>
                  <span className="font-medium text-slate-800">{staff.department}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span className="text-slate-400">Current Shift:</span>
                  <span className="font-medium text-slate-800 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-slate-400" />
                    {staff.shift}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span className="text-slate-400">Hospital Ext:</span>
                  <span className="font-mono font-semibold text-slate-800 flex items-center gap-1">
                    <PhoneCall className="h-3 w-3 text-emerald-600" />
                    {staff.extension}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1 text-emerald-700 font-medium">
                <BadgeCheck className="h-3.5 w-3.5" />
                {staff.badge}
              </span>
              <span className="font-mono text-[11px]">{staff.email}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-5 flex items-start gap-4">
        <Building2 className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 space-y-1">
          <p className="font-bold text-slate-900 text-sm">Emergency Department Operating Protocol</p>
          <p>
            Emergency Department clinical staff credentials and shift handovers are monitored live by the RAAH National Emergency Care Grid. All patient admissions signed off through this terminal are logged directly into the immutable hospital audit trail.
          </p>
        </div>
      </div>
    </div>
  );
};
