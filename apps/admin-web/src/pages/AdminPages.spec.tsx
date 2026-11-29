import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AdminEmergenciesPage } from './AdminEmergenciesPage';
import { AdminAmbulancesPage } from './AdminAmbulancesPage';
import { AdminHospitalsPage } from './AdminHospitalsPage';
import { AdminUsersPage } from './AdminUsersPage';
import { AdminControlCentrePage } from './AdminControlCentrePage';
import { emergenciesApi, ambulancesApi, hospitalsApi } from '@raah/api-client';

vi.mock('@raah/api-client', () => ({
  emergenciesApi: {
    getAll: vi.fn(),
  },
  ambulancesApi: {
    getAll: vi.fn(),
  },
  hospitalsApi: {
    getAll: vi.fn(),
  },
}));

describe('Admin Web Modular Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AdminEmergenciesPage', () => {
    it('renders emergency cases table when records exist', async () => {
      vi.mocked(emergenciesApi.getAll).mockResolvedValue({
        data: [
          {
            id: 'emg-1',
            caseNumber: 'CASE-2026-99',
            priority: 'CRITICAL',
            status: 'DISPATCHING',
            incidentAddress: 'Connaught Place, Delhi',
            symptoms: 'Chest pain and shortness of breath',
            createdAt: '2026-11-29T10:00:00Z',
            updatedAt: '2026-11-29T10:00:00Z',
          },
        ] as any,
        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      });

      render(
        <MemoryRouter>
          <AdminEmergenciesPage />
        </MemoryRouter>,
      );

      expect(screen.getByText('Emergency Incidents')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByText('CASE-2026-99')).toBeInTheDocument();
        expect(screen.getByText('CRITICAL')).toBeInTheDocument();
        expect(screen.getByText('DISPATCHING')).toBeInTheDocument();
        expect(screen.getByText('Connaught Place, Delhi')).toBeInTheDocument();
      });
    });

    it('renders empty state when no emergency cases exist', async () => {
      vi.mocked(emergenciesApi.getAll).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
      });

      render(
        <MemoryRouter>
          <AdminEmergenciesPage />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText('No Emergency Cases Found')).toBeInTheDocument();
      });
    });
  });

  describe('AdminAmbulancesPage', () => {
    it('renders fleet cards with vehicle details', async () => {
      vi.mocked(ambulancesApi.getAll).mockResolvedValue({
        data: [
          {
            id: 'amb-1',
            registrationNumber: 'MH01-AMB-001',
            callSign: 'RAAH-SMOKE-01',
            type: 'BLS',
            status: 'AVAILABLE',
            isAvailable: true,
            baseHospital: { id: 'hosp-1', name: 'City Hospital', code: 'CITY01', status: 'OPERATIONAL' },
            crew: [{ id: 'user-1', name: 'Dan Driver', role: 'AMBULANCE_DRIVER' }],
            createdAt: '2026-11-29T10:00:00Z',
            updatedAt: '2026-11-29T10:00:00Z',
          },
        ] as any,
        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      });

      render(
        <MemoryRouter>
          <AdminAmbulancesPage />
        </MemoryRouter>,
      );

      expect(screen.getByText('Emergency Fleet Management')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByText('RAAH-SMOKE-01')).toBeInTheDocument();
        expect(screen.getByText('MH01-AMB-001')).toBeInTheDocument();
        expect(screen.getByText('Available / Ready for Dispatch')).toBeInTheDocument();
        expect(screen.getByText('Dan Driver (AMBULANCE_DRIVER)')).toBeInTheDocument();
      });
    });

    it('accurately represents PATIENT_ONBOARD as Occupied / Patient Onboard (unavailable for dispatch)', async () => {
      vi.mocked(ambulancesApi.getAll).mockResolvedValue({
        data: [
          {
            id: 'amb-1',
            registrationNumber: 'MH01-AMB-001',
            callSign: 'RAAH-SMOKE-01',
            type: 'BLS',
            status: 'PATIENT_ONBOARD',
            isAvailable: false,
            createdAt: '2026-11-29T10:00:00Z',
            updatedAt: '2026-11-29T10:00:00Z',
          },
        ] as any,
        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      });

      render(
        <MemoryRouter>
          <AdminAmbulancesPage />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText('Occupied / Patient Onboard')).toBeInTheDocument();
        expect(screen.getByText('PATIENT ONBOARD')).toBeInTheDocument();
      });
    });
  });

  describe('AdminHospitalsPage', () => {
    it('renders informative empty state when 0 hospitals exist', async () => {
      vi.mocked(hospitalsApi.getAll).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
      });

      render(
        <MemoryRouter>
          <AdminHospitalsPage />
        </MemoryRouter>,
      );

      expect(screen.getByText('Hospital Network')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByText('No Hospitals Registered in Network')).toBeInTheDocument();
        expect(screen.getByText(/Hospital Integration Architecture Reference/i)).toBeInTheDocument();
      });
    });
  });

  describe('AdminUsersPage', () => {
    it('renders staff provisioning notice and role reference', () => {
      render(
        <MemoryRouter>
          <AdminUsersPage />
        </MemoryRouter>,
      );

      expect(screen.getByText('Staff & User Management')).toBeInTheDocument();
      expect(screen.getByText('Portal Provisioning Interface Pending')).toBeInTheDocument();
      expect(screen.getByText('System Admin')).toBeInTheDocument();
      expect(screen.getByText('Dispatcher')).toBeInTheDocument();
      expect(screen.getByText('Ambulance Driver')).toBeInTheDocument();
      expect(screen.getByText('Paramedic')).toBeInTheDocument();
    });
  });

  describe('AdminControlCentrePage', () => {
    it('renders CAD overview with real telemetry', async () => {
      vi.mocked(emergenciesApi.getAll).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
      });
      vi.mocked(ambulancesApi.getAll).mockResolvedValue({
        data: [
          {
            id: 'amb-1',
            callSign: 'ALS-01',
            registrationNumber: 'MH-12-100',
            type: 'ALS',
            status: 'AVAILABLE',
            isAvailable: true,
            createdAt: '2026-11-29T10:00:00Z',
            updatedAt: '2026-11-29T10:00:00Z',
          },
        ] as any,
        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      });
      vi.mocked(hospitalsApi.getAll).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
      });

      render(
        <MemoryRouter>
          <AdminControlCentrePage />
        </MemoryRouter>,
      );

      expect(screen.getByText('Unified Control Centre')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByText('ALS-01')).toBeInTheDocument();
        expect(screen.getByText('0 Facilities Connected')).toBeInTheDocument();
      });
    });
  });
});
