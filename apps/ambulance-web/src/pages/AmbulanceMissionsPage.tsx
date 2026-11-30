import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  AlertCircle,
  Clock,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@raah/auth';
import type { EmergencyCase } from '@raah/shared-types';
import { emergenciesApi, assignmentsApi } from '@raah/api-client';

export const AmbulanceMissionsPage: React.FC = () => {
  const { profile } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeEmergency, setActiveEmergency] = useState<EmergencyCase | null>(null);
  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchMissions = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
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
      setErrorMsg(error.message || 'Failed to sync ambulance mission dispatch records.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMissions();
  }, [fetchMissions]);

  const handleTransitionWorkflow = async (
    targetAssignmentStatus: 'EN_ROUTE' | 'ARRIVED_AT_SCENE' | 'PATIENT_ONBOARD' | 'COMPLETED',
  ) => {
    setIsUpdatingStatus(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      if (activeAssignmentId) {
        await assignmentsApi.updateStatus(activeAssignmentId, targetAssignmentStatus);
      }
      setActionSuccess(`Workflow updated to: ${targetAssignmentStatus.replace(/_/g, ' ')}`);
      await fetchMissions();
    } catch (err: unknown) {
      const error = err as { message?: string };
      setActionError(error.message || `Failed to update status to ${targetAssignmentStatus}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-6 h-6 text-blue-600" />
            <span>Emergency Missions &amp; Dispatches</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Active CAD emergency dispatches, incident priority, and operational crew workflow transitions{profile?.name ? ` • Assigned: ${profile.name}` : ''}.
          </p>
        </div>
        <button
          onClick={fetchMissions}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
          <span>Refresh Feed</span>
        </button>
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

      {isLoading ? (
        <div className="p-12 text-center text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-3 text-blue-600" />
          <p className="text-sm">Synchronizing mission records with CAD server...</p>
        </div>
      ) : activeEmergency ? (
        <div className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <div>
                <div className="font-bold text-slate-900 text-lg">
                  Case #{activeEmergency.caseNumber || activeEmergency.id.slice(0, 8)}
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Reported: {new Date(activeEmergency.createdAt).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                Priority: {activeEmergency.priority}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                Status: {activeEmergency.status.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2">
              <span className="text-2xs font-bold uppercase tracking-wider text-slate-500">
                Incident Location &amp; Scene Details
              </span>
              <div className="flex items-start gap-2 text-xs text-slate-800 font-medium">
                <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{activeEmergency.incidentAddress || 'Address coordinates provided by CAD'}</span>
              </div>
              <div className="text-2xs font-mono text-slate-400 pl-6">
                Coordinates: {activeEmergency.incidentLatitude?.toFixed(4)}, {activeEmergency.incidentLongitude?.toFixed(4)}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2">
              <span className="text-2xs font-bold uppercase tracking-wider text-slate-500">
                Patient &amp; Clinical Symptoms
              </span>
              <div className="text-xs text-slate-800">
                <strong>Symptoms:</strong> {activeEmergency.symptoms || 'Emergency transport requested'}
              </div>
              {activeEmergency.currentCondition && (
                <div className="text-xs text-slate-700">
                  <strong>Condition:</strong> {activeEmergency.currentCondition}
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <span className="text-2xs font-bold uppercase tracking-wider text-slate-500 block mb-3">
              Operational Stepper &amp; Status Transitions
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isUpdatingStatus || activeEmergency.status === 'AMBULANCE_EN_ROUTE'}
                onClick={() => handleTransitionWorkflow('EN_ROUTE')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition shadow-2xs flex items-center gap-1.5"
              >
                <span>1. En Route to Scene</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={isUpdatingStatus || activeEmergency.status === 'ARRIVED_AT_SCENE'}
                onClick={() => handleTransitionWorkflow('ARRIVED_AT_SCENE')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 transition shadow-2xs flex items-center gap-1.5"
              >
                <span>2. Arrived at Scene</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={isUpdatingStatus || activeEmergency.status === 'PATIENT_ONBOARD'}
                onClick={() => handleTransitionWorkflow('PATIENT_ONBOARD')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition shadow-2xs flex items-center gap-1.5"
              >
                <span>3. Patient Onboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Activity className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">No Active Missions Dispatched</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Your ambulance unit is currently in <strong>AVAILABLE</strong> standby. Emergency CAD dispatches assigned to your callsign will stream here in real time.
          </p>
        </div>
      )}
    </div>
  );
};
