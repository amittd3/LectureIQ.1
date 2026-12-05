const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function expandScheduleSessions(sessions, rangeStart, rangeEnd) {
  const recurringSessions = sessions.filter((session) => !session.date);
  if (!recurringSessions.length) {
    return sessions.map((session, index) => ({
      ...session,
      code: session.code || courseCode(session.subject),
      room: session.room || "TBD",
      id: `${index}-${session.date}`,
    }));
  }

  if (!rangeStart || !rangeEnd) return [];
  const start = new Date(`${rangeStart}T00:00:00`);
  const end = new Date(`${rangeEnd}T00:00:00`);
  if (
    Number.isNaN(start.valueOf()) ||
    Number.isNaN(end.valueOf())
  ) {
    return [];
  }
  if (start > end) {
    throw new Error("The end date must be the same as or later than the start date.");
  }
  const rangeDays =
    (Date.parse(`${rangeEnd}T00:00:00Z`) - Date.parse(`${rangeStart}T00:00:00Z`)) /
    86_400_000;
  if (rangeDays > 366) {
    throw new Error("Choose a date range of one year or less.");
  }

  const drafts = [];
  sessions.forEach((session, sessionIndex) => {
    if (session.date) {
      drafts.push({
        ...session,
        code: session.code || courseCode(session.subject),
        room: session.room || "TBD",
        id: `${sessionIndex}-${session.date}`,
      });
      return;
    }

    const current = new Date(start);
    while (current <= end) {
      if (WEEKDAY_NAMES[current.getDay()] === session.weekday) {
        const date = [
          current.getFullYear(),
          String(current.getMonth() + 1).padStart(2, "0"),
          String(current.getDate()).padStart(2, "0"),
        ].join("-");
        drafts.push({
          ...session,
          code: session.code || courseCode(session.subject),
          room: session.room || "TBD",
          date,
          id: `${sessionIndex}-${date}`,
        });
        if (drafts.length > 300) {
          throw new Error("This date range creates more than 300 lectures. Choose a shorter range.");
        }
      }
      current.setDate(current.getDate() + 1);
    }
  });

  return drafts.sort((left, right) =>
    `${left.date} ${left.startTime}`.localeCompare(`${right.date} ${right.startTime}`)
  );
}

function courseCode(subject) {
  const initials = subject
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 20);
  return initials || "TBD";
}

export function fileToBase64(file) {
  return file.arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
    }
    return window.btoa(binary);
  });
}
