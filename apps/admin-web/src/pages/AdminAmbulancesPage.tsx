import React, { useEffect, useState, useCallback } from 'react';
import {
  Ambulance as AmbulanceIcon,
  RefreshCw,
  AlertCircle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@raah/auth';
import type { Ambulance, Hospital } from '@raah/shared-types';
import { UserRole } from '@raah/shared-types';
import { ambulancesApi, hospitalsApi } from '@raah/api-client';

function getDispatchReadiness(amb: Ambulance): { label: string; className: string } {
  if (amb.status === 'PATIENT_ONBOARD') {
    return { label: 'Occupied / Patient Onboard', className: 'text-amber-700' };
  }
  if (amb.status === 'TRANSPORTING') {
    return { label: 'In Transit / Transporting', className: 'text-amber-700' };
  }
  if (amb.status === 'ASSIGNED' || amb.status === 'EN_ROUTE' || amb.status === 'AT_SCENE') {
    return { label: 'Dispatched / On Mission', className: 'text-amber-700' };
  }
  if (amb.status === 'OUT_OF_SERVICE') {
    return { label: 'Out of Service / Offline', className: 'text-slate-500' };
  }
  if (amb.isAvailable && amb.status === 'AVAILABLE') {
    return { label: 'Available / Ready for Dispatch', className: 'text-emerald-700' };
  }
  return { label: 'Unavailable / Off Duty', className: 'text-slate-500' };
}

export const AdminAmbulancesPage: React.FC = () => {
  const { profile } = useAuth();
  const isSystemAdmin = profile ? profile.role === UserRole.SYSTEM_ADMIN : true;

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  // Registration state
  const [isRegistering, setIsRegistering] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchAmbulances = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [res, hospRes] = await Promise.all([
        ambulancesApi.getAll(),
        hospitalsApi.getAll().catch(() => ({ data: [] })),
      ]);
      const items = Array.isArray(res) ? res : res?.data || [];
      const hospItems = Array.isArray(hospRes) ? hospRes : hospRes?.data || [];
      setAmbulances(items);
      setHospitals(hospItems);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Failed to load ambulance fleet.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAmbulances();
  }, [fetchAmbulances]);

  const handleRegisterDemoAmbulance = async () => {
    setIsRegistering(true);
    setActionSuccess(null);
    setActionError(null);

    try {
      // 1. Check if RAAH-DEMO-01 already exists
      const existing = ambulances.find((a) => a.callSign === 'RAAH-DEMO-01');
      if (existing) {
        setActionSuccess(`Demonstration vehicle RAAH-DEMO-01 already registered (${existing.status}).`);
        return;
      }

      // Find demo hospital base if available
      const demoHospital = hospitals.find((h) => h.code === 'MH-MUM-TEST-001');

      const created = await ambulancesApi.create({
        callSign: 'RAAH-DEMO-01',
        registrationNumber: 'MH-01-RAAH-9901',
        type: 'ALS',
        baseHospitalId: demoHospital ? demoHospital.id : undefined,
        currentLatitude: 19.0760,
        currentLongitude: 72.8777,
        isAvailable: true,
      });

      setActionSuccess(`Successfully registered demo ambulance: ${created.callSign} (${created.registrationNumber}).`);
      await fetchAmbulances();
    } catch (err: unknown) {
      const error = err as { message?: string; details?: string | string[] };
      let msg = error.message || 'Failed to register demonstration ambulance.';
      if (error.details && Array.isArray(error.details)) {
        msg = error.details.join(', ');
      }
      setActionError(msg);
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <AmbulanceIcon className="w-6 h-6 text-blue-600" />
            <span>Emergency Fleet Management</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Registered life-support vehicles, operational telemetry, and assigned emergency response crews.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAmbulances}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {isSystemAdmin && (
            <button
              onClick={handleRegisterDemoAmbulance}
              disabled={isRegistering}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-2xs"
            >
              {isRegistering ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-blue-200" />
              )}
              <span>{isRegistering ? 'Registering...' : 'Register Demo Ambulance'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Action Messages */}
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

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Unable to fetch fleet</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
          <button
            onClick={fetchAmbulances}
            className="font-semibold text-rose-900 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Ambulances Content */}
      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          Loading fleet data...
        </div>
      ) : ambulances.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3 opacity-70" />
          <h3 className="text-base font-bold text-slate-700">No Ambulances Registered</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            There are currently no vehicles registered in the database. Vehicles can be added via administrative configuration.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {ambulances.map((amb) => {
            const readiness = getDispatchReadiness(amb);
            return (
              <div
                key={amb.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-blue-300 transition-colors space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-base font-bold text-slate-900">{amb.callSign}</div>
                    <div className="text-xs font-mono text-slate-500">{amb.registrationNumber}</div>
                  </div>
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-2xs font-semibold ${amb.status === 'AVAILABLE'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : amb.status === 'PATIENT_ONBOARD' || amb.status === 'TRANSPORTING' || amb.status === 'ASSIGNED' || amb.status === 'EN_ROUTE' || amb.status === 'AT_SCENE'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                  >
                    {amb.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Vehicle Type:</span>
                    <span className="font-semibold text-slate-900">{amb.type}</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Dispatch Readiness:</span>
                    <span className={`font-semibold ${readiness.className}`}>
                      {readiness.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Base Hospital:</span>
                    <span className="font-medium text-slate-800 truncate max-w-[150px]">
                      {amb.baseHospital ? amb.baseHospital.name : 'Unassigned'}
                    </span>
                  </div>

                  <div className="flex items-start justify-between text-slate-600 pt-1">
                    <span className="text-slate-400">Assigned Crew:</span>
                    <div className="text-right">
                      {amb.crew && amb.crew.length > 0 ? (
                        amb.crew.map((c) => (
                          <div key={c.id} className="text-2xs font-medium text-slate-800">
                            {c.name} ({c.role})
                          </div>
                        ))
                      ) : (
                        <span className="text-slate-400 italic">None assigned</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-2xs text-slate-400">
                  <span>Vehicle UUID: {amb.id.slice(0, 8)}...</span>
                  <span>ID: {amb.type}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
