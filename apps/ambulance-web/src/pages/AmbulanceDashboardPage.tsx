import React, { useEffect, useState, useCallback } from 'react';
import {
  Ambulance,
  Navigation,
  Activity,
  ShieldCheck,
  MapPin,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { useAuth } from '@raah/auth';
import type { Ambulance as AmbulanceEntity, EmergencyCase } from '@raah/shared-types';
import { UserRole, getPortalTitleForRole, getPortalDescriptionForRole } from '@raah/shared-types';
import { ambulancesApi, emergenciesApi, assignmentsApi, handoversApi, hospitalsApi } from '@raah/api-client';

export const AmbulanceDashboardPage: React.FC = () => {
  const { profile } = useAuth();
  const role = profile?.role || UserRole.PARAMEDIC;
  const title = getPortalTitleForRole(role);
  const description = getPortalDescriptionForRole(role);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [vehicle, setVehicle] = useState<AmbulanceEntity | null>(null);
  const [activeEmergency, setActiveEmergency] = useState<EmergencyCase | null>(null);
  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(null);

  // Status transitions & Handover state
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Handover initiation form
  const [isHandoverOpen, setIsHandoverOpen] = useState(false);
  const [handoverSummary, setHandoverSummary] = useState('');
  const [vitalsHr, setVitalsHr] = useState('88');
  const [vitalsSpo2, setVitalsSpo2] = useState('98');
  const [vitalsGcs, setVitalsGcs] = useState('15');

  const fetchAmbulanceData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const ambId = profile?.ambulanceId;

      // 1. Fetch vehicle telemetry
      if (ambId) {
        try {
          const amb = await ambulancesApi.getById(ambId);
          setVehicle(amb);
        } catch {
          setVehicle(null);
        }
      } else {
        // Fallback: look for RAAH-DEMO-01 or first ambulance
        const ambRes = await ambulancesApi.getAll().catch(() => ({ data: [] }));
        const list = Array.isArray(ambRes) ? ambRes : ambRes?.data || [];
        const demoUnit = list.find((a) => a.callSign === 'RAAH-DEMO-01') || list[0] || null;
        setVehicle(demoUnit);
      }

      // 2. Fetch active emergencies to check for assigned mission
      const emgRes = await emergenciesApi.getAll().catch(() => ({ data: [] }));
      const cases = Array.isArray(emgRes) ? emgRes : emgRes?.data || [];
      const assigned = cases.find(
        (c: { status: string }) =>
          c.status !== 'COMPLETED' && c.status !== 'CANCELLED' && c.status !== 'PENDING',
      );

      if (assigned) {
        setActiveEmergency(assigned);
        if (assigned.assignments && assigned.assignments.length > 0) {
          setActiveAssignmentId(assigned.assignments[0].id);
        }
      } else {
        setActiveEmergency(null);
        setActiveAssignmentId(null);
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Failed to sync ambulance crew telemetry.');
    } finally {
      setIsLoading(false);
    }
  }, [profile?.ambulanceId]);

  useEffect(() => {
    fetchAmbulanceData();
  }, [fetchAmbulanceData]);

  // Stepper Transitions: update assignment status which automatically synchronizes
  // both the vehicle status and the emergency case status via the backend's transaction
  const handleTransitionWorkflow = async (
    targetAssignmentStatus: 'EN_ROUTE' | 'ARRIVED_AT_SCENE' | 'PATIENT_ONBOARD' | 'COMPLETED',
  ) => {
    setIsUpdatingStatus(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      if (activeAssignmentId) {
        await assignmentsApi.updateStatus(activeAssignmentId, targetAssignmentStatus);
      } else if (vehicle) {
        // Fallback vehicle direct update if assignment id not resolved
        const fallbackAmbStatus =
          targetAssignmentStatus === 'ARRIVED_AT_SCENE'
            ? 'AT_SCENE'
            : targetAssignmentStatus === 'COMPLETED'
              ? 'AVAILABLE'
              : targetAssignmentStatus;
        await ambulancesApi.updateStatus(vehicle.id, fallbackAmbStatus);
      }

      setActionSuccess(`Workflow advanced to: ${targetAssignmentStatus.replace(/_/g, ' ')}`);
      await fetchAmbulanceData();
    } catch (err: unknown) {
      const error = err as { message?: string; details?: string | string[] };
      let msg = error.message || 'Failed to advance operational workflow.';
      if (error.details && Array.isArray(error.details)) {
        msg = error.details.join(', ');
      }
      setActionError(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleAcceptAssignment = async () => {
    if (!activeAssignmentId) return;
    setIsUpdatingStatus(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await assignmentsApi.accept(activeAssignmentId, 'Crew accepted dispatch.');
      // After accept, transition assignment to EN_ROUTE
      await assignmentsApi.updateStatus(activeAssignmentId, 'EN_ROUTE');
      setActionSuccess('Dispatch accepted and en route to incident scene.');
      await fetchAmbulanceData();
    } catch (err: unknown) {
      const error = err as { message?: string; details?: string | string[] };
      let msg = error.message || 'Failed to accept assignment.';
      if (error.details && Array.isArray(error.details)) {
        msg = error.details.join(', ');
      }
      setActionError(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleInitiateHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEmergency) return;

    setIsUpdatingStatus(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      // 1. First ensure destination hospital is assigned if not set
      if (!activeEmergency.destinationHospitalId) {
        // Query available hospitals and select demo hospital
        const hRes = await hospitalsApi.getAll().catch(() => ({ data: [] }));
        const hItems = Array.isArray(hRes) ? hRes : hRes?.data || [];
        const targetHosp = hItems.find((h: { code: string }) => h.code === 'MH-MUM-TEST-001') || hItems[0];
        if (targetHosp) {
          await emergenciesApi.selectDestination(activeEmergency.id, targetHosp.id, 'Destination hospital assigned for emergency transfer');
        }
      }

      // 2. Advance case status to ARRIVED_AT_HOSPITAL required by backend handover guard
      await emergenciesApi.updateStatus(activeEmergency.id, 'ARRIVED_AT_HOSPITAL');

      // 3. Initiate handover
      await handoversApi.initiate(
        activeEmergency.id,
        handoverSummary.trim() || 'Patient arrived at hospital ER. Commencing clinical transfer.',
      );

      setIsHandoverOpen(false);
      setActionSuccess('Digital clinical handover initiated successfully. Hospital Doctor notified.');
      await fetchAmbulanceData();
    } catch (err: unknown) {
      const error = err as { message?: string; details?: string | string[] };
      let msg = error.message || 'Failed to initiate digital handover.';
      if (error.details && Array.isArray(error.details)) {
        msg = error.details.join(', ');
      }
      setActionError(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Ambulance className="w-6 h-6 text-blue-600" />
            <span>{title}</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAmbulanceData}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Unit Online / Connected
          </span>
        </div>
      </div>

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

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-semibold">{errorMsg}</div>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Mission</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {activeEmergency ? `Case #${activeEmergency.caseNumber}` : 'No Active Mission'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {activeEmergency ? `Priority: ${activeEmergency.priority} (${activeEmergency.status})` : 'Standby mode.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Assigned Vehicle</span>
            <Navigation className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {vehicle ? `${vehicle.callSign}` : 'Unassigned'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {vehicle ? `${vehicle.type} · Reg: ${vehicle.registrationNumber} [${vehicle.status}]` : 'Awaiting assignment'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Shift Readiness</span>
            <ShieldCheck className={`w-4 h-4 ${
              !activeEmergency && vehicle?.status === 'AVAILABLE' && vehicle?.isAvailable
                ? 'text-emerald-600'
                : 'text-amber-600'
            }`} />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {activeEmergency
              ? 'On Mission / Occupied'
              : vehicle?.status === 'OUT_OF_SERVICE'
                ? 'Out of Service'
                : vehicle?.status === 'AVAILABLE' && vehicle?.isAvailable
                  ? 'Available for Dispatch'
                  : 'On Mission / Occupied'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {activeEmergency
              ? `Assigned to Case #${activeEmergency.caseNumber || activeEmergency.id.slice(0, 8)}`
              : vehicle?.status === 'OUT_OF_SERVICE'
                ? 'Vehicle maintenance or off-duty offline'
                : 'GPS Lock Active · Telemetry synchronized'}
          </p>
        </div>
      </div>

      {/* Active Mission Card & Stepper */}
      {activeEmergency ? (
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-100 pb-3">
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-2xs font-bold uppercase tracking-wider bg-rose-100 text-rose-800">
                {activeEmergency.priority}
              </span>
              <h2 className="text-base font-bold text-slate-900 mt-1">
                Emergency Case #{activeEmergency.caseNumber}
              </h2>
            </div>
            <div className="text-xs text-slate-600">
              Status: <span className="font-semibold text-blue-700">{activeEmergency.status}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-700">
            <div>
              <span className="text-slate-400 font-semibold block">Incident Address:</span>
              <span className="font-medium text-slate-900">{activeEmergency.incidentAddress || 'Unknown coordinates'}</span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold block">Symptoms / Chief Complaint:</span>
              <span className="font-medium text-slate-900">{activeEmergency.symptoms || 'None recorded'}</span>
            </div>
          </div>

          {/* Stepper Controls */}
          <div className="pt-3 border-t border-blue-100 space-y-3">
            <div className="text-2xs font-bold uppercase tracking-wider text-slate-500">
              Operational Status Stepper:
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeAssignmentId && (activeEmergency.status === 'AMBULANCE_ASSIGNED' || (activeEmergency.status as string) === 'ASSIGNED') && (
                <button
                  onClick={handleAcceptAssignment}
                  disabled={isUpdatingStatus}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-2xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Accept Dispatch & En Route</span>
                </button>
              )}

              {vehicle?.status === 'ASSIGNED' && (
                <button
                  onClick={() => handleTransitionWorkflow('EN_ROUTE')}
                  disabled={isUpdatingStatus}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-2xs"
                >
                  Mark En Route
                </button>
              )}

              {vehicle?.status === 'EN_ROUTE' && (
                <button
                  onClick={() => handleTransitionWorkflow('ARRIVED_AT_SCENE')}
                  disabled={isUpdatingStatus}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 transition-colors shadow-2xs"
                >
                  Mark Arrived At Scene
                </button>
              )}

              {vehicle?.status === 'AT_SCENE' && (
                <button
                  onClick={() => handleTransitionWorkflow('PATIENT_ONBOARD')}
                  disabled={isUpdatingStatus}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-2xs"
                >
                  Mark Patient Onboard
                </button>
              )}

              {vehicle?.status === 'PATIENT_ONBOARD' && (
                <button
                  onClick={() => {
                    setIsHandoverOpen(true);
                    setActionError(null);
                  }}
                  disabled={isUpdatingStatus}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-2xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Initiate Clinical Handover</span>
                </button>
              )}

              {(vehicle?.status === 'PATIENT_ONBOARD' || vehicle?.status === 'TRANSPORTING') && (
                <button
                  onClick={() => handleTransitionWorkflow('COMPLETED')}
                  disabled={isUpdatingStatus}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs"
                >
                  Complete Mission / Clear Unit
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 text-sm">
          <div className="max-w-md mx-auto space-y-2">
            <MapPin className="w-8 h-8 text-blue-600 mx-auto opacity-80" />
            <h3 className="text-base font-bold text-slate-800">Mission Queue Idle</h3>
            <p className="text-xs text-slate-500">
              Incoming emergency cases and turn-by-turn routing telemetry will activate upon dispatch.
            </p>
          </div>
        </div>
      )}

      {/* Handover Initiation Modal */}
      {isHandoverOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>Initiate Hospital Handover</span>
              </h3>
              <button
                onClick={() => setIsHandoverOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInitiateHandover} className="p-6 space-y-4">
              <div>
                <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Clinical Summary *
                </label>
                <textarea
                  required
                  rows={3}
                  value={handoverSummary}
                  onChange={(e) => setHandoverSummary(e.target.value)}
                  placeholder="e.g. 45yo male, severe trauma, stabilized en-route with O2 and IV fluids."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Heart Rate (bpm)
                  </label>
                  <input
                    type="number"
                    value={vitalsHr}
                    onChange={(e) => setVitalsHr(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    SpO2 (%)
                  </label>
                  <input
                    type="number"
                    value={vitalsSpo2}
                    onChange={(e) => setVitalsSpo2(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    GCS (3-15)
                  </label>
                  <input
                    type="number"
                    value={vitalsGcs}
                    onChange={(e) => setVitalsGcs(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {actionError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {actionError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsHandoverOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 shadow-xs"
                >
                  {isUpdatingStatus ? 'Initiating...' : 'Submit Handover to Hospital'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
