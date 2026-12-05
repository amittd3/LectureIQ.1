import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, Filter, Download, UserCheck, UserX, Clock3 } from "lucide-react";
import { attendanceRecords } from "../data/demoRecords";
import downloadCsv from "../utils/downloadCsv";

function Attendance() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [status, setStatus] = useState("All");
  const [lecture, setLecture] = useState("All");

  const lectureOptions = useMemo(
    () => [...new Set(attendanceRecords.map((row) => row.lecture))],
    []
  );
  const filtered = attendanceRecords.filter((row) =>
    `${row.student} ${row.roll} ${row.lecture}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()) &&
    (status === "All" || row.status === status) &&
    (lecture === "All" || row.lecture === lecture)
  );

  const presentCount = attendanceRecords.filter((row) => row.status === "Present").length;
  const presentRate = Math.round((presentCount / attendanceRecords.length) * 100);
  const summaryCards = [
    ["Present", `${presentRate}%`, `${presentCount} of ${attendanceRecords.length} students`, UserCheck, "bg-green-100 text-green-600"],
    ["Absent", String(attendanceRecords.filter((row) => row.status === "Absent").length), "Students to follow up", UserX, "bg-red-100 text-red-600"],
    ["Late", String(attendanceRecords.filter((row) => row.status === "Late").length), "Review late check-ins", Clock3, "bg-orange-100 text-orange-600"],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Attendance Records</h2>
          <p className="mt-1 text-sm text-slate-500">Review check-ins and follow up on absences or late arrivals.</p>
        </div>
        <button
          type="button"
          disabled={!filtered.length}
          onClick={() => downloadCsv("lectureiq-attendance.csv", filtered)}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={17} /> Export {filtered.length ? `${filtered.length} records` : "report"}
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {summaryCards.map(([label, value, description, Icon, color]) => (
          <div key={label} className="teacher-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <div className={`rounded-lg p-2.5 ${color}`}><Icon size={20} /></div>
            </div>
            <h3 className="mt-3 text-3xl font-bold text-slate-800">{value}</h3>
            <p className="mt-1 text-xs text-slate-500">{description}</p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row">
          <label className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3">
            <Search size={17} className="text-slate-400" />
            <span className="sr-only">Search attendance records</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search student, roll number, or lecture"
              className="h-10 w-full text-sm outline-none"
            />
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3">
            <Filter size={17} className="text-slate-400" />
            <span className="sr-only">Filter by attendance status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 bg-white text-sm outline-none">
              <option>All</option>
              <option>Present</option>
              <option>Absent</option>
              <option>Late</option>
            </select>
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3">
            <span className="text-xs font-medium text-slate-500">Lecture</span>
            <select value={lecture} onChange={(event) => setLecture(event.target.value)} className="h-10 max-w-44 bg-white text-sm outline-none">
              <option>All</option>
              {lectureOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th scope="col" className="px-6 py-4">Student</th>
                <th scope="col" className="px-6 py-4">Lecture</th>
                <th scope="col" className="px-6 py-4">Date</th>
                <th scope="col" className="px-6 py-4">Check-in</th>
                <th scope="col" className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr key={row.roll} className="transition-colors hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-800">{row.student}</p>
                    <p className="mt-1 text-xs text-slate-400">{row.roll}</p>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{row.lecture}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-slate-600">{row.date}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-slate-600">{row.time}</td>
                  <td className="px-6 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${row.status === "Present" ? "bg-green-100 text-green-700" : row.status === "Absent" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-slate-500">
                    No attendance records match these filters. Try changing your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500" aria-live="polite">
          Showing {filtered.length} of {attendanceRecords.length} demo attendance records.
        </p>
      </section>
    </div>
  );
}

export default Attendance;
