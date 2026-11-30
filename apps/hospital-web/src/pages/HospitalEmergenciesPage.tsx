import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@raah/auth';
import { emergenciesApi } from '@raah/api-client';
import type { EmergencyCase, CasePriority, CaseStatus } from '@raah/shared-types';
import {
  Activity,
  ShieldAlert,
  Clock,
  MapPin,
  RefreshCw,
  AlertTriangle,
  Building2,
  Ambulance,
} from 'lucide-react';

export const HospitalEmergenciesPage: React.FC = () => {
  const { profile } = useAuth();
  const [emergencies, setEmergencies] = useState<EmergencyCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmergencies = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await emergenciesApi.getAll();
      setEmergencies(res.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load incoming emergency cases');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmergencies();
  }, [fetchEmergencies]);

  const getStatusBadge = (status: CaseStatus) => {
    switch (status) {
      case 'EN_ROUTE_TO_HOSPITAL':
      case 'ARRIVED_AT_HOSPITAL':
      case 'HANDOVER_IN_PROGRESS':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'COMPLETED':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300';
      case 'CANCELLED':
        return 'bg-slate-50 text-slate-700 border-slate-300';
      default:
        return 'bg-blue-50 text-blue-800 border-blue-300';
    }
  };

  const getPriorityBadge = (priority: CasePriority) => {
    switch (priority) {
      case 'CRITICAL':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'MEDIUM':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="h-6 w-6 text-emerald-600" />
            Incoming Emergency Cases
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time pre-arrival notifications and emergency transports routed to this hospital facility.
          </p>
        </div>
        <button
          onClick={fetchEmergencies}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Feed
        </button>
      </div>

      {!profile?.hospitalId && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900">
            <p className="font-semibold">Unassigned Hospital Affiliation</p>
            <p className="text-amber-700 mt-0.5">
              Your profile is not currently linked to a specific hospital facility. Contact an administrator to map your clinical staff record.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-slate-400">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent mb-3" />
          <p className="text-sm">Retrieving routed trauma transmissions...</p>
        </div>
      ) : emergencies.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
          <Building2 className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No Incoming Inbound Cases</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            There are currently no active ambulance dispatches or emergency admissions directed to this facility.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {emergencies.map((em) => (
            <div
              key={em.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-base font-bold text-slate-900">
                    Case #{em.caseNumber || em.id.substring(0, 8)}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${getPriorityBadge(em.priority)}`}>
                    {em.priority}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusBadge(em.status)}`}>
                    {em.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="text-sm font-medium text-slate-800">
                  {em.symptoms || em.notes || 'Emergency Trauma Transport'}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{em.incidentAddress || 'Origin Scene'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>Reported: {new Date(em.createdAt).toLocaleTimeString()}</span>
                  </div>
                  {em.assignments && em.assignments.length > 0 && (
                    <div className="flex items-center gap-1 text-blue-600 font-medium">
                      <Ambulance className="h-3.5 w-3.5" />
                      <span>Unit: {em.assignments[0].ambulance?.callSign || 'Assigned Ambulance'}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 shrink-0">
                <span className="text-xs text-slate-400">Reception Triage</span>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 mt-1">
                  Bed Allocated
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
