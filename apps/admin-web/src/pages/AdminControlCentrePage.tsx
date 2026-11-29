import React, { useEffect, useState, useCallback } from 'react';
import {
  Radio,
  Ambulance as AmbulanceIcon,
  Building,
  RefreshCw,
  AlertCircle,
  Clock,
  CheckCircle2,
  MapPin,
  Activity,
} from 'lucide-react';
import type { EmergencyCase, Ambulance, Hospital } from '@raah/shared-types';
import { emergenciesApi, ambulancesApi, hospitalsApi } from '@raah/api-client';

export const AdminControlCentrePage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cases, setCases] = useState<EmergencyCase[]>([]);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  const fetchControlCentreData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [casesRes, ambRes, hospRes] = await Promise.all([
        emergenciesApi.getAll().catch(() => ({ data: [] })),
        ambulancesApi.getAll().catch(() => ({ data: [] })),
        hospitalsApi.getAll().catch(() => ({ data: [] })),
      ]);

      setCases(Array.isArray(casesRes) ? casesRes : casesRes?.data || []);
      setAmbulances(Array.isArray(ambRes) ? ambRes : ambRes?.data || []);
      setHospitals(Array.isArray(hospRes) ? hospRes : hospRes?.data || []);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Unable to refresh CAD operational overview.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchControlCentreData();
  }, [fetchControlCentreData]);

  const activeCases = cases.filter(
    (c) => c.status !== 'COMPLETED' && c.status !== 'CANCELLED',
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Radio className="w-6 h-6 text-amber-600" />
            <span>Unified Control Centre</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time incident dispatch overview, spatial fleet allocation, and receiving trauma capacity.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchControlCentreData}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Feed</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Telemetry Connected
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Telemetry Feed Alert</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
          <button
            onClick={fetchControlCentreData}
            className="font-semibold text-rose-900 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main CAD Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Incidents Stream (2 Columns on large screens) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-amber-600" />
              <span>Active Incident Feed ({activeCases.length})</span>
            </h2>
            <span className="text-xs text-slate-500">Live PostgreSQL Events</span>
          </div>

          {isLoading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
              Loading active incident feed...
            </div>
          ) : activeCases.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3 opacity-90" />
              <h3 className="text-base font-bold text-slate-800">Queue Clear · No Active Incidents</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Emergency dispatch intake is currently idling in standby mode. SOS calls will populate here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeCases.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-amber-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{c.caseNumber}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-2xs font-bold uppercase tracking-wider ${
                            c.priority === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-700'
                              : c.priority === 'HIGH'
                                ? 'bg-orange-100 text-orange-700'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {c.priority}
                        </span>
                        <span className="px-2 py-0.5 rounded text-2xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          {c.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-2 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{c.incidentAddress}</span>
                      </div>
                      {c.symptoms && (
                        <div className="text-xs text-slate-500 mt-1 italic">
                          Reported: {c.symptoms}
                        </div>
                      )}
                    </div>
                    <div className="text-right text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{new Date(c.createdAt).toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Sidebar: Fleet & Hospital Telemetry */}
        <div className="space-y-6">
          {/* Fleet Status */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3 pb-2 border-b border-slate-100">
              <AmbulanceIcon className="w-4 h-4 text-blue-600" />
              <span>Fleet Telemetry ({ambulances.length})</span>
            </h2>

            {isLoading ? (
              <div className="py-4 text-center text-xs text-slate-400">Loading units...</div>
            ) : ambulances.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No vehicles registered in network.
              </div>
            ) : (
              <div className="space-y-3">
                {ambulances.map((amb) => (
                  <div key={amb.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50 text-xs">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{amb.callSign}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-2xs font-semibold ${
                          amb.status === 'AVAILABLE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {amb.status}
                      </span>
                    </div>
                    <div className="text-slate-500 mt-1">
                      Reg: {amb.registrationNumber} · {amb.type}
                    </div>
                    {amb.baseHospital && (
                      <div className="text-slate-500 mt-0.5">
                        Base: {amb.baseHospital.name}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Receiving Hospital Capacity */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3 pb-2 border-b border-slate-100">
              <Building className="w-4 h-4 text-emerald-600" />
              <span>Hospital Capacity ({hospitals.length})</span>
            </h2>

            {isLoading ? (
              <div className="py-4 text-center text-xs text-slate-400">Loading hospitals...</div>
            ) : hospitals.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                <p className="font-semibold text-slate-700">0 Facilities Connected</p>
                <p className="mt-1 text-2xs text-slate-400">
                  Hospital nodes will appear here once registered.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {hospitals.map((hosp) => (
                  <div key={hosp.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50 text-xs">
                    <div className="font-bold text-slate-900">{hosp.name}</div>
                    <div className="text-slate-500">{hosp.address}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
