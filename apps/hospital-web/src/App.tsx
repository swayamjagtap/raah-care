import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { AuthProvider, ProtectedRoute } from '@raah/auth';
import { UserRole } from '@raah/shared-types';
import { HospitalLayout } from './layouts/HospitalLayout';
import { HospitalLoginPage } from './pages/HospitalLoginPage';
import { HospitalDashboardPage } from './pages/HospitalDashboardPage';
import { HospitalScannerPage } from './pages/HospitalScannerPage';
import { HospitalEmergenciesPage } from './pages/HospitalEmergenciesPage';
import { HospitalBedsPage } from './pages/HospitalBedsPage';
import { HospitalResourcesPage } from './pages/HospitalResourcesPage';
import { HospitalHandoverPage } from './pages/HospitalHandoverPage';
import { HospitalStaffPage } from './pages/HospitalStaffPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<HospitalLayout />}>
            <Route path="/login" element={<HospitalLoginPage />} />

            {/* Hospital & Doctor protected routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN]}>
                  <HospitalDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/emergencies"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN]}>
                  <HospitalEmergenciesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/beds"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN]}>
                  <HospitalBedsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/resources"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN]}>
                  <HospitalResourcesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/handover"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN]}>
                  <HospitalHandoverPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/cura-card-scan"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN]}>
                  <HospitalScannerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/scanner"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN]}>
                  <HospitalScannerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/staff"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DOCTOR, UserRole.HOSPITAL_ADMIN]}>
                  <HospitalStaffPage />
                </ProtectedRoute>
              }
            />

            {/* Root redirects to /dashboard */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
