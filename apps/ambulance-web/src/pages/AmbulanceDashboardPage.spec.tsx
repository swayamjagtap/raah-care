import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AmbulanceDashboardPage } from './AmbulanceDashboardPage';
import { useAuth } from '@raah/auth';
import { ambulancesApi, emergenciesApi } from '@raah/api-client';
import { UserRole } from '@raah/shared-types';

vi.mock('@raah/auth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@raah/api-client', () => ({
  ambulancesApi: {
    getById: vi.fn(),
    getAll: vi.fn(),
    updateStatus: vi.fn(),
  },
  emergenciesApi: {
    getAll: vi.fn(),
  },
  assignmentsApi: {
    accept: vi.fn(),
    updateStatus: vi.fn(),
  },
  handoversApi: {
    initiate: vi.fn(),
  },
}));

describe('AmbulanceDashboardPage Operational Readiness & Shift State', () => {
  const mockParamedicProfile = {
    id: 'paramedic-1',
    name: 'Paramedic Vikram Rao',
    email: 'paramedic.lead@raah-demo.internal',
    role: UserRole.PARAMEDIC,
    ambulanceId: 'amb-1',
    isActive: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      profile: mockParamedicProfile,
    } as any);
  });

  it('renders Paramedic Portal for PARAMEDIC role', () => {
    vi.mocked(ambulancesApi.getById).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'AVAILABLE',
      isAvailable: true,
    } as any);
    vi.mocked(emergenciesApi.getAll).mockResolvedValue({ data: [] } as any);

    render(<AmbulanceDashboardPage />);
    expect(screen.getByText('Paramedic Portal')).toBeInTheDocument();
  });

  it('renders Ambulance Portal for AMBULANCE_DRIVER role', () => {
    vi.mocked(useAuth).mockReturnValue({
      profile: {
        id: 'driver-1',
        name: 'Sam Wilson',
        email: 'sam@raah.care',
        role: UserRole.AMBULANCE_DRIVER,
        ambulanceId: 'amb-1',
        isActive: true,
      },
    } as any);
    vi.mocked(ambulancesApi.getById).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'AVAILABLE',
      isAvailable: true,
    } as any);
    vi.mocked(emergenciesApi.getAll).mockResolvedValue({ data: [] } as any);

    render(<AmbulanceDashboardPage />);
    expect(screen.getByText('Ambulance Portal')).toBeInTheDocument();
  });

  it('displays On Mission / Occupied when vehicle is AVAILABLE but has an active PATIENT_ONBOARD emergency', async () => {
    // Simulating the exact production discrepancy: stale isAvailable: true on vehicle, but active PATIENT_ONBOARD case
    vi.mocked(ambulancesApi.getById).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'AVAILABLE',
      isAvailable: true,
    } as any);

    vi.mocked(emergenciesApi.getAll).mockResolvedValue({
      data: [
        {
          id: 'case-2',
          caseNumber: 'RAAH-2026-000002',
          status: 'PATIENT_ONBOARD',
          priority: 'CRITICAL',
          incidentAddress: 'Marine Drive, Mumbai',
          symptoms: 'Acute chest pain with respiratory distress',
          assignments: [{ id: 'asgn-2', status: 'PATIENT_ONBOARD' }],
        },
      ],
    } as any);

    render(<AmbulanceDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Case #RAAH-2026-000002')).toBeInTheDocument();
    });

    // Shift Readiness metric must display On Mission / Occupied and NOT Available for Dispatch
    expect(screen.getByText('On Mission / Occupied')).toBeInTheDocument();
    expect(screen.queryByText('Available for Dispatch')).not.toBeInTheDocument();
    expect(screen.getByText(/Assigned to Case #RAAH-2026-000002/i)).toBeInTheDocument();
  });

  it('displays Available for Dispatch when vehicle is AVAILABLE and there is no active emergency', async () => {
    vi.mocked(ambulancesApi.getById).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'AVAILABLE',
      isAvailable: true,
    } as any);

    vi.mocked(emergenciesApi.getAll).mockResolvedValue({ data: [] } as any);

    render(<AmbulanceDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Available for Dispatch')).toBeInTheDocument();
    });

    expect(screen.getByText('No Active Mission')).toBeInTheDocument();
    expect(screen.queryByText('On Mission / Occupied')).not.toBeInTheDocument();
  });

  it('displays Out of Service when vehicle status is OUT_OF_SERVICE regardless of emergency state', async () => {
    vi.mocked(ambulancesApi.getById).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'OUT_OF_SERVICE',
      isAvailable: false,
    } as any);

    vi.mocked(emergenciesApi.getAll).mockResolvedValue({ data: [] } as any);

    render(<AmbulanceDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Out of Service')).toBeInTheDocument();
    });

    expect(screen.queryByText('Available for Dispatch')).not.toBeInTheDocument();
    expect(screen.getByText(/Vehicle maintenance or off-duty offline/i)).toBeInTheDocument();
  });
});
