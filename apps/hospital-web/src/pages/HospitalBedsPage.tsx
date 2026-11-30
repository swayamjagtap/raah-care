import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@raah/auth';
import { hospitalsApi } from '@raah/api-client';
import type { HospitalResource } from '@raah/shared-types';
import {
  Bed,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Building2,
} from 'lucide-react';

export const HospitalBedsPage: React.FC = () => {
  const { profile } = useAuth();
  const [resources, setResources] = useState<HospitalResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBeds = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      let targetHospitalId = profile?.hospitalId;

      if (!targetHospitalId) {
        const hRes = await hospitalsApi.getAll().catch(() => ({ data: [] }));
        const hList = Array.isArray(hRes) ? hRes : hRes?.data || [];
        const demoHosp = hList.find((h) => h.code === 'MH-MUM-TEST-001') || hList[0];
        targetHospitalId = demoHosp?.id;
      }

      if (targetHospitalId) {
        const resList = await hospitalsApi.getResources(targetHospitalId);
        setResources(Array.isArray(resList) ? resList : []);
      } else {
        setResources([]);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load bed capacity and allocation records');
    } finally {
      setLoading(false);
    }
  }, [profile?.hospitalId]);

  useEffect(() => {
    fetchBeds();
  }, [fetchBeds]);

  const bedResources = resources.filter(
    (r) =>
      r.type === 'EMERGENCY_BEDS' ||
      r.type === 'ICU' ||
      r.type === 'TRAUMA_CARE' ||
      r.type === 'CARDIAC_CARE' ||
      r.type === 'OPERATING_ROOM',
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bed className="h-6 w-6 text-emerald-600" />
            Bed Capacity &amp; Inpatient Allocation
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time ER, Trauma, and Intensive Care Unit bed occupancy and live admission availability.
          </p>
        </div>
        <button
          onClick={fetchBeds}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Status
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-slate-400">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent mb-3" />
          <p className="text-sm">Querying hospital bed management telemetry...</p>
        </div>
      ) : bedResources.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
          <Building2 className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No Bed Categories Configured</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            Bed telemetry has not yet been initialized for this facility. Check Admin Portal resource provisioning.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {bedResources.map((res) => {
            const available = res.availableQuantity;
            const total = res.quantity;
            const occupied = Math.max(0, total - available);
            const percentage = total > 0 ? Math.round((available / total) * 100) : 0;

            return (
              <div
                key={res.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <span className="font-bold text-slate-900 text-base">
                      {res.type.replace(/_/g, ' ')}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                        res.status === 'AVAILABLE'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {res.status}
                    </span>
                  </div>

                  <div className="py-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-3xl font-extrabold text-slate-900">{available}</span>
                      <span className="text-xs font-semibold text-slate-500">
                        {occupied} Occupied &bull; {total} Total
                      </span>
                    </div>

                    {/* Capacity Bar */}
                    <div className="w-full bg-slate-100 rounded-full h-2.5 mt-3 overflow-hidden">
                      <div
                        className={`h-2.5 rounded-full ${
                          percentage > 50
                            ? 'bg-emerald-500'
                            : percentage > 20
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                      ></div>
                    </div>
                    <div className="text-right text-[11px] text-slate-400 mt-1 font-medium">
                      {percentage}% available
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1 text-emerald-700 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Auto-Synchronized
                  </span>
                  <span>{res.notes || 'Emergency Ready'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ward Status Footnote */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center gap-3">
        <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-slate-800">Automated Admission Protection:</span> Bed reservations are automatically deducted when an incoming emergency case enters <code className="font-mono text-emerald-800">EN_ROUTE_TO_HOSPITAL</code> status.
        </div>
      </div>
    </div>
  );
};
