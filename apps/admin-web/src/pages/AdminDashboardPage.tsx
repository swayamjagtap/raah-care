import React, { useEffect, useState, useCallback } from 'react';
import {
  PhoneCall,
  ShieldAlert,
  Radio,
  Activity,
  Ambulance as AmbulanceIcon,
  Building,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '@raah/auth';
import {
  UserRole,
  getPortalTitleForRole,
  getPortalDescriptionForRole,
  type EmergencyCase,
  type Ambulance,
  type Hospital,
} from '@raah/shared-types';
import { emergenciesApi, ambulancesApi, hospitalsApi } from '@raah/api-client';

export const AdminDashboardPage: React.FC = () => {
  const { profile } = useAuth();
  const role = profile?.role || UserRole.DISPATCHER;
  const title = getPortalTitleForRole(role);
  const description = getPortalDescriptionForRole(role);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cases, setCases] = useState<EmergencyCase[]>([]);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [casesRes, ambRes, hospRes] = await Promise.all([
        emergenciesApi.getAll().catch((err) => {
          console.warn('Failed to load emergencies:', err);
          return { data: [] };
        }),
        ambulancesApi.getAll().catch((err) => {
          console.warn('Failed to load ambulances:', err);
          return { data: [] };
        }),
        hospitalsApi.getAll().catch((err) => {
          console.warn('Failed to load hospitals:', err);
          return { data: [] };
        }),
      ]);

      const casesData = Array.isArray(casesRes) ? casesRes : casesRes?.data || [];
      const ambData = Array.isArray(ambRes) ? ambRes : ambRes?.data || [];
      const hospData = Array.isArray(hospRes) ? hospRes : hospRes?.data || [];

      setCases(casesData);
      setAmbulances(ambData);
      setHospitals(hospData);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Unable to load administrative telemetry.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Derived real operational statistics
  const activeCases = cases.filter(
    (c) => c.status !== 'COMPLETED' && c.status !== 'CANCELLED',
  );
  const totalAmbulances = ambulances.length;
  const idleAmbulances = ambulances.filter((a) => a.status === 'AVAILABLE').length;
  const onMissionAmbulances = ambulances.filter(
    (a) => a.status !== 'AVAILABLE' && a.status !== 'OUT_OF_SERVICE',
  ).length;
  const totalHospitals = hospitals.length;
  const operationalHospitals = hospitals.filter(
    (h) => h.status === 'OPERATIONAL',
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-amber-600" />
            <span>{title}</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-2xs"
            title="Refresh telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Dispatch Engine Live
          </span>
        </div>
      </div>

      {/* Error alert */}
      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Failed to refresh live telemetry</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
          <button
            onClick={fetchDashboardData}
            className="font-semibold text-rose-900 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {/* Open Emergencies */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Open Emergencies
            </span>
            <Radio className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {isLoading ? (
              <span className="inline-block w-16 h-6 bg-slate-200 animate-pulse rounded"></span>
            ) : (
              `${activeCases.length} Active Cases`
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isLoading
              ? 'Loading active cases...'
              : `${cases.length} total recorded in system`}
          </p>
        </div>

        {/* Fleet Online */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Fleet Online
            </span>
            <AmbulanceIcon className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {isLoading ? (
              <span className="inline-block w-16 h-6 bg-slate-200 animate-pulse rounded"></span>
            ) : (
              `${totalAmbulances} ${totalAmbulances === 1 ? 'Unit' : 'Units'} Deployed`
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isLoading
              ? 'Loading fleet readiness...'
              : `${idleAmbulances} Available / ${onMissionAmbulances} On Mission`}
          </p>
        </div>

        {/* Network Hospitals */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Network Hospitals
            </span>
            <Building className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {isLoading ? (
              <span className="inline-block w-16 h-6 bg-slate-200 animate-pulse rounded"></span>
            ) : (
              `${totalHospitals} Connected`
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isLoading
              ? 'Loading hospital network...'
              : totalHospitals === 0
                ? 'No hospitals currently registered'
                : `${operationalHospitals} operational telemetry endpoints`}
          </p>
        </div>

        {/* Average Dispatch SLA */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Average Dispatch SLA
            </span>
            <Activity className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">N/A</div>
          <p className="text-xs text-slate-500 mt-1">
            Pending initial dispatch telemetry
          </p>
        </div>
      </div>

      {/* Grid: Recent Emergencies & Fleet Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Emergencies Section */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-600" />
                <span>Active Incident Queue</span>
              </h2>
              <Link
                to="/emergencies"
                className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading cases...</div>
            ) : cases.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="text-sm font-semibold text-slate-700">No Incidents Reported</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  The emergency intake queue is currently clear.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 mt-2">
                {cases.slice(0, 4).map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">{c.caseNumber}</div>
                      <div className="text-slate-500 truncate max-w-xs">{c.incidentAddress}</div>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-2 py-0.5 rounded-full text-2xs font-semibold bg-slate-100 text-slate-700">
                        {c.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Registered Fleet Overview */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <AmbulanceIcon className="w-4 h-4 text-blue-600" />
                <span>Emergency Fleet Status</span>
              </h2>
              <Link
                to="/ambulances"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <span>View fleet</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading fleet...</div>
            ) : ambulances.length === 0 ? (
              <div className="py-10 text-center">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2 opacity-80" />
                <p className="text-sm font-semibold text-slate-700">No Vehicles Registered</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  No ambulances are currently registered in the database.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 mt-2">
                {ambulances.map((amb) => (
                  <div key={amb.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <span>{amb.callSign}</span>
                        <span className="text-slate-400 font-normal">({amb.registrationNumber})</span>
                      </div>
                      <div className="text-slate-500">
                        Type: {amb.type} · Base: {amb.baseHospital?.name || 'Unassigned'}
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-2xs font-semibold ${
                          amb.status === 'AVAILABLE'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : amb.status === 'PATIENT_ONBOARD' || amb.status === 'TRANSPORTING' || amb.status === 'ASSIGNED' || amb.status === 'EN_ROUTE' || amb.status === 'AT_SCENE'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {amb.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Dispatch Readiness Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-500 text-sm">
        <div className="max-w-md mx-auto space-y-1.5">
          <PhoneCall className="w-6 h-6 text-amber-600 mx-auto opacity-80" />
          <h3 className="text-sm font-bold text-slate-800">Dispatch CAD Terminal Ready</h3>
          <p className="text-xs text-slate-500">
            Emergency intake queue and automated spatial triage engine reflect live PostgreSQL database records.
          </p>
        </div>
      </div>
    </div>
  );
};
