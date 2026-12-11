import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";
import useAuth from "../components/useAuth";

const inputClass =
  "mt-2 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const formRef = useRef(null);
  const { signIn, createAccount, authError } = useAuth();
  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordHelpOpen, setPasswordHelpOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountRole, setAccountRole] = useState("teacher");
  const isRegistering = mode === "register";

  const goToWorkspace = () => {
    navigate(location.state?.from || "/dashboard", { replace: true });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const details = Object.fromEntries(formData.entries());

    try {
      if (isRegistering) {
        await createAccount({
          full_name: details.full_name,
          email: details.email,
          institution: details.institution,
          department: details.department,
          phone_number: details.phone_number,
          role: details.role,
          ...(details.role === "student" ? { roll_number: details.roll_number } : {}),
          password: details.password,
          password_confirm: details.password_confirm,
        });
      } else {
        await signIn({ email: details.email, password: details.password });
      }
      goToWorkspace();
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setFormError("");
    setPasswordHelpOpen(false);
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_480px]">
      <section className="hidden flex-col justify-between bg-slate-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
            <GraduationCap size={26} />
          </div>
          <h1 className="text-xl font-bold">Lecture<span className="text-blue-400">IQ</span></h1>
        </div>
        <div className="max-w-xl">
          <p className="text-4xl font-bold leading-tight">Smart lecture monitoring for better classrooms.</p>
          <p className="mt-5 max-w-md text-slate-400">Manage schedules, verify classroom check-ins, and monitor attendance from one workspace.</p>
        </div>
        <p className="text-sm text-slate-500">LectureIQ Monitoring System</p>
      </section>

      <section className="flex min-h-screen items-center justify-center overflow-y-auto bg-white px-6 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-7 lg:hidden">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
              <GraduationCap size={27} />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-slate-900">
            {isRegistering ? "Create your account" : "Welcome back"}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {isRegistering ? "Set up your teacher workspace" : "Sign in to your faculty workspace"}
          </p>

          <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Account access">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegistering}
              onClick={() => changeMode("login")}
              className={`min-h-10 rounded-lg text-sm font-semibold transition ${!isRegistering ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegistering}
              onClick={() => changeMode("register")}
              className={`min-h-10 rounded-lg text-sm font-semibold transition ${isRegistering ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              Create account
            </button>
          </div>

          {authError && (
            <p role="alert" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {authError}
            </p>
          )}
          {formError && (
            <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {formError}
            </p>
          )}

          <form ref={formRef} key={mode} onSubmit={handleSubmit} className="mt-5 space-y-4">
            {isRegistering && (
              <>
                <label className="block text-sm font-semibold text-slate-700">
                  Full name
                  <span className="relative block">
                    <UserRound size={17} className="absolute left-3 top-5 text-slate-400" />
                    <input name="full_name" type="text" required maxLength={120} autoComplete="name" className={`${inputClass} pl-10`} placeholder="Your full name" />
                  </span>
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Institution
                  <span className="relative block">
                    <Building2 size={17} className="absolute left-3 top-5 text-slate-400" />
                    <select name="institution" required autoComplete="organization" defaultValue="" className={`${inputClass} pl-10`}>
                      <option value="" disabled>Select your institution</option>
                      <option value="OIST">OIST</option>
                      <option value="OCT">OCT</option>
                      <option value="OCM">OCM</option>
                      <option value="OCP">OCP</option>
                      <option value="OIPR">OIPR</option>
                    </select>
                  </span>
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Department
                  <input name="department" type="text" required maxLength={120} autoComplete="organization-title" className={inputClass} placeholder="e.g. Computer Science" />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Account role
                  <select
                    name="role"
                    required
                    value={accountRole}
                    onChange={(event) => setAccountRole(event.target.value)}
                    className={inputClass}
                  >
                    <option value="teacher">Teacher</option>
                    <option value="student">Student</option>
                  </select>
                </label>
                {accountRole === "student" && (
                  <label className="block text-sm font-semibold text-slate-700">
                    Roll Number
                    <input
                      name="roll_number"
                      type="text"
                      required
                      maxLength={120}
                      className={inputClass}
                      placeholder="Enter your roll number"
                    />
                  </label>
                )}
                <label className="block text-sm font-semibold text-slate-700">
                  Phone <span className="font-normal text-slate-400">Optional</span>
                  <span className="relative block">
                    <Phone size={16} className="absolute left-3 top-5 text-slate-400" />
                    <input name="phone_number" type="tel" maxLength={32} autoComplete="tel" className={`${inputClass} pl-10`} placeholder="Phone number" />
                  </span>
                </label>
              </>
            )}

            <label className="block text-sm font-semibold text-slate-700">
              Email address
              <span className="relative block">
                <Mail size={17} className="absolute left-3 top-5 text-slate-400" />
                <input name="email" type="email" required maxLength={254} autoComplete="email" className={`${inputClass} pl-10`} placeholder="you@gmail.com" />
              </span>
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              <span className="flex items-center justify-between">
                <span>Password</span>
                {!isRegistering && (
                  <button type="button" onClick={() => setPasswordHelpOpen((open) => !open)} className="text-xs font-semibold text-blue-600 hover:text-blue-700">
                    {passwordHelpOpen ? "Hide password help" : "Forgot password?"}
                  </button>
                )}
              </span>
              <span className="relative block">
                <LockKeyhole size={17} className="absolute left-3 top-5 text-slate-400" />
                <input name="password" type={showPassword ? "text" : "password"} required minLength={8} autoComplete={isRegistering ? "new-password" : "current-password"} className={`${inputClass} px-10`} placeholder={isRegistering ? "At least 8 characters" : "Your password"} />
                <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-4 text-slate-400 transition hover:text-slate-700" aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {isRegistering && (
              <label className="block text-sm font-semibold text-slate-700">
                Confirm password
                <input name="password_confirm" type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" className={inputClass} placeholder="Enter your password again" />
              </label>
            )}

            {passwordHelpOpen && (
              <p role="status" className="rounded-lg bg-blue-50 px-3 py-2 text-xs leading-5 text-blue-800">
                Password recovery is not available yet. Contact your institution administrator for account support.
              </p>
            )}

            {isRegistering && (
              <p className="text-xs leading-5 text-slate-500">
                Use any email address, including Gmail. One account per email; sign in next time. Institution and department are required; phone is optional.
              </p>
            )}

            <button type="submit" disabled={isSubmitting} className="min-h-12 w-full rounded-lg bg-blue-600 px-4 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
              {isSubmitting
                ? "Please wait…"
                : isRegistering
                  ? accountRole === "student"
                    ? "Create student account"
                    : "Create teacher account"
                  : "Sign in to workspace"}
            </button>
          </form>

        </div>
      </section>
    </main>
  );
}

export default Login;
