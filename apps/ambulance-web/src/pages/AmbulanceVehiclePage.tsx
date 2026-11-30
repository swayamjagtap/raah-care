import React, { useState, useEffect } from 'react';
import { useAuth } from '@raah/auth';
import { ambulancesApi } from '@raah/api-client';
import type { Ambulance, AmbulanceStatus } from '@raah/shared-types';
import {
  Truck,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Activity,
  Layers,
  Wrench,
  UserCheck,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';

export const ALLOWED_AMBULANCE_TRANSITIONS: Record<AmbulanceStatus, AmbulanceStatus[]> = {
  AVAILABLE: ['ASSIGNED', 'OUT_OF_SERVICE'],
  ASSIGNED: ['EN_ROUTE', 'AVAILABLE', 'OUT_OF_SERVICE'],
  EN_ROUTE: ['AT_SCENE', 'AVAILABLE', 'OUT_OF_SERVICE'],
  AT_SCENE: ['PATIENT_ONBOARD', 'AVAILABLE', 'OUT_OF_SERVICE'],
  PATIENT_ONBOARD: ['TRANSPORTING', 'OUT_OF_SERVICE'],
  TRANSPORTING: ['AVAILABLE', 'OUT_OF_SERVICE'],
  OUT_OF_SERVICE: ['AVAILABLE'],
};

export const ALL_AMBULANCE_STATUSES: AmbulanceStatus[] = [
  'AVAILABLE',
  'ASSIGNED',
  'EN_ROUTE',
  'AT_SCENE',
  'PATIENT_ONBOARD',
  'TRANSPORTING',
  'OUT_OF_SERVICE',
];

export const AmbulanceVehiclePage: React.FC = () => {
  const { profile } = useAuth();
  const [ambulance, setAmbulance] = useState<Ambulance | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchAmbulance = async () => {
    try {
      setLoading(true);
      setError(null);
      if (profile?.ambulanceId) {
        const amb = await ambulancesApi.getById(profile.ambulanceId);
        setAmbulance(amb);
      } else {
        // Fallback: fetch list to see if any unit is accessible
        const res = await ambulancesApi.getAll({ limit: '1' });
        if (res.data && res.data.length > 0) {
          setAmbulance(res.data[0]);
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load vehicle telemetry and status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAmbulance();
  }, [profile?.ambulanceId]);

  const handleStatusChange = async (newStatus: AmbulanceStatus) => {
    if (!ambulance) return;
    try {
      setUpdating(true);
      setError(null);
      setSuccessMsg(null);
      const updated = await ambulancesApi.updateStatus(ambulance.id, newStatus);
      setAmbulance(updated);
      setSuccessMsg(`Vehicle operational status successfully updated to ${newStatus.replace(/_/g, ' ')}`);
    } catch (err: any) {
      setError(err?.message || 'Failed to update vehicle status');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status: AmbulanceStatus) => {
    switch (status) {
      case 'AVAILABLE':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'ASSIGNED':
      case 'EN_ROUTE':
      case 'AT_SCENE':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'PATIENT_ONBOARD':
      case 'TRANSPORTING':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'OUT_OF_SERVICE':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const equipmentList = [
    { name: 'Defibrillator / Monitor (AED/Manual)', status: 'OPERATIONAL' },
    { name: 'Portable Transport Ventilator', status: 'OPERATIONAL' },
    { name: 'Electric Suction Unit', status: 'OPERATIONAL' },
    { name: 'Fixed & Portable Oxygen Cylinders (2000L)', status: 'FULL / 180 BAR' },
    { name: 'Advanced Life Support (ALS) Drug Kit', status: 'SEALED & VERIFIED' },
    { name: 'Spinal Immobilization & Splint Set', status: 'READY' },
    { name: 'Telemetry Transceiver & GPS Beacon', status: 'ONLINE (LTE/SAT)' },
  ];

  const allowedNext = ambulance ? ALLOWED_AMBULANCE_TRANSITIONS[ambulance.status] ?? [] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Truck className="h-6 w-6 text-blue-600" />
            Vehicle Status &amp; Readiness
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Telemetry, equipment checklist, and operational readiness for emergency response.
          </p>
        </div>
        <button
          onClick={fetchAmbulance}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-slate-400">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent mb-3" />
          <p className="text-sm">Connecting to vehicle telemetry...</p>
        </div>
      ) : !ambulance ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No Vehicle Assigned</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            Your crew profile is not currently mapped to an active emergency vehicle unit.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Vehicle Spec Card */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                    <Truck className="h-7 w-7" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{ambulance.callSign || 'Ambulance Unit'}</h2>
                    <p className="text-xs font-mono text-slate-500">{ambulance.registrationNumber || ambulance.id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 text-xs font-bold rounded-full border ${getStatusColor(ambulance.status)}`}>
                    {ambulance.status.replace(/_/g, ' ')}
                  </span>
                  <span className="px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-700 rounded-full border border-slate-200">
                    {ambulance.type || 'ALS'}
                  </span>
                </div>
              </div>

              {/* Status Controller with State Machine Enforced Rules */}
              <div className="pt-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Operational State Controls
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Transitions are validated against the CAD state machine to preserve fleet safety.
                    </p>
                  </div>
                  <span className="text-xs font-mono bg-slate-100 px-2.5 py-1 rounded text-slate-700 self-start sm:self-auto">
                    Current: <strong>{ambulance.status.replace(/_/g, ' ')}</strong>
                  </span>
                </div>

                {/* Direct Actionable Next Transitions */}
                <div>
                  <span className="text-xs font-bold text-slate-700 block mb-2">
                    Legitimate Next Actions ({allowedNext.length}):
                  </span>
                  {allowedNext.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No further forward transitions available.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2.5">
                      {allowedNext.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(st)}
                          disabled={updating}
                          className="px-3.5 py-2 text-xs font-bold rounded-lg border border-blue-600 bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                          <span>{st.replace(/_/g, ' ')}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* State Transition Matrix (Shows valid, current, and disabled states) */}
                <div className="pt-2">
                  <span className="text-xs font-semibold text-slate-500 block mb-2">
                    Lifecycle Status Reference:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ALL_AMBULANCE_STATUSES.map((st) => {
                      const isCurrent = ambulance.status === st;
                      const isAllowed = allowedNext.includes(st);

                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => isAllowed && handleStatusChange(st)}
                          disabled={updating || isCurrent || !isAllowed}
                          title={
                            isCurrent
                              ? 'Active Status'
                              : isAllowed
                              ? `Click to transition to ${st}`
                              : `Disabled: Invalid transition from ${ambulance.status}. Must proceed via CAD mission dispatch or normal lifecycle.`
                          }
                          className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-all ${
                            isCurrent
                              ? 'bg-blue-100 text-blue-900 border-blue-300 font-bold cursor-default'
                              : isAllowed
                              ? 'bg-white text-blue-700 border-blue-300 hover:bg-blue-50 font-semibold shadow-2xs'
                              : 'bg-slate-50 text-slate-400 border-slate-200 opacity-40 cursor-not-allowed'
                          }`}
                        >
                          {st.replace(/_/g, ' ')}
                          {isCurrent && ' (Current)'}
                          {!isCurrent && !isAllowed && ' (Unavailable)'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* State Machine Operational Guidance */}
                <div className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-slate-600 space-y-1 mt-2">
                  {ambulance.status === 'AVAILABLE' && (
                    <p>
                      &bull; <strong>Unit Standby:</strong> Vehicle is ready for incoming CAD dispatch. To take unit offline for maintenance, fuel, or crew shift transition, switch to <em>OUT OF SERVICE</em>. Incoming dispatches transition vehicle to <em>ASSIGNED</em> automatically.
                    </p>
                  )}
                  {ambulance.status === 'PATIENT_ONBOARD' && (
                    <p>
                      &bull; <strong>Patient Secured:</strong> Emergency patient is onboard the vehicle. Valid transitions: advance to <em>TRANSPORTING</em> to begin transit to the destination hospital, or take <em>OUT OF SERVICE</em> in case of mechanical breakdown.
                    </p>
                  )}
                  {ambulance.status === 'TRANSPORTING' && (
                    <p>
                      &bull; <strong>In Transit to Hospital:</strong> Patient transport is in progress. Once hospital ED handover is complete, mark <em>AVAILABLE</em> to return the unit to active readiness.
                    </p>
                  )}
                  {ambulance.status === 'OUT_OF_SERVICE' && (
                    <p>
                      &bull; <strong>Vehicle Offline:</strong> Unit is out of service. When vehicle maintenance and inventory restock are verified, mark <em>AVAILABLE</em> to re-enter service rotation.
                    </p>
                  )}
                  {(ambulance.status === 'ASSIGNED' || ambulance.status === 'EN_ROUTE' || ambulance.status === 'AT_SCENE') && (
                    <p>
                      &bull; <strong>Active CAD Mission:</strong> Active emergency dispatch is underway. Mission milestones and turn-by-turn routing can also be managed on the <a href="/missions" className="text-blue-600 underline font-semibold">Missions Page</a>.
                    </p>
                  )}
                </div>
              </div>

              {/* Specs & Hardware */}
              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div className="bg-slate-50 rounded-lg p-3">
                  <Radio className="h-4 w-4 text-blue-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-500 block">Telemetry</span>
                  <span className="text-sm font-semibold text-slate-800">4G / GPS Live</span>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <Activity className="h-4 w-4 text-emerald-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-500 block">Monitor Link</span>
                  <span className="text-sm font-semibold text-slate-800">Paired</span>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <Layers className="h-4 w-4 text-purple-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-500 block">Capacity</span>
                  <span className="text-sm font-semibold text-slate-800">1 Patient + Crew</span>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <Wrench className="h-4 w-4 text-amber-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-500 block">Inspection</span>
                  <span className="text-sm font-semibold text-emerald-700">Certified</span>
                </div>
              </div>
            </div>

            {/* Checklist */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                Mandatory ALS Equipment Checklist
              </h3>
              <div className="divide-y divide-slate-100">
                {equipmentList.map((eq, i) => (
                  <div key={i} className="py-2.5 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      <span className="text-slate-800 font-medium">{eq.name}</span>
                    </div>
                    <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                      {eq.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Assigned Crew & Base Station Card */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-blue-600" />
                Crew On Duty
              </h3>
              <div className="space-y-3">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-blue-600">Lead Paramedic</span>
                    <span className="text-xs bg-emerald-100 text-emerald-800 font-medium px-2 py-0.5 rounded">Active</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-1">{profile?.name || 'Paramedic Vikram Rao'}</p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{profile?.email || 'paramedic.lead@raah-demo.internal'}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-slate-600">Ambulance Pilot / Driver</span>
                    <span className="text-xs bg-emerald-100 text-emerald-800 font-medium px-2 py-0.5 rounded">Active</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-1">Crew Pilot (Emergency Operations)</p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">Heavy ALS Driver License Verified</p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900">Base Station</h4>
              <p className="text-sm font-semibold text-slate-900 mt-1">RAAH Demonstration Hospital Hub</p>
              <p className="text-xs text-slate-600 mt-0.5">MH-MUM-TEST-001 &bull; Mumbai Sector 1</p>
              <p className="text-xs text-slate-500 mt-3 border-t border-blue-200/50 pt-2">
                Emergency Dispatch Line: +91 22 2555 0199
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
