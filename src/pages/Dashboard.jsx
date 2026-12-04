
import { useState } from "react";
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
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import StatCard from "../components/StatCard";

// Sample weekly lecture data
const weeklyActivity = [
  { day: "Mon", lectures: 5 },
  { day: "Tue", lectures: 4 },
  { day: "Wed", lectures: 6 },
  { day: "Thu", lectures: 3 },
  { day: "Fri", lectures: 5 },
  { day: "Sat", lectures: 2 },
];

function getWeekRange(offset) {
  const start = new Date();
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday + offset * 7);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  const formatDate = (date) =>
    new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
  return `${formatDate(start)} - ${formatDate(end)}, ${end.getFullYear()}`;
}

// Sample lecture schedule
const lectures = [
  {
    subject: "Data Structures",
    time: "09:00 AM - 10:00 AM",
    room: "Room 201",
    status: "Completed",
  },
  {
    subject: "Web Technology",
    time: "10:00 AM - 11:00 AM",
    room: "Room 105",
    status: "Completed",
  },
  {
    subject: "Database Management",
    time: "11:30 AM - 12:30 PM",
    room: "Room 302",
    status: "Upcoming",
  },
  {
    subject: "Operating Systems",
    time: "02:00 PM - 03:00 PM",
    room: "Room 204",
    status: "Upcoming",
  },
];

// Sample alerts
const alerts = [
  {
    title: "Lecture Delay Detected",
    message: "Web Technology lecture started late.",
    time: "Today, 10:12 AM",
    type: "warning",
  },
  {
    title: "Attendance Updated",
    message: "Data Structures attendance recorded.",
    time: "Today, 09:55 AM",
    type: "success",
  },
  {
    title: "Upcoming Lecture",
    message: "Database Management starts at 11:30 AM.",
    time: "Today, 11:00 AM",
    type: "info",
  },
];

function Dashboard() {
  const [weekOffset, setWeekOffset] = useState(0);
  const chartData = weeklyActivity.map((item, index) => {
    const direction = Math.sign(weekOffset);
    const variation =
      weekOffset === 0 ? 0 : ((Math.abs(weekOffset) + index) % 3) - 1;
    return {
      ...item,
      lectures: Math.max(0, item.lectures + variation * direction),
    };
  });

  return (
    <div className="space-y-6 md:space-y-8">

      {/* Welcome Section */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Dashboard Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Monitor your lectures and attendance activities.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          <CalendarDays size={18} />
          Today's Overview
        </div>
      </div>

      <Link
        to="/live-lecture"
        className="flex items-center justify-between gap-4 rounded-2xl bg-blue-600 p-4 text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 sm:p-5"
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

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">

        <StatCard
          title="Total Lectures"
          value="24"
          description="Scheduled this month"
          icon={BookOpen}
          color="bg-blue-100 text-blue-600"
        />

        <StatCard
          title="Completed Lectures"
          value="18"
          description="Lectures completed"
          icon={CheckCircle}
          color="bg-green-100 text-green-600"
        />

        <StatCard
          title="Delayed Lectures"
          value="03"
          description="Require attention"
          icon={Clock}
          color="bg-orange-100 text-orange-600"
        />

        <StatCard
          title="Average Attendance"
          value="86%"
          description="Across your lectures"
          icon={Users}
          color="bg-purple-100 text-purple-600"
        />

      </div>

      {/* Weekly Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

        <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              Weekly Lecture Activity
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Number of lectures conducted during the week
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span aria-live="polite" className="text-sm font-medium text-slate-600">
              {getWeekRange(weekOffset)}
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
              />

            </BarChart>

          </ResponsiveContainer>

        </div>
      </div>

      {/* Today's Schedule and Alerts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* Lecture Schedule */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">

          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                Today's Lecture Schedule
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Your scheduled academic sessions
              </p>
            </div>

            <CalendarDays className="text-blue-600" />
          </div>

          <div className="space-y-4">

            {lectures.map((lecture, index) => (

              <div
                key={index}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-100 p-4 sm:flex-row sm:items-center"
              >

                <div>
                  <h4 className="font-semibold text-slate-800">
                    {lecture.subject}
                  </h4>

                  <p className="mt-1 text-sm text-slate-500">
                    {lecture.time}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {lecture.room}
                  </p>
                </div>

                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                    lecture.status === "Completed"
                      ? "bg-green-100 text-green-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {lecture.status}
                </span>

              </div>

            ))}

          </div>
        </div>

        {/* Recent Alerts */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="mb-5 flex items-center gap-2">
            <AlertTriangle className="text-orange-500" />

            <h3 className="text-lg font-bold text-slate-800">
              Recent Alerts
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

                    <p className="mt-2 text-xs text-slate-400">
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
