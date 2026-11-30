import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { AmbulanceLayout } from '../layouts/AmbulanceLayout';
import { AmbulanceMissionsPage } from './AmbulanceMissionsPage';
import { AmbulanceNavigationPage } from './AmbulanceNavigationPage';
import { AmbulanceHandoverPage } from './AmbulanceHandoverPage';
import { AmbulanceHistoryPage } from './AmbulanceHistoryPage';
import { AmbulanceVehiclePage } from './AmbulanceVehiclePage';
import { AmbulanceScannerPage } from './AmbulanceScannerPage';
import { useAuth } from '@raah/auth';
import { UserRole } from '@raah/shared-types';

vi.mock('@raah/auth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@raah/api-client', () => ({
  ambulancesApi: {
    getAll: vi.fn().mockResolvedValue({ data: [] }),
    getById: vi.fn().mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'AVAILABLE',
    }),
    updateStatus: vi.fn().mockResolvedValue({}),
  },
  emergenciesApi: {
    getAll: vi.fn().mockResolvedValue({ data: [] }),
    updateStatus: vi.fn().mockResolvedValue({}),
  },
  assignmentsApi: {
    updateStatus: vi.fn().mockResolvedValue({}),
  },
  handoversApi: {
    initiate: vi.fn().mockResolvedValue({}),
    getActiveForCase: vi.fn().mockResolvedValue(null),
  },
  hospitalsApi: {
    getAll: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

describe('Ambulance Portal Navigation & Routes', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      profile: {
        id: 'paramedic-1',
        name: 'Paramedic Vikram Rao',
        email: 'paramedic.lead@raah-demo.internal',
        role: UserRole.PARAMEDIC,
        ambulanceId: 'amb-1',
        isActive: true,
      },
      signOut: vi.fn(),
    } as any);
  });

  it('renders AmbulanceMissionsPage when navigating to /missions', async () => {
    render(
      <MemoryRouter initialEntries={['/missions']}>
        <Routes>
          <Route element={<AmbulanceLayout />}>
            <Route path="/missions" element={<AmbulanceMissionsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Emergency Missions & Dispatches/i)).toBeInTheDocument();
  });

  it('renders AmbulanceNavigationPage when navigating to /navigation', async () => {
    render(
      <MemoryRouter initialEntries={['/navigation']}>
        <Routes>
          <Route element={<AmbulanceLayout />}>
            <Route path="/navigation" element={<AmbulanceNavigationPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Turn-by-Turn Emergency Navigation/i)).toBeInTheDocument();
  });

  it('renders AmbulanceHandoverPage when navigating to /handover', async () => {
    render(
      <MemoryRouter initialEntries={['/handover']}>
        <Routes>
          <Route element={<AmbulanceLayout />}>
            <Route path="/handover" element={<AmbulanceHandoverPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Digital Clinical Handover/i)).toBeInTheDocument();
  });

  it('renders AmbulanceHistoryPage when navigating to /history', async () => {
    render(
      <MemoryRouter initialEntries={['/history']}>
        <Routes>
          <Route element={<AmbulanceLayout />}>
            <Route path="/history" element={<AmbulanceHistoryPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Mission & Transport History/i)).toBeInTheDocument();
  });

  it('renders AmbulanceVehiclePage when navigating to /vehicle', async () => {
    render(
      <MemoryRouter initialEntries={['/vehicle']}>
        <Routes>
          <Route element={<AmbulanceLayout />}>
            <Route path="/vehicle" element={<AmbulanceVehiclePage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Vehicle Status & Readiness/i)).toBeInTheDocument();
    expect(await screen.findByText(/RAAH-SMOKE-01/i)).toBeInTheDocument();
  });

  it('renders AmbulanceScannerPage when navigating to /scanner', async () => {
    render(
      <MemoryRouter initialEntries={['/scanner']}>
        <Routes>
          <Route element={<AmbulanceLayout />}>
            <Route path="/scanner" element={<AmbulanceScannerPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Cura Card Verification Scanner/i)).toBeInTheDocument();
  });
});
