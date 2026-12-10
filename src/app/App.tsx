import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes, Link } from "react-router-dom";
import { ShieldX } from "lucide-react";
import { useAuth, useFinance, WorkspaceProvider } from "./context";
import { can, type Permission } from "../domain/permissions";
import { Shell } from "../components/Shell";
const Login = lazy(() =>
  import("../pages/Login").then((module) => ({ default: module.Login })),
);
const Dashboard = lazy(() =>
  import("../pages/Dashboard").then((module) => ({
    default: module.Dashboard,
  })),
);
const Masses = lazy(() =>
  import("../pages/Masses").then((module) => ({ default: module.Masses })),
);
const NewMass = lazy(() =>
  import("../pages/Masses").then((module) => ({ default: module.NewMass })),
);
const MassDetail = lazy(() =>
  import("../pages/MassDetail").then((module) => ({
    default: module.MassDetail,
  })),
);
const Expenses = lazy(() =>
  import("../pages/Expenses").then((module) => ({ default: module.Expenses })),
);
const ExpenseEditor = lazy(() =>
  import("../pages/Expenses").then((module) => ({
    default: module.ExpenseEditor,
  })),
);
const Reports = lazy(() =>
  import("../pages/Reports").then((module) => ({ default: module.Reports })),
);
const Users = lazy(() =>
  import("../pages/Users").then((module) => ({ default: module.Users })),
);
const Rates = lazy(() =>
  import("../pages/Rates").then((module) => ({ default: module.Rates })),
);
const Audit = lazy(() =>
  import("../pages/Audit").then((module) => ({ default: module.Audit })),
);
const Settings = lazy(() =>
  import("../pages/Settings").then((module) => ({ default: module.Settings })),
);
const HelpCentre = lazy(() =>
  import("../pages/HelpCentre").then((module) => ({
    default: module.HelpCentre,
  })),
);
const SystemSettings = lazy(() =>
  import("../pages/SystemSettings").then((m) => ({
    default: m.SystemSettings,
  })),
);
const SimpleRates = lazy(() =>
  import("../pages/SimpleRates").then((m) => ({ default: m.SimpleRates })),
);
const About = lazy(() =>
  import("../pages/About").then((m) => ({ default: m.About })),
);
function Protected() {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="full-state" role="status">
        Opening ETCF Finance…
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  return (
    <WorkspaceProvider>
      <Shell />
    </WorkspaceProvider>
  );
}
function Access({
  permission,
  children,
}: {
  permission: Permission;
  children: ReactNode;
}) {
  const { user } = useFinance();
  return can(user, permission) ? (
    children
  ) : (
    <div className="access-denied">
      <ShieldX size={38} />
      <h1>This area is restricted</h1>
      <p>
        Your current role does not allow access to this page. Your financial
        records remain safe.
      </p>
      <Link className="button" to="/dashboard">
        Return to dashboard
      </Link>
    </div>
  );
}
export function App() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Suspense
        fallback={
          <div className="full-state" role="status">
            Opening workspace…
          </div>
        }
      >
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Protected />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/masses" element={<Masses />} />
            <Route
              path="/masses/new"
              element={
                <Access permission="write">
                  <NewMass />
                </Access>
              }
            />
            <Route path="/masses/:massId/*" element={<MassDetail />} />
            <Route
              path="/collections"
              element={<Navigate to="/masses" replace />}
            />
            <Route
              path="/attendees"
              element={<Navigate to="/masses" replace />}
            />
            <Route path="/expenses" element={<Expenses />} />
            <Route
              path="/expenses/new"
              element={
                <Access permission="write">
                  <ExpenseEditor />
                </Access>
              }
            />
            <Route path="/expenses/:expenseId" element={<ExpenseEditor />} />
            <Route
              path="/invoices"
              element={<Navigate to="/expenses" replace />}
            />
            <Route path="/reports" element={<Reports key="reports" />} />
            <Route
              path="/reports/monthly"
              element={<Reports key="monthly" />}
            />
            <Route
              path="/reports/year-end"
              element={<Reports key="year-end" />}
            />
            <Route path="/reports/print" element={<Reports key="print" />} />
            <Route
              path="/settings/users"
              element={
                <Access permission="admin">
                  <Users />
                </Access>
              }
            />
            <Route
              path="/settings/rates/schedules"
              element={
                <Access permission="admin">
                  <Rates />
                </Access>
              }
            />
            <Route
              path="/settings/audit"
              element={
                <Access permission="audit">
                  <Audit />
                </Access>
              }
            />
            <Route path="/help" element={<HelpCentre />} />
            <Route path="/about" element={<About />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/system" element={<SystemSettings />} />
            <Route
              path="/settings/rates"
              element={
                <Access permission="admin">
                  <SimpleRates />
                </Access>
              }
            />
            <Route
              path="/settings/categories"
              element={
                <Access permission="admin">
                  <Rates categoriesOnly />
                </Access>
              }
            />
            <Route
              path="/admin/users"
              element={<Navigate to="/settings/users" replace />}
            />
            <Route
              path="/admin/rates"
              element={<Navigate to="/settings/rates" replace />}
            />
            <Route
              path="/admin/audit"
              element={<Navigate to="/settings/audit" replace />}
            />
            <Route
              path="*"
              element={
                <div className="full-state">
                  <h1>Page not found</h1>
                  <p>This page is not part of the finance workspace.</p>
                  <Link className="button" to="/dashboard">
                    Go to dashboard
                  </Link>
                </div>
              }
            />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
