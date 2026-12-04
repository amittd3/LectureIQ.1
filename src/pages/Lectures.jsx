import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  MapPin,
  BookOpen,
  Plus,
  X,
} from "lucide-react";

const initialLectures = [
  {
    subject: "Data Structures",
    code: "CS-501",
    date: "04 Dec 2026",
    time: "09:00 AM - 10:00 AM",
    room: "Room 201",
    status: "Completed",
  },
  {
    subject: "Web Technology",
    code: "CS-504",
    date: "04 Dec 2026",
    time: "10:00 AM - 11:00 AM",
    room: "Room 105",
    status: "Completed",
  },
  {
    subject: "Database Management",
    code: "CS-503",
    date: "04 Dec 2026",
    time: "11:30 AM - 12:30 PM",
    room: "Room 302",
    status: "Upcoming",
  },
  {
    subject: "Operating Systems",
    code: "CS-502",
    date: "04 Dec 2026",
    time: "02:00 PM - 03:00 PM",
    room: "Room 204",
    status: "Upcoming",
  },
  {
    subject: "Computer Networks",
    code: "CS-505",
    date: "05 Dec 2026",
    time: "09:00 AM - 10:00 AM",
    room: "Room 101",
    status: "Scheduled",
  },
];

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function formatTime(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2000, 0, 1, hours, minutes));
}

function Lectures() {
  const [lectures, setLectures] = useState(() => {
    const savedLectures = window.localStorage.getItem("lectureiq-lectures");
    return savedLectures ? JSON.parse(savedLectures) : initialLectures;
  });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    window.localStorage.setItem("lectureiq-lectures", JSON.stringify(lectures));
  }, [lectures]);

  const completedCount = lectures.filter(
    (lecture) => lecture.status === "Completed"
  ).length;
  const upcomingCount = lectures.length - completedCount;

  const handleCreateLecture = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const subject = formData.get("subject").trim();
    const code = formData.get("code").trim();
    const date = formData.get("date");
    const startTime = formData.get("startTime");
    const endTime = formData.get("endTime");
    const room = formData.get("room").trim();

    if (endTime <= startTime) {
      setFormError("End time must be later than start time.");
      return;
    }

    const formattedDate = formatDate(date);
    const formattedStartTime = formatTime(startTime);
    if (
      lectures.some(
        (lecture) =>
          lecture.code.toLowerCase() === code.toLowerCase() &&
          lecture.date === formattedDate &&
          lecture.time.startsWith(`${formattedStartTime} -`)
      )
    ) {
      setFormError("This course is already scheduled at that date and time.");
      return;
    }

    setLectures((current) => [
      ...current,
      {
        id: `${Date.now()}-${code}`,
        subject,
        code,
        date: formattedDate,
        time: `${formattedStartTime} - ${formatTime(endTime)}`,
        room,
        status: "Scheduled",
      },
    ]);
    setFormError("");
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">My Lectures</h2>
          <p className="mt-1 text-sm text-slate-500">
            View and manage your scheduled academic sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError("");
            setIsFormOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Plus size={18} />
          Schedule Lecture
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Lectures</p>
            <BookOpen className="text-blue-600" />
          </div>
          <h3 className="mt-3 text-3xl font-bold text-slate-800">
            {String(lectures.length).padStart(2, "0")}
          </h3>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Completed</p>
            <CalendarDays className="text-green-600" />
          </div>
          <h3 className="mt-3 text-3xl font-bold text-slate-800">
            {String(completedCount).padStart(2, "0")}
          </h3>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Upcoming</p>
            <Clock className="text-orange-500" />
          </div>
          <h3 className="mt-3 text-3xl font-bold text-slate-800">
            {String(upcomingCount).padStart(2, "0")}
          </h3>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800">Lecture Schedule</h3>
          <p className="mt-1 text-sm text-slate-500">
            Your scheduled lectures and their current status.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Subject</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Time</th>
                <th className="px-6 py-4 font-semibold">Classroom</th>
                <th className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lectures.map((lecture) => (
                <tr key={lecture.id || lecture.code} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-800">{lecture.subject}</p>
                    <p className="mt-1 text-xs text-slate-400">{lecture.code}</p>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-slate-600">{lecture.date}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-slate-600">{lecture.time}</td>
                  <td className="px-6 py-4 text-slate-600">
                    <div className="flex items-center gap-2">
                      <MapPin size={15} />
                      {lecture.room}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        lecture.status === "Completed"
                          ? "bg-green-100 text-green-700"
                          : lecture.status === "Upcoming"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-orange-100 text-orange-700"
                      }`}
                    >
                      {lecture.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-lecture-title"
            className="my-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="create-lecture-title" className="text-xl font-bold text-slate-800">
                  Schedule a lecture
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the course, time, and classroom details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Close form"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateLecture} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">
                  Subject
                  <input name="subject" required maxLength={80} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Course code
                  <input name="code" required maxLength={20} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Date
                  <input name="date" type="date" required className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Classroom
                  <input name="room" required maxLength={40} placeholder="e.g. Room 201" className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Start time
                  <input name="startTime" type="time" required className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  End time
                  <input name="endTime" type="time" required className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
                </label>
              </div>

              {formError && (
                <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {formError}
                </p>
              )}

              <p className="text-xs text-slate-500">
                Lectures are saved in this browser on this device.
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                  Save Lecture
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default Lectures;
