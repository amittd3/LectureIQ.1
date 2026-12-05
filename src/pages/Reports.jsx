import { useState } from "react";
import { FileText, Download, CalendarDays, Users, Clock, Printer } from "lucide-react";
import { attendanceRecords, lectureActivityRecords } from "../data/demoRecords";
import downloadCsv from "../utils/downloadCsv";

const reports = [
  { title: "Monthly Attendance Summary", description: "Attendance counts by lecture and date.", filename: "monthly-attendance-summary.csv", icon: Users, color: "bg-blue-100 text-blue-600", type: "Attendance Summary" },
  { title: "Lecture Activity Report", description: "Scheduled, completed, and upcoming sessions.", filename: "lecture-activity-report.csv", icon: Clock, color: "bg-orange-100 text-orange-600", type: "Lecture Activity" },
  { title: "Student Performance Report", description: "Student check-in outcomes and attendance rate.", filename: "student-performance-report.csv", icon: FileText, color: "bg-purple-100 text-purple-600", type: "Student Performance" },
  { title: "Semester Summary", description: "A quick overview of classes and recorded check-ins.", filename: "semester-summary.csv", icon: CalendarDays, color: "bg-green-100 text-green-600", type: "Semester Summary" },
];

function isInDateRange(date, from, to) {
  return (!from || date >= from) && (!to || date <= to);
}

function createReportRows(type, from = "", to = "") {
  const attendance = attendanceRecords.filter((row) => isInDateRange(row.date, from, to));
  const lectures = lectureActivityRecords.filter((row) => isInDateRange(row.date, from, to));

  if (type === "Attendance Summary") {
    const groups = new Map();
    attendance.forEach((row) => {
      const key = `${row.date}|${row.lecture}`;
      const group = groups.get(key) || { date: row.date, lecture: row.lecture, present: 0, absent: 0, late: 0 };
      group[row.status.toLowerCase()] += 1;
      groups.set(key, group);
    });
    return [...groups.values()].map((group) => ({
      date: group.date,
      lecture: group.lecture,
      present: group.present,
      absent: group.absent,
      late: group.late,
      totalStudents: group.present + group.absent + group.late,
    }));
  }

  if (type === "Lecture Activity") {
    return lectures.map(({ subject, code, date, start, end, classroom, status }) => ({
      subject, courseCode: code, date, start, end, classroom, status,
    }));
  }

  if (type === "Student Performance") {
    const students = new Map();
    attendance.forEach((row) => {
      const student = students.get(row.roll) || {
        student: row.student, rollNumber: row.roll, classesRecorded: 0, present: 0, absent: 0, late: 0,
      };
      student.classesRecorded += 1;
      student[row.status.toLowerCase()] += 1;
      students.set(row.roll, student);
    });
    return [...students.values()].map((student) => ({
      ...student,
      attendanceRate: `${Math.round((student.present / student.classesRecorded) * 100)}%`,
    }));
  }

  const present = attendance.filter((row) => row.status === "Present").length;
  return [{
    from: from || "All available dates",
    to: to || "All available dates",
    lectures: lectures.length,
    studentsRecorded: attendance.length,
    present,
    absent: attendance.filter((row) => row.status === "Absent").length,
    late: attendance.filter((row) => row.status === "Late").length,
  }];
}

function ReportsPanel() {
  const [reportType, setReportType] = useState("Attendance Summary");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [feedback, setFeedback] = useState("");

  const handleGenerate = (event) => {
    event.preventDefault();
    if (from && to && from > to) {
      setFeedback("Choose a start date that is on or before the end date.");
      return;
    }

    const rows = createReportRows(reportType, from, to);
    if (!rows.length) {
      setFeedback("No demo records fall within that date range. Adjust the dates and try again.");
      return;
    }

    const filename = `${reportType.toLowerCase().replaceAll(" ", "-")}.csv`;
    downloadCsv(filename, rows);
    setFeedback(`${rows.length} ${rows.length === 1 ? "row" : "rows"} downloaded in ${filename}.`);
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
        {reports.map(({ title, description, filename, icon: Icon, color, type }) => (
          <article key={title} className="teacher-card rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-start gap-4">
              <div className={`rounded-xl p-3 ${color}`}><Icon size={22} /></div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-slate-800">{title}</h3>
                <p className="mt-2 text-sm text-slate-500">{description}</p>
                <p className="mt-3 text-xs text-slate-400">Based on the available demo records</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const rows = createReportRows(type);
                downloadCsv(filename, rows);
                setFeedback(`${rows.length} ${rows.length === 1 ? "row" : "rows"} downloaded in ${filename}.`);
              }}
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
          Generate & Download
        </button>
        {feedback && <p role="status" aria-live="polite" className="mt-3 text-sm text-slate-600">{feedback}</p>}
        <p className="mt-3 text-xs text-slate-500">This prototype exports sample records stored in the browser app; it does not connect to a school system.</p>
      </form>
    </div>
  );
}

function Reports() {
  return <ReportsPanel />;
}

export default Reports;
