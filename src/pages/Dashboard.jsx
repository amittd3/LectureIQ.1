
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CheckCircle,
  Clock,
  Users,
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  QrCode,
  ArrowRight,
  CalendarPlus,
  ClipboardCheck,
  ChartNoAxesCombined,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
  ResponsiveContainer,
} from "recharts";

import StatCard from "../components/StatCard";
import useTeacherProfile from "../components/useTeacherProfile";
import useAuth from "../components/useAuth";
import { getDashboard, getLectures } from "../api/auth";

function getWeekStart(offset, today) {
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday + offset * 7);
  return start;
}

function getWeekRange(offset, today) {
  const start = getWeekStart(offset, today);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  const formatDate = (date) =>
    new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
  return `${formatDate(start)} - ${formatDate(end)}, ${end.getFullYear()}`;
}

function parseLectureDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
}

function parseStartTime(value) {
  const match = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return 0;
  const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return hour * 60 + Number(match[2]);
}

function Dashboard() {
  const { teacher } = useAuth();
  const { profile } = useTeacherProfile();
  const firstName = profile.name.trim().split(/\s+/)[0] || "Teacher";
  const [weekOffset, setWeekOffset] = useState(0);
  const [now] = useState(() => new Date());
  const [lectures, setLectures] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [dashboardError, setDashboardError] = useState("");
  useEffect(() => {
    if (!teacher) return;
    Promise.all([getDashboard(), getLectures()])
      .then(([dashboardData, lectureData]) => {
        setDashboard(dashboardData);
        setLectures(lectureData.map((lecture) => ({
          id: lecture.lecture_id,
          subject: lecture.subject,
          code: lecture.timetable_id,
          date: lecture.start_time ? new Date(lecture.start_time).toLocaleDateString() : "Not started",
          time: lecture.scheduled_start && lecture.scheduled_end
            ? `${lecture.scheduled_start} - ${lecture.scheduled_end}`
            : "Scheduled",
          room: lecture.classroom_id,
          status: lecture.status === "completed" ? "Completed" : lecture.status === "active" ? "Upcoming" : "Scheduled",
        })));
      })
      .catch((error) => setDashboardError(error.message));
  }, [teacher]);

  const completedCount = dashboard?.completed_lectures ?? lectures.filter((lecture) => lecture.status === "Completed").length;
  const upcomingCount = dashboard?.active_lectures ?? lectures.filter((lecture) => lecture.status !== "Completed").length;
  const attendanceRate = dashboard?.attendance_percentage ?? 0;
  const visibleLectures = [...lectures]
    .sort((first, second) => {
      const firstDate = parseLectureDate(first.date)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const secondDate = parseLectureDate(second.date)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return firstDate - secondDate || parseStartTime(first.time) - parseStartTime(second.time);
    })
    .slice(0, 4);
  const nextLecture = visibleLectures.find((lecture) => lecture.status !== "Completed");
  const alerts = [
    {
      title: "Attendance follow-up",
      message: dashboard?.attendance_records
        ? `${dashboard.attendance_records} real attendance records are available.`
        : "No attendance records are available yet.",
      time: "Attendance",
      type: "success",
    },
    {
      title: "Late check-in",
      message: dashboard?.open_alerts
        ? `${dashboard.open_alerts} open delayed lecture alerts need attention.`
        : "No delayed lecture alerts are open.",
      time: "Check-in",
      type: dashboard?.open_alerts ? "warning" : "success",
    },
    {
      title: "Next scheduled class",
      message: nextLecture
        ? `${nextLecture.subject} is scheduled for ${nextLecture.time} in ${nextLecture.room}.`
        : "No upcoming classes are currently scheduled.",
      time: "Schedule",
      type: "info",
    },
  ];

  const currentHour = now.getHours();
  const greeting = currentHour < 12 ? "Good morning" : currentHour < 17 ? "Good afternoon" : "Good evening";
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(now);
  const weekStart = getWeekStart(weekOffset, now);
  const chartData = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(day.getDate() + index);
    const dayKey = day.toDateString();
    return {
      day: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(day),
      lectures: lectures.filter((lecture) => parseLectureDate(lecture.date)?.toDateString() === dayKey).length,
    };
  });

  return (
    <div className="space-y-6 md:space-y-8">
      {dashboardError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {dashboardError}
        </p>
      )}

      {/* Welcome Section */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
          {greeting}, {firstName}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
          Your teaching day, classroom check-ins, and follow-ups at a glance.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          <CalendarDays size={18} />
          {todayLabel}
        </div>
      </div>

      <Link
        to="/live-lecture"
        className="teacher-action flex items-center justify-between gap-4 rounded-2xl bg-blue-600 p-4 text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 sm:p-5"
      >
        <div className="flex min-w-0 items-center gap-4">
          <div className="shrink-0 rounded-xl bg-white/15 p-3">
            <QrCode size={24} />
          </div>
          <div className="min-w-0">
            <p className="font-bold">Start classroom check-in</p>
            <p className="mt-1 text-sm text-blue-100">
              Review the check-in steps, then scan your classroom QR code.
            </p>
          </div>
        </div>
        <ArrowRight className="shrink-0" size={21} />
      </Link>

      <section aria-label="Teacher quick actions" className="grid gap-3 sm:grid-cols-3">
        <Link to="/lectures" className="teacher-card flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300">
          <span className="rounded-lg bg-blue-100 p-2.5 text-blue-700"><CalendarPlus size={20} /></span>
          <span><span className="block text-sm font-bold text-slate-800">Plan a lecture</span><span className="mt-1 block text-xs text-slate-500">Schedule a class or update your plan</span></span>
        </Link>
        <Link to="/attendance" className="teacher-card flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-green-300">
          <span className="rounded-lg bg-green-100 p-2.5 text-green-700"><ClipboardCheck size={20} /></span>
          <span><span className="block text-sm font-bold text-slate-800">Review attendance</span><span className="mt-1 block text-xs text-slate-500">Find absent and late students</span></span>
        </Link>
        <Link to="/analytics" className="teacher-card flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-purple-300">
          <span className="rounded-lg bg-purple-100 p-2.5 text-purple-700"><ChartNoAxesCombined size={20} /></span>
          <span><span className="block text-sm font-bold text-slate-800">Check class trends</span><span className="mt-1 block text-xs text-slate-500">Compare attendance by subject</span></span>
        </Link>
      </section>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">

        <StatCard
          title="Total Lectures"
          value={String(lectures.length)}
          description="Saved in your teaching schedule"
          icon={BookOpen}
          color="bg-blue-100 text-blue-600"
        />

        <StatCard
          title="Completed Lectures"
          value={String(completedCount)}
          description="Sessions marked complete"
          icon={CheckCircle}
          color="bg-green-100 text-green-600"
        />

        <StatCard
          title="Upcoming Classes"
          value={String(upcomingCount)}
          description="Sessions still on your schedule"
          icon={Clock}
          color="bg-orange-100 text-orange-600"
        />

        <StatCard
          title="Average Attendance"
          value={`${attendanceRate}%`}
          description="From real attendance records"
          icon={Users}
          color="bg-purple-100 text-purple-600"
        />

      </div>

      {/* Weekly Chart */}
      <div className="dashboard-weekly-chart rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

        <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              Weekly Lecture Activity
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Real classes from your lecture and timetable data
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span aria-live="polite" className="text-sm font-medium text-slate-600">
              {getWeekRange(weekOffset, now)}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label="View previous week"
                title="Previous week"
                onClick={() => setWeekOffset((offset) => offset - 1)}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="View next week"
                title="Next week"
                onClick={() => setWeekOffset((offset) => offset + 1)}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        <div className="mx-auto h-64 w-full min-w-0 sm:h-72">

          <ResponsiveContainer width="100%" height="100%" minWidth={0}>

            <BarChart
              data={chartData}
              margin={{ top: 12, right: 20, left: 12, bottom: 4 }}
              barCategoryGap="22%"
            >

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                padding={{ left: 8, right: 8 }}
              />

              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                width={28}
              />

              <Tooltip cursor={{ fill: "rgba(37, 99, 235, 0.06)" }} />

              <Bar
                dataKey="lectures"
                fill="#2563EB"
                radius={[6, 6, 0, 0]}
                barSize={38}
              >
                <LabelList dataKey="lectures" position="top" fill="#64748b" fontSize={12} />
              </Bar>

            </BarChart>

          </ResponsiveContainer>

        </div>
      </div>

      {/* Teaching Schedule and Alerts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* Lecture Schedule */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">

          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Your teaching schedule</h3>
              <p className="mt-1 text-sm text-slate-500">Upcoming and recently completed classes</p>
            </div>
            <Link to="/lectures" aria-label="Manage teaching schedule" className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50">
              <CalendarDays />
            </Link>
          </div>

          <div className="space-y-4">
            {visibleLectures.map((lecture) => (
              <div
                key={lecture.id || lecture.code}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-100 p-4 transition hover:border-blue-200 sm:flex-row sm:items-center"
              >
                <div>
                  <h4 className="font-semibold text-slate-800">{lecture.subject}</h4>
                  <p className="mt-1 text-sm text-slate-500">{lecture.date} · {lecture.time}</p>
                  <p className="mt-1 text-xs text-slate-400">{lecture.room}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${lecture.status === "Completed" ? "bg-green-100 text-green-700" : lecture.status === "Upcoming" ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"}`}>
                    {lecture.status}
                  </span>
                  {lecture.status !== "Completed" && (
                    <Link to="/live-lecture" className="text-xs font-semibold text-blue-700 hover:underline">
                      Check in
                    </Link>
                  )}
                </div>
              </div>
            ))}
            {!visibleLectures.length && (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center">
                <p className="text-sm font-semibold text-slate-700">No classes scheduled yet</p>
                <Link to="/lectures" className="mt-2 inline-flex text-sm font-semibold text-blue-700 hover:underline">Add your first lecture</Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="mb-5 flex items-center gap-2">
            <AlertTriangle className="text-orange-500" />

            <h3 className="text-lg font-bold text-slate-800">
              Teaching Follow-ups
            </h3>
          </div>

          <div className="space-y-5">

            {alerts.map((alert, index) => (

              <div
                key={index}
                className="border-b border-slate-100 pb-4 last:border-0"
              >

                <div className="flex items-start gap-3">

                  <div
                    className={`mt-1 h-2.5 w-2.5 rounded-full ${
                      alert.type === "warning"
                        ? "bg-orange-500"
                        : alert.type === "success"
                        ? "bg-green-500"
                        : "bg-blue-500"
                    }`}
                  />

                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">
                      {alert.title}
                    </h4>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {alert.message}
                    </p>

                    <p className="mt-2 text-xs font-medium text-slate-400">
                      {alert.time}
                    </p>
                  </div>

                </div>

              </div>

            ))}

          </div>
        </div>

      </div>

    </div>
  );
}

export default Dashboard;
