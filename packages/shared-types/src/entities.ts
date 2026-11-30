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
  resources?: Array<{
    id: string;
    type: string;
    status: string;
    quantity: number;
  }>;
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

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
