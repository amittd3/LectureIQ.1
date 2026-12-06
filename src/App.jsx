
import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";

import Dashboard from "./pages/Dashboard";
import Lectures from "./pages/Lectures";
import LiveLecture from "./pages/LiveLecture";
import Attendance from "./pages/Attendance";
import Analytics from "./pages/Analytics";
import Reports from "./pages/Reports";
import Login from "./pages/Login";
import ThemeProvider from "./components/ThemeProvider";
import TeacherProfileProvider from "./components/TeacherProfileProvider";
import AuthProvider from "./components/AuthProvider";
import useAuth from "./components/useAuth";

function AppLayout() {
  const location = useLocation();
  const { teacher, isLoading } = useAuth();

  if (isLoading) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading your workspace…</main>;
  }
  if (!teacher) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const pageTitles = {
    "/dashboard": "Dashboard",
    "/lectures": "My Lectures",
    "/live-lecture": "Live Lecture",
    "/attendance": "Attendance",
    "/analytics": "Analytics",
    "/reports": "Reports",
  };

  const title = pageTitles[location.pathname] || "Dashboard";

  return (
    <div className="app-shell flex min-h-screen bg-slate-50">

      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="app-content flex min-h-screen min-w-0 flex-1 flex-col">

        {/* Top Navbar */}
        <Navbar title={title} />

        {/* Page Content */}
        <main className="mobile-main min-w-0 flex-1 overflow-y-auto px-4 pb-24 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8">
          <div key={`${location.pathname}${location.search}`} className="page-transition mx-auto w-full max-w-[1600px]">
            <Routes>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/lectures" element={<Lectures />} />
              <Route path="/live-lecture" element={<LiveLecture />} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/attendance-alerts" element={<Navigate to="/attendance?panel=alerts" replace />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}

function LoginRoute() {
  const { teacher, isLoading } = useAuth();
  if (isLoading) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading your account…</main>;
  }
  return teacher ? <Navigate to="/dashboard" replace /> : <Login />;
}

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <TeacherProfileProvider>
          <HashRouter>
            <Routes>
              <Route path="/login" element={<LoginRoute />} />
              <Route path="*" element={<AppLayout />} />
            </Routes>
          </HashRouter>
        </TeacherProfileProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
