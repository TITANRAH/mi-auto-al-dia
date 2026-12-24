import { Route, Routes } from 'react-router';
import { AppLayout } from '../layout/app-layout';
import { ActivateAccountPage } from '../pages/activate-account-page';
import { ClientDetailPage } from '../pages/client-detail-page';
import { ClientVehiclesPage } from '../pages/client-vehicles-page';
import { ClientsPage } from '../pages/clients-page';
import { LoginPage } from '../pages/login-page';
import { NewClientPage } from '../pages/new-client-page';
import { NewPasswordPage } from '../pages/new-password-page';
import { NotFoundPage } from '../pages/not-found-page';
import { PasswordRecoveryPage } from '../pages/password-recovery-page';
import { ProfilePage } from '../pages/profile-page';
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
