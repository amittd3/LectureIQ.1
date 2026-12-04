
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

function AppLayout() {
  const location = useLocation();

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
      <div className="flex min-w-0 flex-1 flex-col">

        {/* Top Navbar */}
        <Navbar title={title} />

        {/* Page Content */}
        <main className="mobile-main min-w-0 flex-1 overflow-y-auto p-4 pb-24 md:p-8 md:pb-8">

          <Routes>
            <Route
              path="/dashboard"
              element={<Dashboard />}
            />

            <Route
              path="/lectures"
              element={<Lectures />}
            />

            <Route
              path="/live-lecture"
              element={<LiveLecture />}
            />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/reports" element={<Reports />} />

            {/* Redirect unknown routes to Dashboard */}
            <Route
              path="*"
              element={<Navigate to="/dashboard" replace />}
            />
          </Routes>

        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<AppLayout />} />
        </Routes>
      </HashRouter>
    </ThemeProvider>
  );
}

export default App;
