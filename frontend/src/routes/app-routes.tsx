import { Route, Routes } from 'react-router';
import { AppLayout } from '../layout/app-layout';
import { ActivateAccountPage } from '../pages/activate-account-page';
import { ClientDetailPage } from '../pages/client-detail-page';
import { ClientVehiclesPage } from '../pages/client-vehicles-page';
import { ClientsPage } from '../pages/clients-page';
import { DiagnosticTypeDetailPage } from '../pages/diagnostic-type-detail-page';
import { DiagnosticTypesPage } from '../pages/diagnostic-types-page';
import { LoginPage } from '../pages/login-page';
import { NewClientPage } from '../pages/new-client-page';
import { NewDiagnosticTypePage } from '../pages/new-diagnostic-type-page';
import { NewOrderPage } from '../pages/new-order-page';
import { NewPasswordPage } from '../pages/new-password-page';
import { NewVehiclePage } from '../pages/new-vehicle-page';
import { NotFoundPage } from '../pages/not-found-page';
import { OrderDetailPage } from '../pages/order-detail-page';
import { PasswordRecoveryPage } from '../pages/password-recovery-page';
import { ProfilePage } from '../pages/profile-page';
import { VehicleDetailPage } from '../pages/vehicle-detail-page';
import { VehiclesPage } from '../pages/vehicles-page';
import { WorkshopDashboardPage } from '../pages/workshop-dashboard-page';
import { HomeRedirect } from './home-redirect';
import { RequireRole } from './require-role';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomeRedirect />} />
        <Route path="iniciar-sesion" element={<LoginPage />} />
        <Route path="recuperar-contrasena" element={<PasswordRecoveryPage />} />
        <Route path="nueva-contrasena" element={<NewPasswordPage />} />
        <Route path="activar-cuenta" element={<ActivateAccountPage />} />
        <Route
          path="perfil"
          element={
            <RequireRole>
              <ProfilePage />
            </RequireRole>
          }
        />
        <Route
          path="taller"
          element={
            <RequireRole role="TALLER">
              <WorkshopDashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="taller/clientes"
          element={
            <RequireRole role="TALLER">
              <ClientsPage />
            </RequireRole>
          }
        />
        <Route
          path="taller/clientes/nuevo"
          element={
            <RequireRole role="TALLER">
              <NewClientPage />
            </RequireRole>
          }
        />
        <Route
          path="taller/clientes/:id"
          element={
            <RequireRole role="TALLER">
              <ClientDetailPage />
            </RequireRole>
          }
        />
        <Route
          path="taller/clientes/:id/vehiculos/nuevo"
          element={
            <RequireRole role="TALLER">
              <NewVehiclePage />
            </RequireRole>
          }
        />
        <Route
          path="taller/vehiculos"
          element={
            <RequireRole role="TALLER">
              <VehiclesPage />
            </RequireRole>
          }
        />
        <Route
          path="taller/vehiculos/:id"
          element={
            <RequireRole role="TALLER">
              <VehicleDetailPage />
            </RequireRole>
          }
        />
        <Route
          path="taller/vehiculos/:id/ordenes/nueva"
          element={
            <RequireRole role="TALLER">
              <NewOrderPage />
            </RequireRole>
          }
        />
        <Route
          path="taller/ordenes/:id"
          element={
            <RequireRole role="TALLER">
              <OrderDetailPage />
            </RequireRole>
          }
        />
        <Route
          path="taller/diagnosticos"
          element={
            <RequireRole role="TALLER">
              <DiagnosticTypesPage />
            </RequireRole>
          }
        />
        <Route
          path="taller/diagnosticos/nuevo"
          element={
            <RequireRole role="TALLER">
              <NewDiagnosticTypePage />
            </RequireRole>
          }
        />
        <Route
          path="taller/diagnosticos/:id"
          element={
            <RequireRole role="TALLER">
              <DiagnosticTypeDetailPage />
            </RequireRole>
          }
        />
        <Route
          path="cliente"
          element={
            <RequireRole role="CLIENTE">
              <ClientVehiclesPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
