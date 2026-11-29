import React, { useEffect, useState, useCallback } from 'react';
import {
  Building,
  RefreshCw,
  AlertCircle,
  MapPin,
  Phone,
  Shield,
} from 'lucide-react';
import type { Hospital } from '@raah/shared-types';
import { hospitalsApi } from '@raah/api-client';

export const AdminHospitalsPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  const fetchHospitals = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await hospitalsApi.getAll();
      const items = Array.isArray(res) ? res : res?.data || [];
      setHospitals(items);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Failed to load hospital network directory.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Building className="w-6 h-6 text-emerald-600" />
            <span>Hospital Network</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Designated trauma centres, emergency receiving departments, and regional clinical network directory.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchHospitals}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Unable to fetch hospitals</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
          <button
            onClick={fetchHospitals}
            className="font-semibold text-rose-900 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Hospitals Content */}
      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          Loading hospital directory...
        </div>
      ) : hospitals.length === 0 ? (
        <div className="space-y-6">
          {/* Useful Empty State Card */}
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <Building className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Hospitals Registered in Network</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-2 leading-relaxed">
              There are currently zero hospital facilities connected to this deployment environment.
              Emergency trauma destinations, clinical resource quotas, and handover nodes will appear here once registered.
            </p>

            <div className="mt-8 max-w-xl mx-auto rounded-xl bg-slate-50 border border-slate-200 p-5 text-left text-xs space-y-3">
              <div className="font-bold text-slate-800 flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-600" />
                <span>Hospital Integration Architecture Reference</span>
              </div>
              <p className="text-slate-600">
                To connect a healthcare facility to RAAH-CARE, the facility is registered with emergency capabilities, geolocation coordinates, and receiving staff:
              </p>
              <ul className="grid grid-cols-2 gap-2 text-2xs text-slate-600">
                <li className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>Emergency Bed Allocation</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>ICU / CCU Telemetry</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>Clinical Handover Ingestion</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>Digital Cura Card Terminal</span>
                </li>
              </ul>
              <div className="text-2xs text-slate-400 pt-2 border-t border-slate-200 font-mono">
                API Endpoint: POST /api/v1/hospitals (Requires SYSTEM_ADMIN role)
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {hospitals.map((hosp) => (
            <div
              key={hosp.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-emerald-300 transition-colors space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-base font-bold text-slate-900">{hosp.name}</div>
                  <div className="text-xs font-mono text-slate-500">Code: {hosp.code}</div>
                </div>
                <span
                  className={`inline-block px-2.5 py-1 rounded-full text-2xs font-semibold ${
                    hosp.status === 'OPERATIONAL'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {hosp.status}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex items-start gap-1.5 text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="truncate">{hosp.address}</span>
                </div>

                {hosp.emergencyCapability && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Capabilities:</span>
                    <span className="font-medium text-slate-800 truncate max-w-[160px]">
                      {hosp.emergencyCapability}
                    </span>
                  </div>
                )}

                {hosp.phone && (
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{hosp.phone}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
