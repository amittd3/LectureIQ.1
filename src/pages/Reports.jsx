import { useState } from "react";
import { FileText, Download, CalendarDays, Users, Clock, Printer } from "lucide-react";
import { getReport } from "../api/auth";

const reports = [
  { title: "Monthly Attendance Summary", description: "Attendance counts by lecture and date.", filename: "monthly-attendance-summary.csv", icon: Users, color: "bg-blue-100 text-blue-600", type: "Attendance Summary" },
  { title: "Lecture Activity Report", description: "Scheduled, completed, and upcoming sessions.", filename: "lecture-activity-report.csv", icon: Clock, color: "bg-orange-100 text-orange-600", type: "Lecture Activity" },
  { title: "Student Performance Report", description: "Student check-in outcomes and attendance rate.", filename: "student-performance-report.csv", icon: FileText, color: "bg-purple-100 text-purple-600", type: "Student Performance" },
  { title: "Semester Summary", description: "A quick overview of classes and recorded check-ins.", filename: "semester-summary.csv", icon: CalendarDays, color: "bg-green-100 text-green-600", type: "Semester Summary" },
];

function ReportsPanel() {
  const [reportType, setReportType] = useState("Attendance Summary");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [feedback, setFeedback] = useState("");

  const downloadLiveReport = async (format = "csv") => {
    try {
      const blob = await getReport(format);
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `lectureiq-attendance.${format}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      setFeedback(`Real attendance report downloaded as ${format.toUpperCase()}.`);
    } catch (error) {
      setFeedback(error.message);
    }
  };

  const handleGenerate = (event) => {
    event.preventDefault();
    if (from && to && from > to) {
      setFeedback("Choose a start date that is on or before the end date.");
      return;
    }

    downloadLiveReport("csv");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Teaching Reports</h2>
          <p className="mt-1 text-sm text-slate-500">Export attendance and class activity for follow-up, department reviews, or records.</p>
        </div>
        <button type="button" onClick={() => window.print()} className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700">
          <Printer size={17} /> Print Reports
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {reports.map(({ title, description, icon: Icon, color }) => (
          <article key={title} className="teacher-card rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-start gap-4">
              <div className={`rounded-xl p-3 ${color}`}><Icon size={22} /></div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-slate-800">{title}</h3>
                <p className="mt-2 text-sm text-slate-500">{description}</p>
                <p className="mt-3 text-xs text-slate-400">Generated from real attendance records</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => downloadLiveReport("csv")}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download size={17} /> Download CSV
            </button>
          </article>
        ))}
      </div>

      <form onSubmit={handleGenerate} className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="font-bold text-slate-800">Build a custom report</h3>
        <p className="mt-1 text-sm text-slate-500">Choose a report and date range, then download a CSV you can open in a spreadsheet.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="text-sm font-medium text-slate-600">
            Report type
            <select value={reportType} onChange={(event) => setReportType(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800">
              <option>Attendance Summary</option>
              <option>Lecture Activity</option>
              <option>Student Performance</option>
              <option>Semester Summary</option>
            </select>
          </label>
          <label className="text-sm font-medium text-slate-600">
            From
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
          </label>
          <label className="text-sm font-medium text-slate-600">
            To
            <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
          </label>
        </div>
        <button type="submit" className="mt-5 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800">
          Generate Live CSV
        </button>
        {feedback && <p role="status" aria-live="polite" className="mt-3 text-sm text-slate-600">{feedback}</p>}
      </form>
    </div>
  );
}

function Reports() {
  return <ReportsPanel />;
}

export default Reports;
