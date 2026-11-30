import React, { useEffect, useState, useCallback } from 'react';
import {
  Building,
  RefreshCw,
  AlertCircle,
  MapPin,
  Phone,
  Shield,
  Plus,
  X,
  CheckCircle2,
  Sparkles,
  Layers,
} from 'lucide-react';
import { useAuth } from '@raah/auth';
import type { Hospital, HospitalStatus, HospitalResource } from '@raah/shared-types';
import { UserRole } from '@raah/shared-types';
import { hospitalsApi } from '@raah/api-client';

const INITIAL_FORM: {
  name: string;
  code: string;
  address: string;
  latitude: string;
  longitude: string;
  emergencyCapability: string;
  status: HospitalStatus;
  phone: string;
  email: string;
} = {
  name: '',
  code: '',
  address: '',
  latitude: '',
  longitude: '',
  emergencyCapability: '',
  status: 'OPERATIONAL',
  phone: '',
  email: '',
};

export const AdminHospitalsPage: React.FC = () => {
  const { profile } = useAuth();
  const isSystemAdmin = profile ? profile.role === UserRole.SYSTEM_ADMIN : true;

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  // Modal and submission state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);

  // Resource provisioning state
  const [hospitalResources, setHospitalResources] = useState<Record<string, HospitalResource[]>>({});
  const [provisioningHospitalId, setProvisioningHospitalId] = useState<string | null>(null);
  const [resourceActionMsg, setResourceActionMsg] = useState<{ id: string; type: 'success' | 'error'; text: string } | null>(null);

  // Dedicated Hospital Details Modal state
  const [selectedHospitalForDetails, setSelectedHospitalForDetails] = useState<Hospital | null>(null);

  const fetchHospitals = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await hospitalsApi.getAll();
      const items = Array.isArray(res) ? res : res?.data || [];
      setHospitals(items);

      // Fetch resources for all hospitals in background
      items.forEach(async (h) => {
        try {
          const rList = await hospitalsApi.getResources(h.id);
          if (Array.isArray(rList)) {
            setHospitalResources((prev) => ({ ...prev, [h.id]: rList }));
          }
        } catch {
          // Non-blocking background fetch
        }
      });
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

  const handleFillTestFacility = () => {
    setForm({
      name: 'RAAH Demonstration Hospital',
      code: 'MH-MUM-TEST-001',
      address: 'Mumbai, Maharashtra, India — Demonstration Facility',
      latitude: '19.0760',
      longitude: '72.8777',
      emergencyCapability: 'Demonstration ER, ICU, emergency intake',
      status: 'OPERATIONAL',
      phone: '+91-22-2675-0000',
      email: 'er@raah-hospital.internal',
    });
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const lat = parseFloat(form.latitude);
    const lng = parseFloat(form.longitude);

    if (isNaN(lat) || lat < -90 || lat > 90) {
      setSubmitError('Latitude must be a valid number between -90 and 90');
      return;
    }
    if (isNaN(lng) || lng < -180 || lng > 180) {
      setSubmitError('Longitude must be a valid number between -180 and 180');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await hospitalsApi.create({
        name: form.name.trim(),
        code: form.code.trim(),
        address: form.address.trim(),
        latitude: lat,
        longitude: lng,
        emergencyCapability: form.emergencyCapability.trim() || undefined,
        status: form.status,
        phone: form.phone.trim() || undefined,
        email: form.email.trim() || undefined,
      });

      setIsModalOpen(false);
      setForm(INITIAL_FORM);
      setSuccessMsg(`Successfully registered hospital: ${created.name} (${created.code})`);
      await fetchHospitals();
    } catch (err: unknown) {
      const error = err as { message?: string; details?: string | string[] };
      let msg = error.message || 'Failed to register hospital.';
      if (error.details && Array.isArray(error.details)) {
        msg = error.details.join(', ');
      }
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProvisionDemoResources = async (hospitalId: string) => {
    setProvisioningHospitalId(hospitalId);
    setResourceActionMsg(null);

    const DEMO_RESOURCES: Array<{
      type: 'EMERGENCY_BEDS' | 'ICU' | 'OXYGEN';
      quantity: number;
      availableQuantity: number;
    }> = [
      { type: 'EMERGENCY_BEDS', quantity: 10, availableQuantity: 10 },
      { type: 'ICU', quantity: 4, availableQuantity: 4 },
      { type: 'OXYGEN', quantity: 20, availableQuantity: 20 },
    ];

    try {
      // 1. Fetch current resources
      const existing = await hospitalsApi.getResources(hospitalId);
      const existingList = Array.isArray(existing) ? existing : [];
      const existingTypes = new Set(existingList.map((r) => r.type));

      const missing = DEMO_RESOURCES.filter((r) => !existingTypes.has(r.type));

      const createdNames: string[] = [];
      const alreadyPresentNames: string[] = DEMO_RESOURCES
        .filter((r) => existingTypes.has(r.type))
        .map((r) => r.type);

      // 2. Create only missing resources sequentially
      for (const res of missing) {
        await hospitalsApi.createResource(hospitalId, {
          type: res.type,
          quantity: res.quantity,
          availableQuantity: res.availableQuantity,
          status: 'AVAILABLE',
        });
        createdNames.push(res.type);
      }

      // 3. Refresh hospital resources
      const updatedList = await hospitalsApi.getResources(hospitalId);
      setHospitalResources((prev) => ({ ...prev, [hospitalId]: updatedList }));

      let summary = '';
      if (createdNames.length > 0 && alreadyPresentNames.length > 0) {
        summary = `Provisioned: ${createdNames.join(', ')}. Already configured: ${alreadyPresentNames.join(', ')}.`;
      } else if (createdNames.length > 0) {
        summary = `Successfully provisioned demonstration resources: ${createdNames.join(', ')}.`;
      } else {
        summary = `All demonstration resources are already provisioned (${alreadyPresentNames.join(', ')}).`;
      }

      setResourceActionMsg({ id: hospitalId, type: 'success', text: summary });
    } catch (err: unknown) {
      const error = err as { message?: string; details?: string | string[] };
      let msg = error.message || 'Failed to provision demonstration resources.';
      if (error.details && Array.isArray(error.details)) {
        msg = error.details.join(', ');
      }
      setResourceActionMsg({ id: hospitalId, type: 'error', text: msg });
    } finally {
      setProvisioningHospitalId(null);
    }
  };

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
          {isSystemAdmin && (
            <button
              onClick={() => {
                setSubmitError(null);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Hospital</span>
            </button>
          )}
        </div>
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-start justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <p className="font-semibold">{successMsg}</p>
          </div>
          <button
            onClick={() => setSuccessMsg(null)}
            className="text-emerald-700 hover:text-emerald-900"
            aria-label="Dismiss success message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Error Banner */}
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

            {isSystemAdmin && (
              <div className="mt-6">
                <button
                  onClick={() => {
                    setSubmitError(null);
                    setIsModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Register Hospital</span>
                </button>
              </div>
            )}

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
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-emerald-400 transition-colors space-y-3 cursor-pointer group"
              onClick={() => setSelectedHospitalForDetails(hosp)}
            >
              <div className="flex items-start justify-between">
                <div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedHospitalForDetails(hosp);
                    }}
                    className="text-base font-bold text-slate-900 group-hover:text-emerald-700 text-left hover:underline"
                  >
                    {hosp.name}
                  </button>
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

              {/* Resources Section */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-2xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Layers className="w-3 h-3 text-slate-400" />
                    <span>Facility Capacity</span>
                  </span>
                  {hospitalResources[hosp.id] && (
                    <span className="text-3xs text-slate-400 font-mono">
                      {hospitalResources[hosp.id].length} Types
                    </span>
                  )}
                </div>

                {hospitalResources[hosp.id] && hospitalResources[hosp.id].length > 0 ? (
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {hospitalResources[hosp.id].map((res) => (
                      <div
                        key={res.id}
                        className="rounded-lg bg-slate-50 border border-slate-200 p-2 text-center"
                      >
                        <div className="text-2xs font-semibold text-slate-600 truncate" title={res.type}>
                          {res.type === 'EMERGENCY_BEDS'
                            ? 'ER Beds'
                            : res.type === 'ICU'
                            ? 'ICU'
                            : res.type === 'OXYGEN'
                            ? 'Oxygen'
                            : res.type}
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5">
                          {res.availableQuantity} / {res.quantity}
                        </div>
                        <div className="text-3xs text-emerald-600 font-medium">
                          {res.status}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-center text-2xs text-slate-400">
                    No resources provisioned yet
                  </div>
                )}
              </div>

              {/* Action Message */}
              {resourceActionMsg && resourceActionMsg.id === hosp.id && (
                <div
                  className={`rounded-lg p-2.5 text-2xs flex items-start gap-1.5 ${
                    resourceActionMsg.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-800'
                  }`}
                >
                  {resourceActionMsg.type === 'success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <span>{resourceActionMsg.text}</span>
                </div>
              )}

              {/* Provision Demo Resources Action (SYSTEM_ADMIN) */}
              {isSystemAdmin && (
                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProvisionDemoResources(hosp.id);
                    }}
                    disabled={provisioningHospitalId === hosp.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 transition-colors shadow-2xs"
                  >
                    {provisioningHospitalId === hosp.id ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                    <span>
                      {provisioningHospitalId === hosp.id
                        ? 'Provisioning...'
                        : 'Provision Demo Resources'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Register Hospital Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Building className="w-4 h-4 text-emerald-600" />
                  <span>Register Healthcare Facility</span>
                </h2>
                <p className="text-2xs text-slate-500 mt-0.5">
                  Provision a new emergency hospital entity into the care network.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-md"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Quick Fill Action */}
              <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 text-xs">
                <div>
                  <span className="font-semibold text-emerald-900">Research & Demonstration Fast-Fill</span>
                  <p className="text-2xs text-emerald-700 mt-0.5">Pre-populate with our verified test hospital parameters.</p>
                </div>
                <button
                  type="button"
                  onClick={handleFillTestFacility}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-2xs font-bold text-emerald-800 bg-white border border-emerald-300 hover:bg-emerald-50 transition-colors shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Fill Test Facility</span>
                </button>
              </div>

              {submitError && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Hospital Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. City General Hospital"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      disabled={isSubmitting}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Facility Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. MH-MUM-HOSP-001"
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value })}
                      disabled={isSubmitting}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Street Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full facility address"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Latitude (-90 to 90) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="e.g. 19.0760"
                      value={form.latitude}
                      onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                      disabled={isSubmitting}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Longitude (-180 to 180) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="e.g. 72.8777"
                      value={form.longitude}
                      onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                      disabled={isSubmitting}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Emergency Capabilities
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Level 1 Trauma, ICU, 24/7 ER, Cardiac Center"
                    value={form.emergencyCapability}
                    onChange={(e) => setForm({ ...form, emergencyCapability: e.target.value })}
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Operational Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as HospitalStatus })}
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  >
                    <option value="OPERATIONAL">OPERATIONAL</option>
                    <option value="BUSY">BUSY</option>
                    <option value="DIVERTING">DIVERTING</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 transition-colors shadow-xs"
                >
                  {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Registering...' : 'Register Facility'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Hospital Details Modal */}
      {selectedHospitalForDetails && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Building className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {selectedHospitalForDetails.name}
                  </h3>
                  <div className="text-2xs font-mono text-slate-500">
                    Code: {selectedHospitalForDetails.code}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHospitalForDetails(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs max-h-[80vh] overflow-y-auto">
              {/* Status and Location Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-2xs font-bold text-slate-500 uppercase tracking-wider block">
                    Operational Status
                  </span>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-2xs font-semibold ${
                      selectedHospitalForDetails.status === 'OPERATIONAL'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {selectedHospitalForDetails.status}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-2xs font-bold text-slate-500 uppercase tracking-wider block">
                    Coordinates (GPS)
                  </span>
                  <div className="font-mono text-2xs text-slate-700">
                    Lat: {selectedHospitalForDetails.latitude.toFixed(4)}, Lng: {selectedHospitalForDetails.longitude.toFixed(4)}
                  </div>
                </div>
              </div>

              {/* Facility Details */}
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-start gap-2 text-slate-700">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-900">Address: </span>
                    {selectedHospitalForDetails.address}
                  </div>
                </div>

                {selectedHospitalForDetails.phone && (
                  <div className="flex items-center gap-2 text-slate-700">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="font-semibold text-slate-900">Phone: </span>
                      {selectedHospitalForDetails.phone}
                    </div>
                  </div>
                )}

                {selectedHospitalForDetails.emergencyCapability && (
                  <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100 text-slate-800 space-y-0.5">
                    <span className="text-2xs font-bold text-emerald-800 uppercase tracking-wider block">
                      Emergency Capabilities
                    </span>
                    <p className="text-xs">{selectedHospitalForDetails.emergencyCapability}</p>
                  </div>
                )}
              </div>

              {/* Resource Capacity Breakdown */}
              <div className="border-t border-slate-100 pt-3 space-y-2">
                <span className="text-2xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>Real-Time Facility Resource Capacity</span>
                </span>

                {hospitalResources[selectedHospitalForDetails.id] &&
                hospitalResources[selectedHospitalForDetails.id].length > 0 ? (
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {hospitalResources[selectedHospitalForDetails.id].map((res) => (
                      <div
                        key={res.id}
                        className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center"
                      >
                        <div className="text-2xs font-bold text-slate-600">
                          {res.type === 'EMERGENCY_BEDS'
                            ? 'Emergency Beds'
                            : res.type === 'ICU'
                            ? 'ICU Capacity'
                            : res.type === 'OXYGEN'
                            ? 'Oxygen Supply'
                            : res.type}
                        </div>
                        <div className="text-sm font-extrabold text-slate-900 mt-1">
                          {res.availableQuantity} / {res.quantity}
                        </div>
                        <div className="text-3xs font-semibold text-emerald-600 mt-0.5">
                          Status: {res.status}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center text-slate-400 text-2xs">
                    No resources provisioned for this facility yet.
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-end bg-slate-50">
              <button
                type="button"
                onClick={() => setSelectedHospitalForDetails(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors shadow-2xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
