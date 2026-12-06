
import { NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  ChartNoAxesCombined,
  FileText,
  GraduationCap,
  LogOut,
} from "lucide-react";
import useTeacherProfile from "./useTeacherProfile";
import useAuth from "./useAuth";

const menuItems = [
  { name: "Overview", mobileName: "Home", path: "/dashboard", icon: LayoutDashboard },
  { name: "My Lectures", mobileName: "Lectures", path: "/lectures", icon: BookOpen },
  { name: "Attendance", mobileName: "Attend", path: "/attendance", icon: ClipboardCheck },
  { name: "Analytics", mobileName: "Insights", path: "/analytics", icon: ChartNoAxesCombined },
  { name: "Reports", mobileName: "Reports", path: "/reports", icon: FileText },
];

function Sidebar() {
  const navigate = useNavigate();
  const { profile } = useTeacherProfile();
  const { signOut } = useAuth();
  const initials = profile.name.trim().charAt(0).toUpperCase() || "T";

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      // The auth provider keeps the session revocation error visible on the sign-in page.
    }
    navigate("/login");
  };

  return (
    <>
    <aside className="desktop-sidebar sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-slate-950 text-white lg:flex">
      {/* Logo */}
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="brand-mark flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-900/40">
          <GraduationCap size={24} />
        </div>

        <div>
          <h1 className="text-lg font-bold">
            Lecture<span className="text-blue-400">IQ</span>
          </h1>
          <p className="text-xs text-slate-400">Smart Monitoring</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-2 px-4 py-6">
        <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
          Teaching workspace
        </p>

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `sidebar-link group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "is-active bg-blue-600 text-white shadow-lg shadow-blue-900/30"
                    : "text-slate-400 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Teacher Profile */}
      <div className="border-t border-white/10 p-4">
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 font-bold">
            {initials}
          </div>

          <div>
            <p className="max-w-36 truncate text-sm font-semibold">{profile.name}</p>
            <p className="max-w-36 truncate text-xs text-slate-400">{profile.role}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </aside>

      <nav aria-label="Primary navigation" className="mobile-bottom-nav fixed bottom-0 left-0 right-0 z-50 grid grid-cols-5 border-t border-slate-200 bg-white px-1 shadow-[0_-4px_18px_rgba(15,23,42,0.08)] lg:hidden">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `mobile-nav-link flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-[10px] font-semibold leading-3 transition ${
                  isActive ? "is-active bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50"
                }`
              }
              title={item.name}
            >
              <Icon size={19} className="shrink-0" />
              <span className="w-full whitespace-normal text-center">{item.mobileName}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}

export default Sidebar;
