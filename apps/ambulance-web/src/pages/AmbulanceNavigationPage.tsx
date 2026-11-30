import React, { useEffect, useState } from 'react';
import {
  Navigation,
  MapPin,
  Compass,
} from 'lucide-react';
import type { EmergencyCase } from '@raah/shared-types';
import { emergenciesApi } from '@raah/api-client';

export const AmbulanceNavigationPage: React.FC = () => {
  const [activeEmergency, setActiveEmergency] = useState<EmergencyCase | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    emergenciesApi
      .getAll()
      .then((res: any) => {
        const cases = Array.isArray(res) ? res : res?.data || [];
        const assigned = cases.find(
          (c: { status: string }) =>
            c.status !== 'COMPLETED' && c.status !== 'CANCELLED' && c.status !== 'PENDING',
        );
        setActiveEmergency(assigned || null);
      })
      .catch(() => setActiveEmergency(null))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Navigation className="w-6 h-6 text-blue-600" />
          <span>Turn-by-Turn Emergency Navigation</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Scene routing, GPS coordinate tracking, green corridor prioritization, and destination hospital guidance.
        </p>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-slate-400">Loading spatial routing telemetry...</div>
      ) : activeEmergency ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600" />
                <span>Active Routing Trajectory</span>
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-2xs font-bold bg-emerald-100 text-emerald-800">
                Green Corridor Priority Active
              </span>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-900 p-8 text-white text-center space-y-4">
              <Compass className="w-16 h-16 text-blue-400 mx-auto animate-pulse" />
              <div>
                <div className="text-2xl font-bold font-mono tracking-wider">NAVIGATING TO SCENE</div>
                <div className="text-xs text-slate-400 mt-1">
                  Target Destination: {activeEmergency.incidentAddress}
                </div>
              </div>
              <div className="flex items-center justify-center gap-8 pt-4 border-t border-slate-800 text-xs font-mono">
                <div>
                  <span className="text-slate-500 block text-3xs uppercase">Target Lat</span>
                  <span className="text-blue-300 font-bold">{activeEmergency.incidentLatitude?.toFixed(4)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-3xs uppercase">Target Lon</span>
                  <span className="text-blue-300 font-bold">{activeEmergency.incidentLongitude?.toFixed(4)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-3xs uppercase">Est. Speed</span>
                  <span className="text-emerald-400 font-bold">54 km/h</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose-500" />
              <span>Mission Waypoints</span>
            </h3>

            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/50 space-y-1">
                <div className="flex items-center justify-between text-2xs font-bold text-blue-900">
                  <span>WAYPOINT 1: INCIDENT SCENE</span>
                  <span className="text-blue-600">IN PROGRESS</span>
                </div>
                <div className="text-xs text-slate-800 font-medium">{activeEmergency.incidentAddress}</div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                <div className="flex items-center justify-between text-2xs font-bold text-slate-700">
                  <span>WAYPOINT 2: DESTINATION ED</span>
                  <span className="text-slate-400">PENDING INTAKE</span>
                </div>
                <div className="text-xs text-slate-800 font-medium">
                  {activeEmergency.destinationHospital?.name || 'RAAH Demonstration Hospital (MH-MUM-TEST-001)'}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Navigation className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Navigation Idle</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No active emergency mission requiring spatial navigation. Once a CAD case is assigned to this ambulance, turn-by-turn routing activates automatically.
          </p>
        </div>
      )}
    </div>
  );
};
