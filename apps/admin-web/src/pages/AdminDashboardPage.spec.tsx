import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AdminDashboardPage } from './AdminDashboardPage';
import { useAuth } from '@raah/auth';
import { UserRole } from '@raah/shared-types';
import { emergenciesApi, ambulancesApi, hospitalsApi } from '@raah/api-client';

vi.mock('@raah/auth', () => ({
  useAuth: vi.fn(),
}));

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

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(emergenciesApi.getAll).mockResolvedValue({
      data: [
        {
          id: 'case-1',
          caseNumber: 'CASE-001',
          priority: 'CRITICAL',
          status: 'DISPATCHING',
          incidentAddress: 'MG Road, Pune',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ] as any,
      meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
    });
    vi.mocked(ambulancesApi.getAll).mockResolvedValue({
      data: [
        {
          id: 'amb-1',
          registrationNumber: 'MH01-AMB-001',
          callSign: 'RAAH-SMOKE-01',
          type: 'BLS',
          status: 'AVAILABLE',
          isAvailable: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ] as any,
      meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
    });
    vi.mocked(hospitalsApi.getAll).mockResolvedValue({
      data: [] as any,
      meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
    });
  });

  it('renders Dispatcher Dashboard for DISPATCHER role with live metrics', async () => {
    vi.mocked(useAuth).mockReturnValue({
      profile: {
        id: 'disp-1',
        name: 'Officer John',
        email: 'dispatcher@raah.care',
        role: UserRole.DISPATCHER,
        isActive: true,
      },
    } as any);

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Dispatcher Dashboard')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Emergency intake, assisted triage, ambulance coordination, and hospital destination management.',
      ),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('1 Active Cases')).toBeInTheDocument();
      expect(screen.getByText('1 Unit Deployed')).toBeInTheDocument();
      expect(screen.getByText('0 Connected')).toBeInTheDocument();
      expect(screen.getByText('N/A')).toBeInTheDocument();
    });
  });

  it('renders Admin Dashboard for SYSTEM_ADMIN role', async () => {
    vi.mocked(useAuth).mockReturnValue({
      profile: {
        id: 'admin-sys-1',
        name: 'Sys Admin Dave',
        email: 'sysadmin@raah.care',
        role: UserRole.SYSTEM_ADMIN,
        isActive: true,
      },
    } as any);

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('1 Active Cases')).toBeInTheDocument();
    });
  });

  it('correctly calculates numeric On Mission count when vehicle status is PATIENT_ONBOARD', async () => {
    vi.mocked(useAuth).mockReturnValue({
      profile: {
        id: 'admin-1',
        name: 'Admin',
        role: UserRole.SYSTEM_ADMIN,
        isActive: true,
      },
    } as any);

    vi.mocked(ambulancesApi.getAll).mockResolvedValue({
      data: [
        {
          id: 'amb-1',
          registrationNumber: 'MH01-AMB-001',
          callSign: 'RAAH-SMOKE-01',
          type: 'BLS',
          status: 'PATIENT_ONBOARD',
          isAvailable: false,
        },
      ] as any,
      meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
    });

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      // Must render "0 Available / 1 On Mission" (and NOT "[object Object]")
      expect(screen.getByText('0 Available / 1 On Mission')).toBeInTheDocument();
      expect(screen.queryByText(/\[object Object\]/)).not.toBeInTheDocument();
    });
  });
});


