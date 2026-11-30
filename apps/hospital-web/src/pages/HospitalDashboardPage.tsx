import React, { useEffect, useState, useCallback } from 'react';
import {
  Building2,
  Bed,
  Activity,
  ShieldCheck,
  HeartPulse,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  FileCheck2,
} from 'lucide-react';
import { useAuth } from '@raah/auth';
import type { HospitalResource, HandoverRecord } from '@raah/shared-types';
import { UserRole, getPortalTitleForRole, getPortalDescriptionForRole } from '@raah/shared-types';
import { hospitalsApi, handoversApi, emergenciesApi } from '@raah/api-client';

export const HospitalDashboardPage: React.FC = () => {
  const { profile } = useAuth();
  const role = profile?.role || UserRole.DOCTOR;
  const title = getPortalTitleForRole(role);
  const description = getPortalDescriptionForRole(role);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resources, setResources] = useState<HospitalResource[]>([]);
  const [activeHandovers, setActiveHandovers] = useState<HandoverRecord[]>([]);

  // Completion modal state
  const [selectedHandover, setSelectedHandover] = useState<HandoverRecord | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const hospitalId = profile?.hospitalId;

      // 1. Fetch live resources if affiliated with a hospital, or default demo
      if (hospitalId) {
        try {
          const resList = await hospitalsApi.getResources(hospitalId);
          setResources(Array.isArray(resList) ? resList : []);
        } catch {
          setResources([]);
        }
      } else {
        // Fallback: check all hospitals for demo facility
        const hRes = await hospitalsApi.getAll().catch(() => ({ data: [] }));
        const hItems = Array.isArray(hRes) ? hRes : hRes?.data || [];
        const demoHosp = hItems.find((h) => h.code === 'MH-MUM-TEST-001') || hItems[0];
        if (demoHosp) {
          const resList = await hospitalsApi.getResources(demoHosp.id).catch(() => []);
          setResources(Array.isArray(resList) ? resList : []);
        }
      }

      // 2. Fetch active emergencies to check for initiated handovers
      const emgRes = await emergenciesApi.getAll().catch(() => ({ data: [] }));
      const cases = Array.isArray(emgRes) ? emgRes : emgRes?.data || [];

      // Check active handovers for inbound cases
      const handoverPromises = cases.map(async (c: { id: string }) => {
        try {
          const h = await handoversApi.getActiveForCase(c.id);
          return h && h.status === 'INITIATED' ? h : null;
        } catch {
          return null;
        }
      });

      const resolved = await Promise.all(handoverPromises);
      const active = resolved.filter((h): h is HandoverRecord => h !== null);
      setActiveHandovers(active);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Failed to synchronize live hospital triage telemetry.');
    } finally {
      setIsLoading(false);
    }
  }, [profile?.hospitalId]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleSignOffHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHandover) return;

    setIsCompleting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await handoversApi.complete(selectedHandover.id, completionNotes.trim() || undefined);
      setActionSuccess(`Handover for Case #${selectedHandover.case?.caseNumber || selectedHandover.caseId} completed and admitted.`);
      setSelectedHandover(null);
      setCompletionNotes('');
      await fetchDashboardData();
    } catch (err: unknown) {
      const error = err as { message?: string; details?: string | string[] };
      let msg = error.message || 'Failed to complete clinical handover.';
      if (error.details && Array.isArray(error.details)) {
        msg = error.details.join(', ');
      }
      setActionError(msg);
    } finally {
      setIsCompleting(false);
    }
  };

  const erBeds = resources.find((r) => r.type === 'EMERGENCY_BEDS');
  const icuBeds = resources.find((r) => r.type === 'ICU');
  const oxygen = resources.find((r) => r.type === 'OXYGEN');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-emerald-600" />
            <span>{title}</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Facility Open / Receiving Emergencies
          </span>
        </div>
      </div>

      {actionSuccess && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-semibold">{actionSuccess}</div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-semibold">{errorMsg}</div>
        </div>
      )}

      {/* Live Capacity Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Inbound Transit</span>
            <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {activeHandovers.length} Active Handovers
          </div>
          <p className="text-xs text-slate-500 mt-1">Digital trauma pre-alerts currently streaming.</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">ICU / Trauma Beds</span>
            <Bed className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {icuBeds ? `${icuBeds.availableQuantity} Available / ${icuBeds.quantity} Total` : 'Capacity Online'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {erBeds ? `ER Beds: ${erBeds.availableQuantity} avail` : 'Emergency beds standby'} · {oxygen ? `O2 Units: ${oxygen.availableQuantity}` : ''}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Handover Readiness</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">Triage Station Ready</div>
          <p className="text-xs text-slate-500 mt-1">Clinical staff on standby · Secure digital handover active</p>
        </div>
      </div>

      {/* Active Handovers Queue */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">Incoming Clinical Handover Queue</h2>
          </div>
          <span className="text-2xs font-mono text-slate-400">
            {activeHandovers.length} Pending Doctor Intake
          </span>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-xs text-slate-400">Loading incoming handovers...</div>
        ) : activeHandovers.length === 0 ? (
          <div className="py-10 text-center text-slate-500 text-sm">
            <HeartPulse className="w-8 h-8 text-emerald-600 mx-auto opacity-80 mb-2" />
            <h3 className="text-base font-bold text-slate-800">No Pending Emergency Handovers</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              When an arriving ambulance crew initiates clinical transfer, vitals and trauma summaries appear here for physician sign-off.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeHandovers.map((h) => (
              <div
                key={h.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 space-y-3 hover:border-emerald-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      Emergency Case #{h.case?.caseNumber || h.caseId.slice(0, 8)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Priority: <span className="font-semibold text-rose-700">{h.case?.priority || 'URGENT'}</span> · Status: {h.status}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedHandover(h);
                      setCompletionNotes('');
                      setActionError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-2xs self-start sm:self-auto"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>Review & Admit</span>
                  </button>
                </div>

                {h.clinicalSummary && (
                  <div className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200">
                    <span className="font-semibold text-slate-900">Paramedic Clinical Summary:</span> {h.clinicalSummary}
                  </div>
                )}

                {h.vitals && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-2xs">
                    {h.vitals.heartRate && (
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-400">Heart Rate:</span> <span className="font-bold">{h.vitals.heartRate} bpm</span>
                      </div>
                    )}
                    {h.vitals.oxygenSaturation && (
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-400">SpO2:</span> <span className="font-bold">{h.vitals.oxygenSaturation}%</span>
                      </div>
                    )}
                    {h.vitals.bloodPressureSystolic && (
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-400">BP:</span> <span className="font-bold">{h.vitals.bloodPressureSystolic}/{h.vitals.bloodPressureDiastolic || '--'}</span>
                      </div>
                    )}
                    {h.vitals.glasgowComaScale && (
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="text-slate-400">GCS:</span> <span className="font-bold">{h.vitals.glasgowComaScale}/15</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Doctor Sign-off Modal */}
      {selectedHandover && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-600" />
                <span>Complete Digital Clinical Handover</span>
              </h3>
              <button
                onClick={() => setSelectedHandover(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSignOffHandover} className="p-6 space-y-4">
              <div className="text-xs text-slate-600">
                You are formally accepting patient clinical responsibility for Case #{selectedHandover.case?.caseNumber || selectedHandover.caseId}.
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Doctor Admission / Intake Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="e.g. Patient received in Trauma Bay 1. IV access confirmed. Commencing emergency stabilization."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              {actionError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {actionError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedHandover(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCompleting}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 shadow-xs"
                >
                  {isCompleting ? 'Admitting...' : 'Sign Off & Admit Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
