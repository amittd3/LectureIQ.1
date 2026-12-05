import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Mail, MailCheck, Users, ArrowRight } from "lucide-react";
import { attendanceRecords } from "../data/demoRecords";

const ATTENDANCE_THRESHOLD = 75;

function getStudentSummaries() {
  const students = new Map();
  attendanceRecords.forEach((record) => {
    const student = students.get(record.roll) || {
      name: record.student,
      roll: record.roll,
      lectures: new Set(),
      attended: 0,
      total: 0,
    };

    student.lectures.add(record.lecture);
    student.total += 1;
    if (record.status === "Present" || record.status === "Late") {
      student.attended += 1;
    }
    students.set(record.roll, student);
  });

  return [...students.values()]
    .map((student) => ({
      ...student,
      lectures: [...student.lectures],
      percentage: Math.round((student.attended / student.total) * 100),
    }))
    .sort((first, second) => first.percentage - second.percentage || first.name.localeCompare(second.name));
}

function loadSavedEmails() {
  const saved = window.localStorage.getItem("lectureiq-student-emails");
  return saved ? JSON.parse(saved) : {};
}

function AttendanceAlerts() {
  const [emailAddresses, setEmailAddresses] = useState(loadSavedEmails);
  const [feedback, setFeedback] = useState("");
  const students = getStudentSummaries();
  const flaggedStudents = students.filter((student) => student.percentage < ATTENDANCE_THRESHOLD);

  const saveEmail = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const roll = form.dataset.roll;
    const email = new FormData(form).get("email").trim();
    const updatedEmails = { ...emailAddresses, [roll]: email };
    window.localStorage.setItem("lectureiq-student-emails", JSON.stringify(updatedEmails));
    setEmailAddresses(updatedEmails);
    setFeedback(`Email address saved for ${roll} on this device.`);
  };

  const createDraftUrl = (student) => {
    const subject = `Attendance follow-up: ${student.percentage}% attendance`;
    const lectureList = student.lectures.join(", ");
    const body = [
      `Hello ${student.name},`,
      "",
      `Our current attendance record shows ${student.percentage}% attendance (${student.attended} of ${student.total} recorded classes), which is below the ${ATTENDANCE_THRESHOLD}% threshold.`,
      `Classes in the available records: ${lectureList}.`,
      "",
      "Please contact your instructor if you believe this record is incorrect or would like to discuss support.",
      "",
      "Regards,",
      "Your instructor",
    ].join("\n");

    return `mailto:${encodeURIComponent(emailAddresses[student.roll])}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-orange-100 p-2.5 text-orange-700"><Mail size={21} /></span>
            <h2 className="text-2xl font-bold text-slate-800">Attendance Alerts</h2>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Find students below {ATTENDANCE_THRESHOLD}% attendance and prepare a personal follow-up.
          </p>
        </div>
        <Link to="/attendance" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
          Review attendance records <ArrowRight size={16} />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="teacher-card rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-orange-100 p-3 text-orange-700"><AlertTriangle size={21} /></span>
            <div>
              <p className="text-sm font-medium text-slate-500">Below threshold</p>
              <p className="text-2xl font-bold text-slate-800">{flaggedStudents.length}</p>
            </div>
          </div>
        </section>
        <section className="teacher-card rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-blue-100 p-3 text-blue-700"><Users size={21} /></span>
            <div>
              <p className="text-sm font-medium text-slate-500">Students in records</p>
              <p className="text-2xl font-bold text-slate-800">{students.length}</p>
            </div>
          </div>
        </section>
      </div>

      {feedback && <p role="status" aria-live="polite" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{feedback}</p>}

      <section aria-labelledby="flagged-students-title" className="space-y-4">
        <div>
          <h3 id="flagged-students-title" className="text-lg font-bold text-slate-800">Students to follow up</h3>
          <p className="mt-1 text-sm text-slate-500">Late arrivals count as attended. Students at exactly 75% are not included.</p>
        </div>

        {flaggedStudents.length ? (
          flaggedStudents.map((student) => (
            <article key={student.roll} className="teacher-card rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-lg font-bold text-slate-800">{student.name}</h4>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{student.roll}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {student.attended} of {student.total} recorded classes attended · {student.lectures.join(", ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold text-orange-700">{student.percentage}%</span>
                  <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">Below {ATTENDANCE_THRESHOLD}%</span>
                </div>
              </div>

              <div
                className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={`${student.name} attendance`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={student.percentage}
              >
                <div className="h-full rounded-full bg-orange-500 transition-[width] duration-500" style={{ width: `${student.percentage}%` }} />
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                {emailAddresses[student.roll] ? (
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Student email</p>
                      <p className="mt-1 break-all text-sm font-medium text-slate-700">{emailAddresses[student.roll]}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={createDraftUrl(student)}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                      >
                        <Mail size={16} /> Email student
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          const updatedEmails = { ...emailAddresses };
                          delete updatedEmails[student.roll];
                          window.localStorage.setItem("lectureiq-student-emails", JSON.stringify(updatedEmails));
                          setEmailAddresses(updatedEmails);
                          setFeedback(`Email address removed for ${student.roll}.`);
                        }}
                        className="min-h-11 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                      >
                        Change email
                      </button>
                    </div>
                  </div>
                ) : (
                  <form data-roll={student.roll} onSubmit={saveEmail} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <label className="min-w-0 flex-1 text-sm font-semibold text-slate-700">
                      Student email address
                      <input
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="student@school.edu"
                        className="mt-2 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal"
                      />
                    </label>
                    <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
                      <MailCheck size={16} /> Save email
                    </button>
                  </form>
                )}
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <MailCheck className="mx-auto text-green-600" size={30} />
            <h4 className="mt-3 font-semibold text-slate-800">No students below {ATTENDANCE_THRESHOLD}%</h4>
            <p className="mt-1 text-sm text-slate-500">All students in the available attendance records meet the threshold.</p>
          </div>
        )}
      </section>

      <aside className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
        <strong>Prototype note:</strong> attendance percentages use the sample records currently in this app. Email addresses are stored only in this browser. “Email student” opens a prefilled draft in your device’s email app; the teacher must review and send it. No email is sent automatically.
      </aside>
    </div>
  );
}

export default AttendanceAlerts;
