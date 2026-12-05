import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, LockKeyhole, Mail, Eye, EyeOff } from "lucide-react";

function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [passwordHelpOpen, setPasswordHelpOpen] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    navigate("/dashboard");
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_480px]">
      <section className="hidden flex-col justify-between bg-slate-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600"><GraduationCap size={26} /></div>
          <h1 className="text-xl font-bold">Lecture<span className="text-blue-400">IQ</span></h1>
        </div>
        <div className="max-w-xl">
          <p className="text-4xl font-bold leading-tight">Smart lecture monitoring for better classrooms.</p>
          <p className="mt-5 max-w-md text-slate-400">Manage schedules, verify classroom check-ins, and monitor attendance from one workspace.</p>
        </div>
        <p className="text-sm text-slate-500">LectureIQ Monitoring System</p>
      </section>

      <section className="flex items-center justify-center bg-white px-6 py-12">
        <form onSubmit={handleSubmit} className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white"><GraduationCap size={27} /></div>
          </div>
          <h2 className="text-3xl font-bold text-slate-900">Welcome back</h2>
          <p className="mt-2 text-sm text-slate-500">Sign in to your faculty workspace</p>
          <div className="mt-8 space-y-5">
            <div>
              <label htmlFor="faculty-email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label>
              <div className="flex h-12 items-center gap-3 rounded-lg border border-slate-300 px-4 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                <Mail size={18} className="text-slate-400" />
                <input id="faculty-email" type="email" required defaultValue="teacher@lectureiq.edu" autoComplete="username" className="w-full text-sm outline-none" />
              </div>
            </div>
            <div>
              <div className="mb-2 flex justify-between">
                <label htmlFor="faculty-password" className="text-sm font-semibold text-slate-700">Password</label>
                <button type="button" onClick={() => setPasswordHelpOpen((open) => !open)} className="text-xs font-semibold text-blue-600 hover:text-blue-700">
                  {passwordHelpOpen ? "Hide password help" : "Forgot password?"}
                </button>
              </div>
              <div className="flex h-12 items-center gap-3 rounded-lg border border-slate-300 px-4 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                <LockKeyhole size={18} className="text-slate-400" />
                <input id="faculty-password" type={showPassword ? "text" : "password"} required defaultValue="password" autoComplete="current-password" className="w-full text-sm outline-none" />
                <button type="button" onClick={() => setShowPassword((value) => !value)} className="text-slate-400 transition hover:text-slate-700" aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {passwordHelpOpen && (
                <p role="status" className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-xs leading-5 text-blue-800">
                  Password recovery is not connected in this demo. Contact your institution administrator for account support.
                </p>
              )}
            </div>
          </div>
          <button type="submit" className="mt-7 h-12 w-full rounded-lg bg-blue-600 font-semibold text-white transition hover:bg-blue-700">Continue to teaching workspace</button>
          <p className="mt-4 text-center text-xs leading-5 text-slate-500">
            Demo sign-in only. This prototype does not verify accounts or protect data.
          </p>
        </form>
      </section>
    </main>
  );
}

export default Login;
