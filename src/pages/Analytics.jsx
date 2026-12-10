import { useEffect, useState } from "react";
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
import { getAnalytics } from "../api/auth";

const colors = ["#16a34a", "#ef4444", "#f97316"];

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    getAnalytics()
      .then(setAnalytics)
      .catch((error) => setLoadError(error.message));
  }, []);
  const overallAttendance = analytics?.overall_attendance_percentage ?? 0;
  const completedLectures = analytics?.completed_lectures ?? 0;
  const activeLectures = analytics?.active_lectures ?? 0;
  const metrics = [
    ["Overall Attendance", `${overallAttendance}%`, TrendingUp, "bg-blue-100 text-blue-600", "From real attendance records"],
    ["Active Lectures", String(activeLectures), Users, "bg-purple-100 text-purple-600", "Currently in progress"],
    ["Completed Lectures", String(completedLectures), Clock, "bg-orange-100 text-orange-600", "Lecture history"],
    ["Delayed Lectures", String(analytics?.delayed_lectures ?? 0), Target, "bg-green-100 text-green-600", "Open delayed alerts"],
  ];
  const distribution = [
    { name: "Present/recorded", value: Math.round(overallAttendance) },
    { name: "Not present", value: Math.max(0, 100 - Math.round(overallAttendance)) },
  ];
  const subjects = (analytics?.subject_wise || []).map((item) => ({
    name: item.subject,
    attendance: item.attendance_percentage,
  }));
  const healthScores = (analytics?.lecture_health_scores || []).map((item) => ({
    month: item.subject || item.lecture_id.slice(0, 8),
    attendance: item.score,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Teaching Insights</h2>
        <p className="mt-1 text-sm text-slate-500">Use attendance and class trends to plan follow-ups and support students.</p>
        {loadError && <p role="alert" className="mt-2 text-sm text-red-700">{loadError}</p>}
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
          <h3 className="font-bold text-slate-800">Lecture Health Scores</h3>
          <p className="mt-1 text-sm text-slate-500">Explainable operational summaries, not teaching-quality judgments</p>
          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={healthScores} margin={{ left: 4, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis domain={[60, 100]} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => [`${value}/100`, "Health score"]} />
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
