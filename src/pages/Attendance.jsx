import { useState } from "react";
import { Search, Filter, Download, UserCheck, UserX, Clock3 } from "lucide-react";

const attendanceData = [
  { student: "Aarav Sharma", roll: "CS23101", lecture: "Data Structures", time: "09:02 AM", status: "Present" },
  { student: "Priya Patel", roll: "CS23102", lecture: "Data Structures", time: "09:04 AM", status: "Present" },
  { student: "Rohan Kumar", roll: "CS23103", lecture: "Data Structures", time: "-", status: "Absent" },
  { student: "Meera Singh", roll: "CS23104", lecture: "Data Structures", time: "09:18 AM", status: "Late" },
  { student: "Kabir Verma", roll: "CS23105", lecture: "Web Technology", time: "10:01 AM", status: "Present" },
];

function Attendance() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const filtered = attendanceData.filter((row) =>
    `${row.student} ${row.roll}`.toLowerCase().includes(query.toLowerCase()) &&
    (status === "All" || row.status === status)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><h2 className="text-2xl font-bold text-slate-800">Attendance Records</h2><p className="mt-1 text-sm text-slate-500">Review student attendance for your lectures.</p></div>
        <button onClick={() => window.print()} className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download size={17}/> Export Report</button>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        {[["Present","86%",UserCheck,"bg-green-100 text-green-600"],["Absent","8%",UserX,"bg-red-100 text-red-600"],["Late","6%",Clock3,"bg-orange-100 text-orange-600"]].map(([label,value,Icon,color]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><div className={`rounded-lg p-2.5 ${color}`}><Icon size={20}/></div></div><h3 className="mt-3 text-3xl font-bold text-slate-800">{value}</h3></div>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3"><Search size={17} className="text-slate-400"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search student or roll number" className="h-10 w-full text-sm outline-none"/></div>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3"><Filter size={17} className="text-slate-400"/><select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 bg-white text-sm outline-none"><option>All</option><option>Present</option><option>Absent</option><option>Late</option></select></div>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-6 py-4">Student</th><th className="px-6 py-4">Lecture</th><th className="px-6 py-4">Check-in</th><th className="px-6 py-4">Status</th></tr></thead><tbody className="divide-y divide-slate-100">
          {filtered.map((row) => (
            <tr key={row.roll} className="hover:bg-slate-50"><td className="px-6 py-4"><p className="font-semibold text-slate-800">{row.student}</p><p className="mt-1 text-xs text-slate-400">{row.roll}</p></td><td className="px-6 py-4 text-slate-600">{row.lecture}</td><td className="px-6 py-4 text-slate-600">{row.time}</td><td className="px-6 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${row.status === "Present" ? "bg-green-100 text-green-700" : row.status === "Absent" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"}`}>{row.status}</span></td></tr>
          ))}
        </tbody></table></div>
      </div>
    </div>
  );
}

export default Attendance;