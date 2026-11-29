import React, { useEffect, useState, useCallback } from 'react';
import {
  Radio,
  RefreshCw,
  AlertCircle,
  Clock,
  CheckCircle2,
  MapPin,
  Filter,
} from 'lucide-react';
import type { EmergencyCase } from '@raah/shared-types';
import { emergenciesApi } from '@raah/api-client';

export const AdminEmergenciesPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cases, setCases] = useState<EmergencyCase[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const fetchEmergencies = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await emergenciesApi.getAll();
      const items = Array.isArray(res) ? res : res?.data || [];
      setCases(items);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Failed to load emergency incident logs.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmergencies();
  }, [fetchEmergencies]);

  const filteredCases = cases.filter((c) => {
    if (priorityFilter !== 'ALL' && c.priority !== priorityFilter) return false;
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Radio className="w-6 h-6 text-amber-600" />
            <span>Emergency Incidents</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Complete audit log of reported emergency cases, caller details, and triage allocations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchEmergencies}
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
            <p className="font-semibold">Unable to fetch incidents</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
          <button
            onClick={fetchEmergencies}
            className="font-semibold text-rose-900 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-xl border border-slate-200 text-xs">
        <div className="flex items-center gap-1.5 text-slate-500 font-semibold mr-2">
          <Filter className="w-3.5 h-3.5" />
          <span>Filters:</span>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-slate-600">Priority:</label>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs focus:outline-hidden focus:border-amber-500"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-slate-600">Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs focus:outline-hidden focus:border-amber-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="CREATED">Created</option>
            <option value="DISPATCHING">Dispatching</option>
            <option value="AMBULANCE_ASSIGNED">Ambulance Assigned</option>
            <option value="AMBULANCE_EN_ROUTE">En Route</option>
            <option value="ARRIVED_AT_SCENE">At Scene</option>
            <option value="PATIENT_ONBOARD">Patient Onboard</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <div className="ml-auto text-slate-400 font-medium">
          Showing {filteredCases.length} of {cases.length} records
        </div>
      </div>

      {/* Cases List */}
      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          Loading emergency cases...
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
          <h3 className="text-base font-bold text-slate-700">No Emergency Cases Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            {cases.length === 0
              ? 'No incidents have been created in the database yet.'
              : 'No incidents match the selected filter criteria.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-2xs">
              <tr>
                <th className="px-4 py-3">Case ID</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Location / Address</th>
                <th className="px-4 py-3">Caller / Symptoms</th>
                <th className="px-4 py-3">Reported At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredCases.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-bold text-slate-900">{c.caseNumber}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-2xs font-bold uppercase tracking-wider ${
                        c.priority === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-700'
                          : c.priority === 'HIGH'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {c.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-block px-2 py-0.5 rounded text-2xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-w-xs truncate">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{c.incidentAddress}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 max-w-xs truncate">
                    <span className="text-slate-500 italic">{c.symptoms || '—'}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
