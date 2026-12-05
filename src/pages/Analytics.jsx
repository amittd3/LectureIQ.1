import { useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp, Users, Clock, Target } from "lucide-react";
import { attendanceRecords, initialLectures } from "../data/demoRecords";

const illustrativeMonthlyTrend = [
  { month: "Jul", attendance: 78 },
  { month: "Aug", attendance: 82 },
  { month: "Sep", attendance: 80 },
  { month: "Oct", attendance: 88 },
  { month: "Nov", attendance: 84 },
  { month: "Dec", attendance: 86 },
];

const colors = ["#16a34a", "#ef4444", "#f97316"];

function timeInMinutes(value) {
  const match = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;
  return (Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(match[2]);
}

function lectureDuration(timeRange) {
  const [start, end] = timeRange.split(" - ");
  const startMinutes = timeInMinutes(start);
  const endMinutes = timeInMinutes(end);
  return startMinutes === null || endMinutes === null ? 0 : endMinutes - startMinutes;
}

function Analytics() {
  const [lectures] = useState(() => {
    const savedLectures = window.localStorage.getItem("lectureiq-lectures");
    return savedLectures ? JSON.parse(savedLectures) : initialLectures;
  });
  const present = attendanceRecords.filter((row) => row.status === "Present").length;
  const totalAttendance = attendanceRecords.length;
  const activeStudents = new Set(attendanceRecords.map((row) => row.roll)).size;
  const completedLectures = lectures.filter((lecture) => lecture.status === "Completed").length;
  const averageDuration = lectures.length
    ? Math.round(lectures.reduce((total, lecture) => total + lectureDuration(lecture.time), 0) / lectures.length)
    : 0;
  const metrics = [
    ["Overall Attendance", `${Math.round((present / totalAttendance) * 100)}%`, TrendingUp, "bg-blue-100 text-blue-600", "From available check-ins"],
    ["Students Recorded", String(activeStudents), Users, "bg-purple-100 text-purple-600", "In the demo attendance list"],
    ["Avg. Class Duration", `${averageDuration} min`, Clock, "bg-orange-100 text-orange-600", "From your saved schedule"],
    ["Completion Rate", `${lectures.length ? Math.round((completedLectures / lectures.length) * 100) : 0}%`, Target, "bg-green-100 text-green-600", "Classes marked complete"],
  ];

  const distribution = ["Present", "Absent", "Late"].map((name) => ({
    name,
    value: attendanceRecords.filter((row) => row.status === name).length,
  }));
  const subjectGroups = new Map();
  attendanceRecords.forEach((row) => {
    const group = subjectGroups.get(row.lecture) || { name: row.lecture, total: 0, present: 0 };
    group.total += 1;
    if (row.status === "Present") group.present += 1;
    subjectGroups.set(row.lecture, group);
  });
  const subjects = [...subjectGroups.values()].map(({ name, total, present: presentCount }) => ({
    name,
    attendance: Math.round((presentCount / total) * 100),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Teaching Insights</h2>
        <p className="mt-1 text-sm text-slate-500">Use attendance and class trends to plan follow-ups and support students.</p>
        <p className="mt-2 text-xs text-slate-500">This prototype uses sample records stored in the browser; it is not connected to a school system.</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(([label, value, Icon, color, detail]) => (
          <div key={label} className="teacher-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{label}</p>
              <div className={`rounded-lg p-2.5 ${color}`}><Icon size={20} /></div>
            </div>
            <h3 className="mt-3 text-3xl font-bold text-slate-800">{value}</h3>
            <p className="mt-1 text-xs text-slate-500">{detail}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <h3 className="font-bold text-slate-800">Monthly Attendance Trend</h3>
          <p className="mt-1 text-sm text-slate-500">Illustrative history, provided as a visual example</p>
          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={illustrativeMonthlyTrend} margin={{ left: 4, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis domain={[60, 100]} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => [`${value}%`, "Attendance"]} />
                <Line type="monotone" dataKey="attendance" stroke="#2563eb" strokeWidth={3} dot={{ r: 4 }} isAnimationActive />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-bold text-slate-800">Attendance Follow-up</h3>
          <p className="mt-1 text-sm text-slate-500">Check-in outcomes in available records</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {distribution.map((entry, index) => <Cell key={entry.name} fill={colors[index]} />)}
                </Pie>
                <Tooltip formatter={(value, name) => [`${value} students`, name]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs text-slate-500">
            {distribution.map((item, index) => (
              <span key={item.name} className="flex items-center gap-1">
                <i className="h-2 w-2 rounded-full" style={{ background: colors[index] }} />
                {item.name} ({item.value})
              </span>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="font-bold text-slate-800">Subject-wise Attendance</h3>
        <p className="mt-1 text-sm text-slate-500">Present check-ins per subject in the available records</p>
        <div className="mt-5 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={subjects} layout="vertical" margin={{ left: 8, right: 18 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} unit="%" axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={130} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => [`${value}%`, "Attendance"]} />
              <Bar dataKey="attendance" fill="#2563eb" radius={[0, 6, 6, 0]} barSize={20} isAnimationActive />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

export default Analytics;
