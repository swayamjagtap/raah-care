import React, { useEffect, useState } from 'react';
import {
  FileText,
  Heart,
  Send,
  CheckCircle2,
  AlertCircle,
  Building2,
  RefreshCw,
} from 'lucide-react';
import type { EmergencyCase } from '@raah/shared-types';
import { emergenciesApi, handoversApi, hospitalsApi } from '@raah/api-client';

export const AmbulanceHandoverPage: React.FC = () => {
  const [activeEmergency, setActiveEmergency] = useState<EmergencyCase | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Vitals & Clinical notes
  const [heartRate, setHeartRate] = useState('84');
  const [bpSystolic, setBpSystolic] = useState('120');
  const [bpDiastolic, setBpDiastolic] = useState('80');
  const [spo2, setSpo2] = useState('98');
  const [gcs, setGcs] = useState('15');
  const [clinicalSummary, setClinicalSummary] = useState('');

  const fetchActiveCase = async () => {
    setIsLoading(true);
    try {
      const res: any = await emergenciesApi.getAll().catch(() => ({ data: [] }));
      const cases = Array.isArray(res) ? res : res?.data || [];
      const assigned = cases.find(
        (c: { status: string }) =>
          c.status !== 'COMPLETED' && c.status !== 'CANCELLED' && c.status !== 'PENDING',
      );
      setActiveEmergency(assigned || null);
    } catch {
      setActiveEmergency(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveCase();
  }, []);

  const handleInitiateHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEmergency) return;

    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      // 1. Ensure destination hospital exists
      let destHospId = activeEmergency.destinationHospitalId;
      if (!destHospId) {
        const hospListRes: any = await hospitalsApi.getAll();
        const hospitals = Array.isArray(hospListRes) ? hospListRes : hospListRes?.data || [];
        const demoHosp = hospitals.find((h: any) => h.code === 'MH-MUM-TEST-001') || hospitals[0];
        if (demoHosp) {
          destHospId = demoHosp.id;
          await emergenciesApi.selectDestination(
            activeEmergency.id,
            demoHosp.id,
            'Auto-selected destination hospital for trauma handover',
          );
        }
      }

      // 2. Transition case to ARRIVED_AT_HOSPITAL if not already
      if (activeEmergency.status !== 'ARRIVED_AT_HOSPITAL') {
        await emergenciesApi.updateStatus(activeEmergency.id, 'ARRIVED_AT_HOSPITAL');
      }

      // 3. Initiate digital handover
      const summaryNotes = `Vitals: HR ${heartRate || 80} bpm, BP ${bpSystolic || 120}/${bpDiastolic || 80} mmHg, SpO2 ${spo2 || 98}%, GCS ${gcs || 15}/15. Summary: ${clinicalSummary || 'Patient in transit. Vitals stable. Handover initiated for ED reception.'}`;
      await handoversApi.initiate(activeEmergency.id, summaryNotes);

      setActionSuccess('Digital Clinical Handover transmitted to Hospital Doctor queue successfully.');
      await fetchActiveCase();
    } catch (err: unknown) {
      const error = err as { message?: string };
      setActionError(error.message || 'Failed to initiate digital clinical handover.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-blue-600" />
            <span>Digital Clinical Handover (EMS → ED)</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time patient vitals streaming, trauma assessment logging, and emergency department physician acceptance.
          </p>
        </div>
        <button
          onClick={fetchActiveCase}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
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

      {isLoading ? (
        <div className="p-12 text-center text-slate-400">Loading clinical handover status...</div>
      ) : activeEmergency ? (
        <form onSubmit={handleInitiateHandover} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <span className="text-2xs font-bold text-slate-400 uppercase tracking-wider">Active Patient Transfer</span>
              <h2 className="text-base font-bold text-slate-900">
                Case #{activeEmergency.caseNumber || activeEmergency.id.slice(0, 8)}
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
              Current Status: {activeEmergency.status.replace(/_/g, ' ')}
            </span>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 mb-3">
              <Heart className="w-4 h-4 text-rose-500" />
              <span>In-Transit Patient Vital Signs</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="text-3xs font-bold uppercase text-slate-500 block">Heart Rate (BPM)</label>
                <input
                  type="number"
                  value={heartRate}
                  onChange={(e) => setHeartRate(e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-200 rounded font-bold text-slate-900 text-sm"
                />
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="text-3xs font-bold uppercase text-slate-500 block">BP Systolic</label>
                <input
                  type="number"
                  value={bpSystolic}
                  onChange={(e) => setBpSystolic(e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-200 rounded font-bold text-slate-900 text-sm"
                />
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="text-3xs font-bold uppercase text-slate-500 block">BP Diastolic</label>
                <input
                  type="number"
                  value={bpDiastolic}
                  onChange={(e) => setBpDiastolic(e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-200 rounded font-bold text-slate-900 text-sm"
                />
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="text-3xs font-bold uppercase text-slate-500 block">SpO2 (%)</label>
                <input
                  type="number"
                  value={spo2}
                  onChange={(e) => setSpo2(e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-200 rounded font-bold text-slate-900 text-sm"
                />
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="text-3xs font-bold uppercase text-slate-500 block">Glasgow Coma (GCS)</label>
                <input
                  type="number"
                  value={gcs}
                  onChange={(e) => setGcs(e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-200 rounded font-bold text-slate-900 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-2xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Paramedic Clinical Summary &amp; Interventions
            </label>
            <textarea
              rows={3}
              value={clinicalSummary}
              onChange={(e) => setClinicalSummary(e.target.value)}
              placeholder="e.g. Oxygen therapy administered at 4L/min via nasal cannula. Normal saline IV started. Patient conscious and alert."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Building2 className="w-4 h-4 text-emerald-600" />
              <span>Receiving Hospital: {activeEmergency.destinationHospital?.name || 'RAAH Demonstration Hospital'}</span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition shadow-xs flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Transmitting Handover...' : 'Transmit Digital Handover to Doctor'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">No Active Patient Handover</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Clinical trauma handovers are initiated when a patient is onboard your ambulance unit and in transit to a receiving hospital.
          </p>
        </div>
      )}
    </div>
  );
};
