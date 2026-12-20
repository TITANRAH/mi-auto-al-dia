import { Route, Routes } from 'react-router';
import { AppLayout } from '../layout/app-layout';
import { ClientVehiclesPage } from '../pages/client-vehicles-page';
import { LoginPage } from '../pages/login-page';
import { NotFoundPage } from '../pages/not-found-page';
import { WorkshopDashboardPage } from '../pages/workshop-dashboard-page';
import { HomeRedirect } from './home-redirect';
import { RequireRole } from './require-role';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomeRedirect />} />
        <Route path="iniciar-sesion" element={<LoginPage />} />
        <Route
          path="taller"
          element={
            <RequireRole role="TALLER">
              <WorkshopDashboardPage />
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
