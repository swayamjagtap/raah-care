export type AmbulanceType = 'BLS' | 'ALS' | 'PATIENT_TRANSPORT' | 'NEONATAL' | 'OTHER';

export type AmbulanceStatus =
  | 'AVAILABLE'
  | 'ASSIGNED'
  | 'EN_ROUTE'
  | 'AT_SCENE'
  | 'PATIENT_ONBOARD'
  | 'TRANSPORTING'
  | 'OUT_OF_SERVICE';

export type HospitalStatus = 'OPERATIONAL' | 'BUSY' | 'DIVERTING' | 'CLOSED';

export type ResourceType =
  | 'ICU'
  | 'EMERGENCY_BEDS'
  | 'OXYGEN'
  | 'VENTILATORS'
  | 'BLOOD_BANK'
  | 'CT_SCAN'
  | 'MRI'
  | 'CARDIAC_CARE'
  | 'TRAUMA_CARE'
  | 'OPERATING_ROOM'
  | 'OTHER';

export type ResourceStatus =
  | 'AVAILABLE'
  | 'LOW_STOCK'
  | 'UNAVAILABLE'
  | 'MAINTENANCE';

export interface HospitalResource {
  id: string;
  hospitalId: string;
  type: ResourceType;
  status: ResourceStatus;
  quantity: number;
  availableQuantity: number;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateHospitalResourcePayload {
  type: ResourceType;
  status?: ResourceStatus;
  quantity: number;
  availableQuantity: number;
  notes?: string;
}

export interface Ambulance {
  id: string;
  registrationNumber: string;
  callSign: string;
  type: AmbulanceType;
  status: AmbulanceStatus;
  currentLatitude?: number | null;
  currentLongitude?: number | null;
  isAvailable: boolean;
  hospitalId?: string | null;
  baseHospital?: {
    id: string;
    name: string;
    code: string;
    status: HospitalStatus;
  } | null;
  crew?: Array<{
    id: string;
    name: string;
    role: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface Hospital {
  id: string;
  name: string;
  code: string;
  address: string;
  latitude: number;
  longitude: number;
  emergencyCapability?: string | null;
  status: HospitalStatus;
  phone?: string | null;
  email?: string | null;
  resources?: HospitalResource[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateHospitalPayload {
  name: string;
  code: string;
  address: string;
  latitude: number;
  longitude: number;
  emergencyCapability?: string;
  status?: HospitalStatus;
  phone?: string;
  email?: string;
}

export interface CreateAmbulancePayload {
  registrationNumber: string;
  callSign: string;
  type?: AmbulanceType;
  baseHospitalId?: string;
  currentLatitude?: number;
  currentLongitude?: number;
  isAvailable?: boolean;
}

export interface CreateUserPayload {
  name: string;
  email?: string;
  phone?: string;
  role?: string;
  hospitalId?: string;
  ambulanceId?: string;
  supabaseId?: string;
}

export interface HandoverVitals {
  heartRate?: number;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  respiratoryRate?: number;
  oxygenSaturation?: number;
  temperature?: number;
  glasgowComaScale?: number;
  bloodGlucose?: number;
  painScore?: number;
}

export interface HandoverRecord {
  id: string;
  caseId: string;
  status: string;
  clinicalSummary?: string | null;
  patientCondition?: string | null;
  vitals?: HandoverVitals | null;
  notes?: string | null;
  paramedicId?: string | null;
  doctorId?: string | null;
  receivingHospitalId?: string | null;
  initiatedAt?: string;
  completedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  case?: {
    id: string;
    caseNumber: string;
    status: string;
    priority: string;
    incidentAddress?: string | null;
    patient?: {
      id: string;
      fullName: string;
      bloodGroup?: string | null;
      allergies?: string | null;
      emergencyContact?: string | null;
    } | null;
  };
  paramedic?: {
    id: string;
    name: string;
    role: string;
  } | null;
  doctor?: {
    id: string;
    name: string;
    role: string;
  } | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
