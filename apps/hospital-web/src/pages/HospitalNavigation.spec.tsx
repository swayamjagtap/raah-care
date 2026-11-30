import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { HospitalLayout } from '../layouts/HospitalLayout';
import { HospitalBedsPage } from './HospitalBedsPage';
import { HospitalResourcesPage } from './HospitalResourcesPage';
import { HospitalStaffPage } from './HospitalStaffPage';
import { HospitalEmergenciesPage } from './HospitalEmergenciesPage';
import { HospitalHandoverPage } from './HospitalHandoverPage';
import { HospitalScannerPage } from './HospitalScannerPage';
import { useAuth } from '@raah/auth';
import { UserRole } from '@raah/shared-types';

vi.mock('@raah/auth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@raah/api-client', () => ({
  hospitalsApi: {
    getAll: vi.fn().mockResolvedValue({ data: [] }),
    getResources: vi.fn().mockResolvedValue([
      { id: 'res-1', type: 'EMERGENCY_BEDS', status: 'AVAILABLE', quantity: 10, availableQuantity: 10 },
      { id: 'res-2', type: 'ICU', status: 'AVAILABLE', quantity: 4, availableQuantity: 4 },
      { id: 'res-3', type: 'OXYGEN', status: 'AVAILABLE', quantity: 20, availableQuantity: 20 },
    ]),
  },
  emergenciesApi: {
    getAll: vi.fn().mockResolvedValue({ data: [] }),
  },
  handoversApi: {
    getActiveForCase: vi.fn().mockResolvedValue(null),
    complete: vi.fn().mockResolvedValue({}),
  },
}));

describe('Hospital Portal Navigation & Routes', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      profile: {
        id: 'admin-1',
        name: 'Dr. Ayesha Sen',
        email: 'hospital.admin@raah-demo.internal',
        role: UserRole.HOSPITAL_ADMIN,
        hospitalId: 'hosp-1',
        isActive: true,
      },
      signOut: vi.fn(),
    } as any);
  });

  it('renders HospitalBedsPage when navigating to /beds', async () => {
    render(
      <MemoryRouter initialEntries={['/beds']}>
        <Routes>
          <Route element={<HospitalLayout />}>
            <Route path="/beds" element={<HospitalBedsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Bed Capacity & Inpatient Allocation/i)).toBeInTheDocument();
    expect(await screen.findByText(/EMERGENCY BEDS/i)).toBeInTheDocument();
  });

  it('renders HospitalResourcesPage when navigating to /resources', async () => {
    render(
      <MemoryRouter initialEntries={['/resources']}>
        <Routes>
          <Route element={<HospitalLayout />}>
            <Route path="/resources" element={<HospitalResourcesPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Clinical Resources & Equipment/i)).toBeInTheDocument();
    expect(await screen.findByText(/OXYGEN/i)).toBeInTheDocument();
  });

  it('renders HospitalStaffPage when navigating to /staff', async () => {
    render(
      <MemoryRouter initialEntries={['/staff']}>
        <Routes>
          <Route element={<HospitalLayout />}>
            <Route path="/staff" element={<HospitalStaffPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Clinical Staff & Emergency Roster/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Dr. Ayesha Sen/i).length).toBeGreaterThanOrEqual(1);
  });

  it('renders HospitalEmergenciesPage when navigating to /emergencies', async () => {
    render(
      <MemoryRouter initialEntries={['/emergencies']}>
        <Routes>
          <Route element={<HospitalLayout />}>
            <Route path="/emergencies" element={<HospitalEmergenciesPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Incoming Emergency Cases/i)).toBeInTheDocument();
  });

  it('renders HospitalHandoverPage when navigating to /handover', async () => {
    render(
      <MemoryRouter initialEntries={['/handover']}>
        <Routes>
          <Route element={<HospitalLayout />}>
            <Route path="/handover" element={<HospitalHandoverPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Digital Clinical Handover Queue/i)).toBeInTheDocument();
  });

  it('renders HospitalScannerPage when navigating to /scanner as HOSPITAL_ADMIN', async () => {
    render(
      <MemoryRouter initialEntries={['/scanner']}>
        <Routes>
          <Route element={<HospitalLayout />}>
            <Route path="/scanner" element={<HospitalScannerPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Cura Card Verification Scanner/i)).toBeInTheDocument();
  });
});
