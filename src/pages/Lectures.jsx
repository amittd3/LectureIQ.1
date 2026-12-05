import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  FileUp,
  MapPin,
  BookOpen,
  LoaderCircle,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { initialLectures } from "../data/demoRecords";
import { expandScheduleSessions, fileToBase64 } from "../utils/scheduleImport";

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
  const [scheduleFile, setScheduleFile] = useState(null);
  const [scheduleAccessCode, setScheduleAccessCode] = useState("");
  const [scheduleSessions, setScheduleSessions] = useState([]);
  const [scheduleWarnings, setScheduleWarnings] = useState([]);
  const [scheduleRangeStart, setScheduleRangeStart] = useState("");
  const [scheduleRangeEnd, setScheduleRangeEnd] = useState("");
  const [draftOverrides, setDraftOverrides] = useState({});
  const [scheduleError, setScheduleError] = useState("");
  const [scheduleSuccess, setScheduleSuccess] = useState("");
  const [isAnalyzingSchedule, setIsAnalyzingSchedule] = useState(false);
  const [fileInputVersion, setFileInputVersion] = useState(0);

  useEffect(() => {
    window.localStorage.setItem("lectureiq-lectures", JSON.stringify(lectures));
  }, [lectures]);

  const expandedDrafts = useMemo(() => {
    try {
      return {
        drafts: expandScheduleSessions(
          scheduleSessions,
          scheduleRangeStart,
          scheduleRangeEnd
        ),
        error: "",
      };
    } catch (error) {
      return {
        drafts: [],
        error: error instanceof Error ? error.message : "The date range is invalid.",
      };
    }
  }, [scheduleSessions, scheduleRangeStart, scheduleRangeEnd]);

  const handleScheduleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setScheduleError("");
    setScheduleSuccess("");
    setScheduleSessions([]);
    setDraftOverrides({});
    setScheduleRangeStart("");
    setScheduleRangeEnd("");

    if (!file) {
      setScheduleFile(null);
      return;
    }

    const extension = file.name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0];
    const supportedExtensions = [".csv", ".xlsx", ".pdf", ".jpg", ".jpeg", ".png", ".webp"];
    if (!supportedExtensions.includes(extension)) {
      setScheduleFile(null);
      setScheduleError("Choose a CSV, XLSX, PDF, JPG, PNG, or WEBP file.");
      return;
    }
    if (file.size === 0 || file.size > 2 * 1024 * 1024) {
      setScheduleFile(null);
      setScheduleError("The file must be at most 2 MB and cannot be empty.");
      return;
    }
    setScheduleFile(file);
  };

  const handleAnalyzeSchedule = async (event) => {
    event.preventDefault();
    setScheduleError("");
    setScheduleSuccess("");
    if (!scheduleFile) {
      setScheduleError("Choose a schedule file first.");
      return;
    }
    if (!scheduleAccessCode.trim()) {
      setScheduleError("Enter the analyzer access code.");
      return;
    }

    const configuredApiUrl = import.meta.env.VITE_SCHEDULE_API_URL?.trim();
    const isGitHubPages = window.location.hostname.endsWith(".github.io");
    if (!configuredApiUrl && isGitHubPages) {
      setScheduleError("The AI analyzer endpoint is not configured for this website yet.");
      return;
    }
    if (configuredApiUrl) {
      let apiUrl;
      try {
        apiUrl = new URL(configuredApiUrl);
      } catch {
        setScheduleError("The AI analyzer endpoint must be a complete HTTPS URL.");
        return;
      }
      const localDevelopment =
        ["localhost", "127.0.0.1"].includes(apiUrl.hostname) &&
        apiUrl.protocol === "http:";
      if (apiUrl.protocol !== "https:" && !localDevelopment) {
        setScheduleError("The AI analyzer endpoint must use HTTPS.");
        return;
      }
    }

    setIsAnalyzingSchedule(true);
    try {
      const response = await fetch(configuredApiUrl || "/api/analyze-schedule", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${scheduleAccessCode.trim()}`,
        },
        body: JSON.stringify({
          fileName: scheduleFile.name,
          base64: await fileToBase64(scheduleFile),
        }),
      });

      let payload;
      try {
        payload = await response.json();
      } catch {
        throw new Error("The analyzer returned an unreadable response.");
      }
      if (!response.ok) {
        throw new Error(payload.error || "The schedule could not be analyzed.");
      }
      if (!Array.isArray(payload.sessions) || payload.sessions.length === 0) {
        throw new Error("No lecture sessions were found. Try a clearer schedule file.");
      }

      setScheduleSessions(payload.sessions);
      setScheduleWarnings(Array.isArray(payload.warnings) ? payload.warnings : []);
      setScheduleRangeStart("");
      setScheduleRangeEnd("");
      setDraftOverrides({});
    } catch (error) {
      setScheduleError(
        error instanceof Error
          ? error.message
          : "The schedule analysis failed unexpectedly. Please try again."
      );
    } finally {
      setIsAnalyzingSchedule(false);
    }
  };

  const handleCreateImportedLectures = () => {
    const existingKeys = new Set(
      lectures.map((lecture) => {
        const [startTime] = lecture.time.split(" - ");
        return `${lecture.code.toLowerCase()}|${lecture.date}|${startTime}`;
      })
    );
    const newLectures = [];
    let duplicateCount = 0;
    let invalidCount = 0;

    expandedDrafts.drafts.forEach((draft) => {
      const lecture = { ...draft, ...draftOverrides[draft.id] };
      if (
        !lecture.subject.trim() ||
        !lecture.code.trim() ||
        !lecture.room.trim() ||
        !lecture.date ||
        !lecture.startTime ||
        !lecture.endTime ||
        lecture.endTime <= lecture.startTime
      ) {
        invalidCount += 1;
        return;
      }

      const formattedDate = formatDate(lecture.date);
      const formattedStartTime = formatTime(lecture.startTime);
      const key = `${lecture.code.trim().toLowerCase()}|${formattedDate}|${formattedStartTime}`;
      if (existingKeys.has(key)) {
        duplicateCount += 1;
        return;
      }

      existingKeys.add(key);
      newLectures.push({
        id: `${Date.now()}-${newLectures.length}-${lecture.code.trim()}`,
        subject: lecture.subject.trim(),
        code: lecture.code.trim(),
        date: formattedDate,
        time: `${formattedStartTime} - ${formatTime(lecture.endTime)}`,
        room: lecture.room.trim(),
        status: "Scheduled",
      });
    });

    if (invalidCount > 0) {
      setScheduleError("Complete every lecture field and make sure the end time is later than the start time.");
      setScheduleSuccess("");
      return;
    }
    if (newLectures.length === 0) {
      setScheduleError("No new lectures were added. They may already exist in your schedule.");
      setScheduleSuccess("");
      return;
    }

    setLectures((current) => [...current, ...newLectures]);
    setScheduleSessions([]);
    setScheduleWarnings([]);
    setDraftOverrides({});
    setScheduleFile(null);
    setFileInputVersion((version) => version + 1);
    setScheduleSuccess(
      `Added ${newLectures.length} lecture${newLectures.length === 1 ? "" : "s"}${duplicateCount ? `; skipped ${duplicateCount} duplicate${duplicateCount === 1 ? "" : "s"}` : ""}.`
    );
    setScheduleError("");
  };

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

      <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-blue-100 p-3 text-blue-700">
            <Sparkles size={21} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-slate-800">Create lectures from a schedule</h3>
            <p className="mt-1 text-sm text-slate-600">
              Upload a timetable and Gemini will extract lecture details. Review every result before adding it.
            </p>
          </div>
        </div>

        <form onSubmit={handleAnalyzeSchedule} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">
            Schedule file
            <span className="mt-2 flex min-h-12 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
              <FileUp size={18} className="shrink-0 text-blue-600" />
              <input
                key={fileInputVersion}
                type="file"
                accept=".csv,.xlsx,.pdf,.jpg,.jpeg,.png,.webp"
                onChange={handleScheduleFileChange}
                className="min-w-0 w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:font-semibold file:text-blue-700"
                aria-label="Upload a schedule as CSV, Excel, PDF, or image"
              />
            </span>
            <span className="mt-1 block text-xs font-normal text-slate-500">
              CSV, XLSX, PDF, JPG, PNG, or WEBP · 2 MB maximum
            </span>
          </label>

          <label className="text-sm font-semibold text-slate-700">
            Analyzer access code
            <input
              type="password"
              autoComplete="off"
              value={scheduleAccessCode}
              onChange={(event) => setScheduleAccessCode(event.target.value)}
              className="mt-2 h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal"
              placeholder="Provided by the site owner"
              required
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">
              This is not your Gemini API key. It is not saved in this browser.
            </span>
          </label>

          <p className="text-xs leading-5 text-slate-500 sm:col-span-2">
            When you select Analyze, the schedule file is sent securely to the configured Gemini service. Avoid uploading files with student personal data.
          </p>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isAnalyzingSchedule}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70"
            >
              {isAnalyzingSchedule ? <LoaderCircle size={17} className="animate-spin" /> : <Sparkles size={17} />}
              {isAnalyzingSchedule ? "Analyzing schedule..." : "Analyze schedule"}
            </button>
          </div>
        </form>

        {scheduleError && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {scheduleError}
          </p>
        )}
        {scheduleSuccess && (
          <p role="status" className="mt-4 flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
            <CheckCircle2 size={17} />
            {scheduleSuccess}
          </p>
        )}

        {scheduleSessions.length > 0 && (
          <div className="mt-6 border-t border-blue-100 pt-5">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h4 className="font-bold text-slate-800">Review extracted lectures</h4>
                <p className="mt-1 text-sm text-slate-500">
                  Check the details and correct any mistakes before creating them.
                </p>
              </div>
              <span className="text-sm font-semibold text-blue-700">
                {expandedDrafts.drafts.length} lecture{expandedDrafts.drafts.length === 1 ? "" : "s"} ready
              </span>
            </div>

            {scheduleWarnings.map((warning) => (
              <p key={warning} className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                {warning}
              </p>
            ))}

            {scheduleSessions.some((session) => !session.date) && (
              <div className="mt-4 grid gap-3 rounded-xl border border-blue-100 bg-white p-4 sm:grid-cols-2">
                <p className="text-sm text-slate-600 sm:col-span-2">
                  This timetable includes weekly sessions. Choose the dates to create individual lecture entries.
                </p>
                <label className="text-sm font-medium text-slate-700">
                  From
                  <input
                    type="date"
                    value={scheduleRangeStart}
                    onChange={(event) => setScheduleRangeStart(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Through
                  <input
                    type="date"
                    value={scheduleRangeEnd}
                    onChange={(event) => setScheduleRangeEnd(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
                  />
                </label>
              </div>
            )}

            {expandedDrafts.error && (
              <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {expandedDrafts.error}
              </p>
            )}
            {scheduleSessions.some((session) => !session.date) &&
              (!scheduleRangeStart || !scheduleRangeEnd) && (
              <p className="mt-3 text-sm text-slate-500">
                Choose a start and end date to preview recurring classes.
              </p>
              )}

            {expandedDrafts.drafts.length > 0 && (
              <>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {expandedDrafts.drafts.map((draft) => {
                    const lecture = { ...draft, ...draftOverrides[draft.id] };
                    const updateDraft = (field, value) => {
                      setDraftOverrides((current) => ({
                        ...current,
                        [draft.id]: {
                          ...draft,
                          ...current[draft.id],
                          [field]: value,
                        },
                      }));
                    };
                    return (
                      <article key={draft.id} className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                            Lecture · {draft.date}
                          </p>
                          {draft.weekday && (
                            <span className="text-xs text-slate-500">{draft.weekday}</span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <label className="col-span-2 text-xs font-semibold text-slate-600">
                            Subject
                            <input
                              value={lecture.subject}
                              maxLength={80}
                              onChange={(event) => updateDraft("subject", event.target.value)}
                              className="mt-1 h-10 w-full rounded-md border border-slate-300 px-2 text-sm font-normal text-slate-800"
                            />
                          </label>
                          <label className="text-xs font-semibold text-slate-600">
                            Course code
                            <input
                              value={lecture.code}
                              maxLength={20}
                              onChange={(event) => updateDraft("code", event.target.value)}
                              className="mt-1 h-10 w-full rounded-md border border-slate-300 px-2 text-sm font-normal text-slate-800"
                            />
                          </label>
                          <label className="text-xs font-semibold text-slate-600">
                            Classroom
                            <input
                              value={lecture.room}
                              maxLength={40}
                              onChange={(event) => updateDraft("room", event.target.value)}
                              className="mt-1 h-10 w-full rounded-md border border-slate-300 px-2 text-sm font-normal text-slate-800"
                            />
                          </label>
                          <label className="text-xs font-semibold text-slate-600">
                            Date
                            <input
                              type="date"
                              value={lecture.date}
                              onChange={(event) => updateDraft("date", event.target.value)}
                              className="mt-1 h-10 w-full rounded-md border border-slate-300 px-2 text-sm font-normal text-slate-800"
                            />
                          </label>
                          <label className="text-xs font-semibold text-slate-600">
                            Start
                            <input
                              type="time"
                              value={lecture.startTime}
                              onChange={(event) => updateDraft("startTime", event.target.value)}
                              className="mt-1 h-10 w-full rounded-md border border-slate-300 px-2 text-sm font-normal text-slate-800"
                            />
                          </label>
                          <label className="text-xs font-semibold text-slate-600">
                            End
                            <input
                              type="time"
                              value={lecture.endTime}
                              onChange={(event) => updateDraft("endTime", event.target.value)}
                              className="mt-1 h-10 w-full rounded-md border border-slate-300 px-2 text-sm font-normal text-slate-800"
                            />
                          </label>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleCreateImportedLectures}
                  className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                >
                  <CheckCircle2 size={17} />
                  Create {expandedDrafts.drafts.length} lecture{expandedDrafts.drafts.length === 1 ? "" : "s"}
                </button>
              </>
            )}
          </div>
        )}
      </section>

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
            className="motion-dialog my-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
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
