import { Navigate, Route, Routes } from "react-router";
import { HOURS_ROLES } from "./features/login/utils";
import DashboardPage from "./pages/Dashboard";
import HoursPage from "./pages/Hours";
import LoginPage from "./pages/Login";
import MessagesPage from "./pages/Messages";
import OrganizationPage from "./pages/Organization";
import SchedulePage from "./pages/Schedule";
import TicketsPage from "./pages/Tickets";
import InternConfigPage from "./pages/InternConfig";
import OrgConfigPage from "./pages/OrgConfig";
import PriorityTasksPage from "./pages/PriorityTasks";
import FormsConfigPage from "./pages/FormsConfig";
import FormFillPage from "./pages/FormFill";
import ProtectedRoute from "@components/ProtectedRoute";
import ToastProvider from "@components/toast/ToastProvider";
import PortalLayout from "./layouts/PortalLayout";
import AuthProvider from "./features/login/AuthProvider";
import AdminPage from "./features/admin/AdminPage";
import ProfilePage from "./features/profile/ProfilePage";
import HistoryPage from "./features/requests/HistoryPage";

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            {/* Pages with the sidebar */}
            <Route element={<PortalLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              {/* Only interns, Intern Leaders and NorthStar log hours */}
              <Route element={<ProtectedRoute allow={HOURS_ROLES} />}>
                <Route path="/hours" element={<HoursPage />} />
              </Route>
              {/* Every role: team availability, events / meetings, and their own availability */}
              <Route path="/schedule" element={<SchedulePage />} />
              <Route path="/availability" element={<Navigate to="/schedule?tab=availability" replace />} />
              <Route path="/organization" element={<OrganizationPage />} />
              <Route path="/tickets" element={<TicketsPage />} />

              {/* Admin-only pages that keep the sidebar */}
              <Route element={<ProtectedRoute allow={["admin"]} />}>
                <Route path="/priority-tasks" element={<PriorityTasksPage />} />
                <Route path="/org-config" element={<OrgConfigPage />} />
                <Route path="/forms-config" element={<FormsConfigPage />} />
                <Route path="/hours-config" element={<InternConfigPage />} />
                {/* Old addresses, from when the page was Intern / NorthStar Configuration */}
                <Route path="/northstar-config" element={<Navigate to="/hours-config" replace />} />
                <Route path="/intern-config" element={<Navigate to="/hours-config" replace />} />
              </Route>
              <Route path="/history" element={<HistoryPage />} />
              {/* Award forms: awardees with the form's title fill them in; admins get a preview */}
              <Route path="/forms/:formId" element={<FormFillPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allow={["admin"]} />}>
            <Route element={<PortalLayout />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
