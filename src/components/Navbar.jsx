
import { Search, Bell, ChevronDown, Moon, Sun } from "lucide-react";
import useTheme from "./useTheme";

function Navbar({ title }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-3 shadow-sm backdrop-blur-xl sm:h-20 sm:px-5 md:px-8">

      {/* Page title */}
      <div>
        <h1 className="truncate text-base font-bold text-slate-800 sm:text-xl">
          {title}
        </h1>

        <p className="hidden text-sm text-slate-500 sm:block">
          Welcome back! Here's your lecture overview.
        </p>
      </div>

      {/* Right section */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-3 md:gap-5">

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100"
        >
          {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        {/* Search */}
        <div className="hidden items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 xl:flex">
          <Search size={18} className="text-slate-400" />

          <input
            type="text"
            placeholder="Search anything..."
            className="w-44 bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
        </div>

        {/* Notifications */}
        <button aria-label="Notifications" className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100">
          <Bell size={20} />

          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500"></span>
        </button>

        {/* Profile */}
        <div className="flex items-center gap-2 sm:gap-3">

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 sm:h-10 sm:w-10">
            T
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">
              Teacher
            </p>

            <p className="text-xs text-slate-500">
              Faculty
            </p>
          </div>

          <ChevronDown size={16} className="hidden text-slate-500 sm:block" />

        </div>

      </div>

    </header>
  );
}

export default Navbar;
