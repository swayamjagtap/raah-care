import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@raah/auth';
import { emergenciesApi, handoversApi } from '@raah/api-client';
import type { HandoverRecord } from '@raah/shared-types';
import {
  FileCheck2,
  HeartPulse,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock,
  Building2,
} from 'lucide-react';

export const HospitalHandoverPage: React.FC = () => {
  const { profile } = useAuth();
  const [activeHandovers, setActiveHandovers] = useState<HandoverRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Completion modal state
  const [selectedHandover, setSelectedHandover] = useState<HandoverRecord | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchHandovers = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const emgRes = await emergenciesApi.getAll().catch(() => ({ data: [] }));
      const cases = Array.isArray(emgRes) ? emgRes : emgRes?.data || [];

      const handoverPromises = cases.map(async (c: { id: string }) => {
        try {
          const h = await handoversApi.getActiveForCase(c.id);
          return h && (h.status === 'INITIATED' || h.status === 'IN_PROGRESS') ? h : null;
        } catch {
          return null;
        }
      });

      const resolved = await Promise.all(handoverPromises);
      const active = resolved.filter((h): h is HandoverRecord => h !== null);
      setActiveHandovers(active);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Failed to fetch incoming clinical handovers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHandovers();
  }, [fetchHandovers]);

  const handleSignOffHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHandover) return;

    setIsCompleting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await handoversApi.complete(selectedHandover.id, completionNotes.trim() || undefined);
      setActionSuccess(`Handover for Case #${selectedHandover.case?.caseNumber || selectedHandover.caseId} signed off. Patient admitted to ED.`);
      setSelectedHandover(null);
      setCompletionNotes('');
      await fetchHandovers();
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="h-6 w-6 text-emerald-600" />
            Digital Clinical Handover Queue
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Incoming digital pre-alerts, live paramedic telemetry, and Emergency Department physician sign-off.
          </p>
        </div>
        <button
          onClick={fetchHandovers}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Queue
        </button>
      </div>

      {actionSuccess && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-semibold">{actionSuccess}</div>
        </div>
      )}

      {actionError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-semibold">{actionError}</div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-semibold">{errorMsg}</div>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-slate-400">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent mb-3" />
          <p className="text-sm">Listening for incoming clinical trauma telemetry...</p>
        </div>
      ) : activeHandovers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
          <Building2 className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No Pending Clinical Handovers</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            All inbound patients have been received or no active paramedic units have initiated digital pre-alerts.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeHandovers.map((handover) => (
            <div
              key={handover.id}
              className="rounded-xl border border-emerald-200 bg-white p-5 shadow-xs space-y-4 hover:border-emerald-300 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                    <HeartPulse className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-base">
                      Case #{handover.case?.caseNumber || handover.caseId.slice(0, 8)}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        Initiated: {handover.initiatedAt ? new Date(handover.initiatedAt).toLocaleTimeString() : 'In Transit'}
                      </span>
                      <span>&bull;</span>
                      <span>Paramedic: {handover.paramedic?.name || 'Onboard Paramedic'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {handover.status}
                  </span>
                  <button
                    onClick={() => setSelectedHandover(handover)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition shadow-2xs"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Admit Patient</span>
                  </button>
                </div>
              </div>

              {/* Patient & Condition Banner */}
              {handover.case?.patient && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 rounded-lg p-3 text-xs">
                  <div>
                    <span className="text-slate-400 block font-medium">Patient</span>
                    <span className="font-semibold text-slate-900">{handover.case.patient.fullName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Blood Group</span>
                    <span className="font-semibold text-slate-900">{handover.case.patient.bloodGroup || 'Unknown'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Allergies</span>
                    <span className="font-semibold text-rose-700">{handover.case.patient.allergies || 'NKDA'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Emergency Contact</span>
                    <span className="font-semibold text-slate-900">{handover.case.patient.emergencyContact || 'Available on Cura Card'}</span>
                  </div>
                </div>
              )}

              {/* Vitals Grid */}
              {handover.vitals && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
                  <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">Heart Rate</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {handover.vitals.heartRate ? `${handover.vitals.heartRate} bpm` : '—'}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">Blood Pressure</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {handover.vitals.bloodPressureSystolic && handover.vitals.bloodPressureDiastolic
                        ? `${handover.vitals.bloodPressureSystolic}/${handover.vitals.bloodPressureDiastolic}`
                        : '—'}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">SpO2</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {handover.vitals.oxygenSaturation ? `${handover.vitals.oxygenSaturation}%` : '—'}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">GCS Scale</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {handover.vitals.glasgowComaScale ? `${handover.vitals.glasgowComaScale}/15` : '—'}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100 col-span-2 sm:col-span-1">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">Resp. Rate</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {handover.vitals.respiratoryRate ? `${handover.vitals.respiratoryRate}/min` : '16/min'}
                    </div>
                  </div>
                </div>
              )}

              {/* Paramedic Notes / Summary */}
              {handover.clinicalSummary && (
                <div className="text-xs bg-emerald-50/70 border border-emerald-100 rounded-lg p-3 text-emerald-950">
                  <span className="font-semibold block mb-0.5">Paramedic Pre-Arrival Field Notes:</span>
                  <span>{handover.clinicalSummary}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Completion Modal */}
      {selectedHandover && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Sign Off &amp; Admit Case #{selectedHandover.case?.caseNumber || selectedHandover.caseId}
                </h3>
              </div>
              <button
                onClick={() => setSelectedHandover(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSignOffHandover} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Receiving Physician Admission Notes
                </label>
                <textarea
                  rows={3}
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="e.g. Patient received in Trauma Bay 1. IV lines patent, airway secured. Transferred to Attending Surgeon."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-500 space-y-1 border border-slate-100">
                <div className="flex items-center justify-between">
                  <span>Admitting Clinician:</span>
                  <span className="font-semibold text-slate-800">{profile?.name || 'Dr. Ayesha Sen'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Assigned Unit:</span>
                  <span className="font-semibold text-slate-800">
                    {'RAAH Demonstration Hospital'}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedHandover(null)}
                  disabled={isCompleting}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCompleting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition disabled:opacity-50 shadow-xs"
                >
                  {isCompleting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Confirming Admission...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Complete Handover &amp; Admit</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
