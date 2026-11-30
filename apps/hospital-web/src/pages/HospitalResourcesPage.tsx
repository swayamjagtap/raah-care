import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@raah/auth';
import { hospitalsApi } from '@raah/api-client';
import type { HospitalResource } from '@raah/shared-types';
import {
  Boxes,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Wind,
  Activity,
  Layers,
  Building2,
} from 'lucide-react';

export const HospitalResourcesPage: React.FC = () => {
  const { profile } = useAuth();
  const [resources, setResources] = useState<HospitalResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResources = useCallback(async () => {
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
      setError(err?.message || 'Failed to load clinical resources');
    } finally {
      setLoading(false);
    }
  }, [profile?.hospitalId]);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'OXYGEN':
        return <Wind className="h-5 w-5 text-sky-600" />;
      case 'VENTILATORS':
      case 'CARDIAC_CARE':
        return <Activity className="h-5 w-5 text-rose-600" />;
      default:
        return <Layers className="h-5 w-5 text-emerald-600" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Boxes className="h-6 w-6 text-emerald-600" />
            Clinical Resources &amp; Equipment
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time oxygen supplies, ventilators, trauma equipment, and diagnostic facilities.
          </p>
        </div>
        <button
          onClick={fetchResources}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Supplies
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
          <p className="text-sm">Fetching supply chain &amp; equipment levels...</p>
        </div>
      ) : resources.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
          <Building2 className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No Resources Registered</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            No equipment or medical supplies have been provisioned for this hospital yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((res) => (
            <div
              key={res.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                      {getResourceIcon(res.type)}
                    </div>
                    <span className="font-bold text-slate-900 text-sm">
                      {res.type.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                      res.status === 'AVAILABLE'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : res.status === 'LOW_STOCK'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {res.status}
                  </span>
                </div>

                <div className="py-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-slate-900">
                      {res.availableQuantity}
                      <span className="text-xs font-normal text-slate-500 ml-1.5">units operational</span>
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      Total: {res.quantity}
                    </span>
                  </div>
                  {res.notes && (
                    <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      {res.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1 text-emerald-600 font-medium">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified Active
                </span>
                <span>Type: {res.type}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
