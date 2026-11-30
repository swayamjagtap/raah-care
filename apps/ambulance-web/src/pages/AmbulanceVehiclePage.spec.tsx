import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AmbulanceVehiclePage } from './AmbulanceVehiclePage';
import { useAuth } from '@raah/auth';
import { ambulancesApi } from '@raah/api-client';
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
}));

describe('AmbulanceVehiclePage Status Transition Rules', () => {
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
      signOut: vi.fn(),
    } as any);
  });

  it('allows only ASSIGNED and OUT_OF_SERVICE when vehicle is AVAILABLE', async () => {
    vi.mocked(ambulancesApi.getById).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'AVAILABLE',
      fuelLevel: 90,
      equipmentStatus: { defibrillator: 'PASS', oxygen: 'PASS' },
    } as any);

    render(
      <MemoryRouter>
        <AmbulanceVehiclePage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('RAAH-SMOKE-01')).toBeInTheDocument();
    });

    // Check direct actionable buttons under Legitimate Next Actions
    const actionButtons = screen.getAllByRole('button', { name: /^ASSIGNED$/i });
    expect(actionButtons.length).toBeGreaterThanOrEqual(1);

    const outOfServiceButtons = screen.getAllByRole('button', { name: /^OUT OF SERVICE$/i });
    expect(outOfServiceButtons.length).toBeGreaterThanOrEqual(1);

    // Lifecycle matrix check:
    const outOfServiceMatrixBtn = screen.getByTitle(/Click to transition to OUT_OF_SERVICE/i);
    expect(outOfServiceMatrixBtn).not.toBeDisabled();

    // EN_ROUTE, AT_SCENE, PATIENT_ONBOARD, TRANSPORTING should be marked unavailable and disabled
    expect(screen.getByRole('button', { name: /EN ROUTE \(Unavailable\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /AT SCENE \(Unavailable\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /PATIENT ONBOARD \(Unavailable\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /TRANSPORTING \(Unavailable\)/i })).toBeDisabled();
  });

  it('allows only TRANSPORTING and OUT_OF_SERVICE when vehicle is PATIENT_ONBOARD', async () => {
    vi.mocked(ambulancesApi.getById).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'PATIENT_ONBOARD',
      fuelLevel: 85,
      equipmentStatus: { defibrillator: 'PASS', oxygen: 'PASS' },
    } as any);

    render(
      <MemoryRouter>
        <AmbulanceVehiclePage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('RAAH-SMOKE-01')).toBeInTheDocument();
    });

    // Allowed actions
    expect(screen.getAllByRole('button', { name: /^TRANSPORTING$/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: /^OUT OF SERVICE$/i }).length).toBeGreaterThanOrEqual(1);

    // Disallowed actions: AVAILABLE, EN_ROUTE, AT_SCENE should be disabled
    expect(screen.getByRole('button', { name: /AVAILABLE \(Unavailable\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /EN ROUTE \(Unavailable\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /AT SCENE \(Unavailable\)/i })).toBeDisabled();
  });

  it('allows only AVAILABLE when vehicle is OUT_OF_SERVICE', async () => {
    vi.mocked(ambulancesApi.getById).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'OUT_OF_SERVICE',
      fuelLevel: 70,
      equipmentStatus: { defibrillator: 'PASS', oxygen: 'PASS' },
    } as any);

    render(
      <MemoryRouter>
        <AmbulanceVehiclePage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('RAAH-SMOKE-01')).toBeInTheDocument();
    });

    // Allowed action
    expect(screen.getAllByRole('button', { name: /^AVAILABLE$/i }).length).toBeGreaterThanOrEqual(1);

    // Disallowed: EN_ROUTE, AT_SCENE, PATIENT_ONBOARD, TRANSPORTING
    expect(screen.getByRole('button', { name: /EN ROUTE \(Unavailable\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /AT SCENE \(Unavailable\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /PATIENT ONBOARD \(Unavailable\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /TRANSPORTING \(Unavailable\)/i })).toBeDisabled();
  });

  it('invokes ambulancesApi.updateStatus when an allowed transition is triggered', async () => {
    vi.mocked(ambulancesApi.getById).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'PATIENT_ONBOARD',
      fuelLevel: 85,
      equipmentStatus: { defibrillator: 'PASS', oxygen: 'PASS' },
    } as any);

    vi.mocked(ambulancesApi.updateStatus).mockResolvedValue({
      id: 'amb-1',
      callSign: 'RAAH-SMOKE-01',
      registrationNumber: 'MH-01-RAAH-9901',
      type: 'ALS',
      status: 'TRANSPORTING',
      fuelLevel: 85,
      equipmentStatus: { defibrillator: 'PASS', oxygen: 'PASS' },
    } as any);

    render(
      <MemoryRouter>
        <AmbulanceVehiclePage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('RAAH-SMOKE-01')).toBeInTheDocument();
    });

    // Click the first TRANSPORTING button (Legitimate Next Actions)
    const actionButtons = screen.getAllByRole('button', { name: /^TRANSPORTING$/i });
    fireEvent.click(actionButtons[0]);

    await waitFor(() => {
      expect(ambulancesApi.updateStatus).toHaveBeenCalledWith('amb-1', 'TRANSPORTING');
    });
  });
});
