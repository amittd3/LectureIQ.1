import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Bell, ChevronDown, Moon, Sun, BookOpen, CheckCheck, LogOut, X } from "lucide-react";
import useTheme from "./useTheme";

const initialNotifications = [
  { id: "attendance", title: "Attendance needs review", detail: "Check absent and late students.", path: "/attendance", read: false },
  { id: "schedule", title: "Your schedule is ready", detail: "Review upcoming classroom sessions.", path: "/lectures", read: false },
  { id: "insights", title: "Weekly insights", detail: "See attendance trends by subject.", path: "/analytics", read: true },
];

function Navbar({ title }) {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const controlsRef = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);
  const unreadCount = notifications.filter((notification) => !notification.read).length;

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };
    const closeOutside = (event) => {
      if (!controlsRef.current?.contains(event.target)) {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    document.addEventListener("pointerdown", closeOutside);
    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.removeEventListener("pointerdown", closeOutside);
    };
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    navigate(`/attendance${searchTerm.trim() ? `?q=${encodeURIComponent(searchTerm.trim())}` : ""}`);
    setSearchOpen(false);
  };

  const searchForm = (className = "") => (
    <form onSubmit={handleSearch} className={`flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 ${className}`}>
      <Search size={18} className="shrink-0 text-slate-400" />
      <input
        type="search"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
        placeholder="Find a student or class"
        aria-label="Search attendance by student, roll number, or class"
        className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
      />
      <button type="submit" className="rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700">
        Search
      </button>
    </form>
  );

  return (
    <header className="app-navbar sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-3 shadow-sm backdrop-blur-xl sm:h-20 sm:px-5 md:px-8">
      <div className="min-w-0">
        <h1 className="truncate text-base font-bold text-slate-800 sm:text-xl">{title}</h1>
        <p className="hidden text-sm text-slate-500 sm:block">Your teaching workspace at a glance.</p>
      </div>

      <div ref={controlsRef} className="flex shrink-0 items-center gap-1 sm:gap-3 md:gap-5">
        <div className="hidden xl:block">{searchForm("w-72")}</div>

        <div className="relative xl:hidden">
          <button
            type="button"
            onClick={() => setSearchOpen((open) => !open)}
            aria-label={searchOpen ? "Close search" : "Open attendance search"}
            aria-expanded={searchOpen}
            className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100"
          >
            {searchOpen ? <X size={20} /> : <Search size={20} />}
          </button>
          {searchOpen && (
            <div className="motion-popover absolute right-0 top-full z-50 mt-3 w-[min(90vw,24rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
              {searchForm()}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100"
        >
          {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotificationsOpen((open) => !open)}
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
            aria-expanded={notificationsOpen}
            className="relative rounded-xl p-2 text-slate-600 transition hover:bg-slate-100"
          >
            <Bell size={20} />
            {unreadCount > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">{unreadCount}</span>}
          </button>
          {notificationsOpen && (
            <section aria-label="Notifications" className="motion-popover absolute right-0 top-full z-50 mt-3 w-[min(90vw,22rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Teacher updates</h2>
                  <p className="text-xs text-slate-500">{unreadCount ? `${unreadCount} new` : "You're all caught up"}</p>
                </div>
                <button
                  type="button"
                  disabled={!unreadCount}
                  onClick={() => setNotifications((items) => items.map((item) => ({ ...item, read: true })))}
                  className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-default disabled:text-slate-400 disabled:hover:bg-transparent"
                >
                  <CheckCheck size={14} /> Mark all read
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {notifications.map((notification) => (
                  <button
                    type="button"
                    key={notification.id}
                    onClick={() => {
                      setNotifications((items) => items.map((item) => item.id === notification.id ? { ...item, read: true } : item));
                      navigate(notification.path);
                    }}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                  >
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.read ? "bg-slate-200" : "bg-blue-600"}`} />
                    <span>
                      <span className="block text-sm font-semibold text-slate-800">{notification.title}</span>
                      <span className="mt-1 block text-xs text-slate-500">{notification.detail}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-label="Open teacher profile menu"
            aria-expanded={profileOpen}
            className="flex items-center gap-2 rounded-xl p-1 transition hover:bg-slate-100 sm:gap-3"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 sm:h-10 sm:w-10">T</span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-semibold text-slate-800">Teacher</span>
              <span className="block text-xs text-slate-500">Faculty</span>
            </span>
            <ChevronDown size={16} className="hidden text-slate-500 sm:block" />
          </button>
          {profileOpen && (
            <div className="motion-popover absolute right-0 top-full z-50 mt-3 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="text-sm font-semibold text-slate-800">Teacher account</p>
                <p className="text-xs text-slate-500">Faculty workspace</p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/lectures")}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-50"
              >
                <BookOpen size={16} /> Manage teaching schedule
              </button>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
