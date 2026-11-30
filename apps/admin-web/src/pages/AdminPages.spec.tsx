import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AdminEmergenciesPage } from './AdminEmergenciesPage';
import { AdminAmbulancesPage } from './AdminAmbulancesPage';
import { AdminHospitalsPage } from './AdminHospitalsPage';
import { AdminUsersPage } from './AdminUsersPage';
import { AdminControlCentrePage } from './AdminControlCentrePage';
import { emergenciesApi, ambulancesApi, hospitalsApi, usersApi } from '@raah/api-client';

vi.mock('@raah/auth', () => ({
  useAuth: () => ({
    profile: {
      id: 'admin-1',
      role: 'SYSTEM_ADMIN',
      name: 'System Administrator',
    },
  }),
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
    create: vi.fn(),
    getResources: vi.fn(),
    createResource: vi.fn(),
  },
  usersApi: {
    create: vi.fn(),
    linkIdentity: vi.fn(),
  },
}));

describe('Admin Web Modular Pages', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(hospitalsApi.getAll).mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
    });
    vi.mocked(ambulancesApi.getAll).mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
    });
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
    it('renders informative empty state and Register Hospital button when 0 hospitals exist', async () => {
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
        expect(screen.getAllByRole('button', { name: /Register Hospital/i })).toHaveLength(2);
      });
    });

    it('opens registration modal, pre-populates with Fill Test Facility, and creates hospital', async () => {
      vi.mocked(hospitalsApi.getAll)
        .mockResolvedValueOnce({
          data: [],
          meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
        })
        .mockResolvedValueOnce({
          data: [
            {
              id: 'hosp-test-1',
              name: 'RAAH Demonstration Hospital',
              code: 'MH-MUM-TEST-001',
              address: 'Mumbai, Maharashtra, India — Demonstration Facility',
              latitude: 19.076,
              longitude: 72.8777,
              emergencyCapability: 'Demonstration ER, ICU, emergency intake',
              status: 'OPERATIONAL',
              phone: '+91-22-2675-0000',
              email: 'er@raah-hospital.internal',
              createdAt: '2026-11-30T00:00:00Z',
              updatedAt: '2026-11-30T00:00:00Z',
            },
          ] as any,
          meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
        });

      vi.mocked(hospitalsApi.create).mockResolvedValue({
        id: 'hosp-test-1',
        name: 'RAAH Demonstration Hospital',
        code: 'MH-MUM-TEST-001',
        address: 'Mumbai, Maharashtra, India — Demonstration Facility',
        latitude: 19.076,
        longitude: 72.8777,
        emergencyCapability: 'Demonstration ER, ICU, emergency intake',
        status: 'OPERATIONAL',
        phone: '+91-22-2675-0000',
        email: 'er@raah-hospital.internal',
        createdAt: '2026-11-30T00:00:00Z',
        updatedAt: '2026-11-30T00:00:00Z',
      });

      render(
        <MemoryRouter>
          <AdminHospitalsPage />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText('No Hospitals Registered in Network')).toBeInTheDocument();
      });

      // Click "Register Hospital" in the header
      const registerButtons = screen.getAllByRole('button', { name: /Register Hospital/i });
      fireEvent.click(registerButtons[0]);

      // Verify modal is open
      expect(screen.getByText('Register Healthcare Facility')).toBeInTheDocument();

      // Click "Fill Test Facility"
      const fillTestBtn = screen.getByRole('button', { name: /Fill Test Facility/i });
      fireEvent.click(fillTestBtn);

      // Verify form fields populated
      const nameInput = screen.getByPlaceholderText(/e\.g\. City General Hospital/i);
      expect(nameInput).toHaveValue('RAAH Demonstration Hospital');

      const codeInput = screen.getByPlaceholderText(/e\.g\. MH-MUM-HOSP-001/i);
      expect(codeInput).toHaveValue('MH-MUM-TEST-001');

      // Submit the form
      const submitBtn = screen.getByRole('button', { name: /^Register Facility$/i });
      fireEvent.click(submitBtn);

      // Verify API client was called with exact payload
      await waitFor(() => {
        expect(hospitalsApi.create).toHaveBeenCalledWith({
          name: 'RAAH Demonstration Hospital',
          code: 'MH-MUM-TEST-001',
          address: 'Mumbai, Maharashtra, India — Demonstration Facility',
          latitude: 19.076,
          longitude: 72.8777,
          emergencyCapability: 'Demonstration ER, ICU, emergency intake',
          status: 'OPERATIONAL',
          phone: '+91-22-2675-0000',
          email: 'er@raah-hospital.internal',
        });
      });

      // Verify success notification and updated hospital card
      await waitFor(() => {
        expect(
          screen.getByText(/Successfully registered hospital: RAAH Demonstration Hospital \(MH-MUM-TEST-001\)/i),
        ).toBeInTheDocument();
        expect(screen.getByText('Code: MH-MUM-TEST-001')).toBeInTheDocument();
      });
    });

    it('renders error message when hospital registration fails', async () => {
      vi.mocked(hospitalsApi.getAll).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
      });

      vi.mocked(hospitalsApi.create).mockRejectedValue(
        new Error("Hospital with code 'MH-MUM-TEST-001' already exists"),
      );

      render(
        <MemoryRouter>
          <AdminHospitalsPage />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText('No Hospitals Registered in Network')).toBeInTheDocument();
      });

      const registerButtons = screen.getAllByRole('button', { name: /Register Hospital/i });
      fireEvent.click(registerButtons[0]);

      // Fill test facility and submit
      fireEvent.click(screen.getByRole('button', { name: /Fill Test Facility/i }));
      fireEvent.click(screen.getByRole('button', { name: /^Register Facility$/i }));

      // Verify error displayed in modal
      await waitFor(() => {
        expect(
          screen.getByText("Hospital with code 'MH-MUM-TEST-001' already exists"),
        ).toBeInTheDocument();
      });
    });

    it('provisions only missing demo resources and displays them on hospital card', async () => {
      const mockHospital: any = {
        id: 'hosp-1',
        name: 'RAAH Demonstration Hospital',
        code: 'MH-MUM-TEST-001',
        address: 'Mumbai Demonstration Facility',
        latitude: 19.076,
        longitude: 72.8777,
        status: 'OPERATIONAL',
        emergencyCapability: 'Demonstration ER',
        createdAt: '2026-11-30T00:00:00Z',
        updatedAt: '2026-11-30T00:00:00Z',
      };

      vi.mocked(hospitalsApi.getAll).mockResolvedValue({
        data: [mockHospital],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      });

      // Initial state: only EMERGENCY_BEDS exists; ICU and OXYGEN are missing
      const initialResources: any[] = [
        {
          id: 'res-existing-1',
          hospitalId: 'hosp-1',
          type: 'EMERGENCY_BEDS',
          quantity: 10,
          availableQuantity: 10,
          status: 'AVAILABLE',
        },
      ];

      vi.mocked(hospitalsApi.getResources).mockResolvedValue(initialResources);
      vi.mocked(hospitalsApi.createResource).mockResolvedValue({
        id: 'res-new',
        hospitalId: 'hosp-1',
        type: 'ICU',
        quantity: 4,
        availableQuantity: 4,
        status: 'AVAILABLE',
      });

      render(
        <MemoryRouter>
          <AdminHospitalsPage />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText('RAAH Demonstration Hospital')).toBeInTheDocument();
      });

      // Initial resource displayed
      await waitFor(() => {
        expect(screen.getByText('ER Beds')).toBeInTheDocument();
      });

      const provisionBtn = screen.getByRole('button', { name: /Provision Demo Resources/i });
      expect(provisionBtn).toBeInTheDocument();

      // Click provision demo resources
      fireEvent.click(provisionBtn);

      await waitFor(() => {
        // Must NOT attempt to recreate EMERGENCY_BEDS
        expect(hospitalsApi.createResource).not.toHaveBeenCalledWith(
          'hosp-1',
          expect.objectContaining({ type: 'EMERGENCY_BEDS' }),
        );
        // Must create missing ICU and OXYGEN
        expect(hospitalsApi.createResource).toHaveBeenCalledWith('hosp-1', {
          type: 'ICU',
          quantity: 4,
          availableQuantity: 4,
          status: 'AVAILABLE',
        });
        expect(hospitalsApi.createResource).toHaveBeenCalledWith('hosp-1', {
          type: 'OXYGEN',
          quantity: 20,
          availableQuantity: 20,
          status: 'AVAILABLE',
        });
      });
    });

    it('handles duplicate prevention message when all demo resources already exist', async () => {
      const mockHospital: any = {
        id: 'hosp-1',
        name: 'RAAH Demonstration Hospital',
        code: 'MH-MUM-TEST-001',
        address: 'Mumbai Demonstration Facility',
        latitude: 19.076,
        longitude: 72.8777,
        status: 'OPERATIONAL',
        createdAt: '2026-11-30T00:00:00Z',
        updatedAt: '2026-11-30T00:00:00Z',
      };

      vi.mocked(hospitalsApi.getAll).mockResolvedValue({
        data: [mockHospital],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      });

      const allResources: any[] = [
        { id: '1', hospitalId: 'hosp-1', type: 'EMERGENCY_BEDS', quantity: 10, availableQuantity: 10, status: 'AVAILABLE' },
        { id: '2', hospitalId: 'hosp-1', type: 'ICU', quantity: 4, availableQuantity: 4, status: 'AVAILABLE' },
        { id: '3', hospitalId: 'hosp-1', type: 'OXYGEN', quantity: 20, availableQuantity: 20, status: 'AVAILABLE' },
      ];

      vi.mocked(hospitalsApi.getResources).mockResolvedValue(allResources);

      render(
        <MemoryRouter>
          <AdminHospitalsPage />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText('RAAH Demonstration Hospital')).toBeInTheDocument();
      });

      const provisionBtn = screen.getByRole('button', { name: /Provision Demo Resources/i });
      fireEvent.click(provisionBtn);

      await waitFor(() => {
        // No createResource calls made since all 3 exist
        expect(hospitalsApi.createResource).not.toHaveBeenCalled();
        expect(
          screen.getByText(/All demonstration resources are already provisioned/i),
        ).toBeInTheDocument();
      });
    });

    it('displays backend error message when resource creation fails', async () => {
      const mockHospital: any = {
        id: 'hosp-1',
        name: 'RAAH Demonstration Hospital',
        code: 'MH-MUM-TEST-001',
        address: 'Mumbai Demonstration Facility',
        latitude: 19.076,
        longitude: 72.8777,
        status: 'OPERATIONAL',
        createdAt: '2026-11-30T00:00:00Z',
        updatedAt: '2026-11-30T00:00:00Z',
      };

      vi.mocked(hospitalsApi.getAll).mockResolvedValue({
        data: [mockHospital],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      });

      vi.mocked(hospitalsApi.getResources).mockResolvedValue([]);
      vi.mocked(hospitalsApi.createResource).mockRejectedValue(
        new Error('Resource quota exceeded for facility'),
      );

      render(
        <MemoryRouter>
          <AdminHospitalsPage />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText('RAAH Demonstration Hospital')).toBeInTheDocument();
      });

      const provisionBtn = screen.getByRole('button', { name: /Provision Demo Resources/i });
      fireEvent.click(provisionBtn);

      await waitFor(() => {
        expect(
          screen.getByText('Resource quota exceeded for facility'),
        ).toBeInTheDocument();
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
      expect(screen.getByText('Demonstration Staff Records & Identity Mapping')).toBeInTheDocument();
      expect(screen.getByText('Dr. Ayesha Sen')).toBeInTheDocument();
      expect(screen.getByText('Paramedic Vikram Rao')).toBeInTheDocument();
    });

    it('opens link modal, fills Dr. Ayesha Sen preset, and links identity successfully', async () => {
      vi.mocked(usersApi.linkIdentity).mockResolvedValue({
        id: '08ceed0a-1526-4dbf-b483-25b08c006542',
        supabaseId: '3d3f247f-3065-4733-b66c-341328fcfce7',
        role: 'HOSPITAL_ADMIN',
      });

      render(
        <MemoryRouter>
          <AdminUsersPage />
        </MemoryRouter>,
      );

      // Click "Link Staff Identity" in header
      const linkBtn = screen.getByRole('button', { name: /Link Staff Identity/i });
      fireEvent.click(linkBtn);

      // Verify modal is open
      expect(screen.getByText('Link Staff Supabase Identity')).toBeInTheDocument();

      // Click Dr. Ayesha Sen preset
      const presetBtn = screen.getByRole('button', { name: /Dr\. Ayesha Sen/i });
      fireEvent.click(presetBtn);

      // Verify inputs populated
      const userIdInput = screen.getByPlaceholderText(/e\.g\. 08ceed0a-1526-4dbf-b483-25b08c006542/i);
      expect(userIdInput).toHaveValue('08ceed0a-1526-4dbf-b483-25b08c006542');

      const supabaseInput = screen.getByPlaceholderText(/e\.g\. 3d3f247f-3065-4733-b66c-341328fcfce7/i);
      expect(supabaseInput).toHaveValue('3d3f247f-3065-4733-b66c-341328fcfce7');

      // Submit link form
      const submitBtn = screen.getByRole('button', { name: /Confirm & Link Identity/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(usersApi.linkIdentity).toHaveBeenCalledWith(
          '08ceed0a-1526-4dbf-b483-25b08c006542',
          '3d3f247f-3065-4733-b66c-341328fcfce7',
        );
      });

      // Verify success message
      await waitFor(() => {
        expect(screen.getByText(/Identity linked successfully/i)).toBeInTheDocument();
      });
    });

    it('validates UUID format before linking', async () => {
      render(
        <MemoryRouter>
          <AdminUsersPage />
        </MemoryRouter>,
      );

      const linkBtn = screen.getByRole('button', { name: /Link Staff Identity/i });
      fireEvent.click(linkBtn);

      // Enter invalid UUID
      const userIdInput = screen.getByPlaceholderText(/e\.g\. 08ceed0a-1526-4dbf-b483-25b08c006542/i);
      fireEvent.change(userIdInput, { target: { value: 'invalid-id' } });

      const supabaseInput = screen.getByPlaceholderText(/e\.g\. 3d3f247f-3065-4733-b66c-341328fcfce7/i);
      fireEvent.change(supabaseInput, { target: { value: '3d3f247f-3065-4733-b66c-341328fcfce7' } });

      const submitBtn = screen.getByRole('button', { name: /Confirm & Link Identity/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/Invalid PostgreSQL User ID: Must be a valid UUID/i)).toBeInTheDocument();
        expect(usersApi.linkIdentity).not.toHaveBeenCalled();
      });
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
