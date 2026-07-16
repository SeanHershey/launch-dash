const MONTHS: Record<string, number> = {
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11,
};

function parseUtcTimeFromLaunchTime(launchtime: string): {
  hours: number;
  minutes: number;
} | null {
  if (/^TBD$/i.test(launchtime.trim())) {
    return null;
  }

  const utcMatch = /\b(\d{3,4})\s*UTC\b/i.exec(launchtime);
  if (!utcMatch?.[1]) {
    return null;
  }

  const hhmm = utcMatch[1].padStart(4, "0");
  const hours = Number.parseInt(hhmm.slice(0, 2), 10);
  const minutes = Number.parseInt(hhmm.slice(2, 4), 10);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours > 23 ||
    minutes > 59
  ) {
    return null;
  }

  return { hours, minutes };
}

function parseLaunchDateParts(
  date: string,
): { year: number; month: number; day: number } | null {
  const trimmed = date.trim();
  if (/^TBD$/i.test(trimmed) || /late summer|Q\d/i.test(trimmed)) {
    return null;
  }

  const withoutNet = trimmed.replace(/^NET\s+/i, "").trim();

  const withYearRe = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/;
  const withYear = withYearRe.exec(withoutNet);
  if (withYear) {
    const month = MONTHS[withYear[1]!.toLowerCase()];
    const day = Number.parseInt(withYear[2]!, 10);
    const year = Number.parseInt(withYear[3]!, 10);
    if (month === undefined || Number.isNaN(day) || Number.isNaN(year)) {
      return null;
    }
    return { year, month, day };
  }

  const monthDayRe = /^([A-Za-z]+)\s+(\d{1,2})$/;
  const monthDay = monthDayRe.exec(withoutNet);
  if (!monthDay) {
    return null;
  }

  const month = MONTHS[monthDay[1]!.toLowerCase()];
  const day = Number.parseInt(monthDay[2]!, 10);
  if (month === undefined || Number.isNaN(day)) {
    return null;
  }

  const year = new Date().getUTCFullYear();

  return { year, month, day };
}

/** Best-effort UTC instant from Spaceflight Now date + launch time strings. */
export function parseLaunchInstant(
  date: string,
  launchtime: string,
): Date | null {
  const dateParts = parseLaunchDateParts(date);
  const timeParts = parseUtcTimeFromLaunchTime(launchtime);
  if (!dateParts || !timeParts) {
    return null;
  }

  return new Date(
    Date.UTC(
      dateParts.year,
      dateParts.month,
      dateParts.day,
      timeParts.hours,
      timeParts.minutes,
      0,
    ),
  );
}

/** Future instant with parseable UTC time — shown in the live countdown section. */
export function isActiveCountdownLaunch(
  launchAtUtc: string | null,
  nowMs: number = Date.now(),
): boolean {
  if (!launchAtUtc) {
    return false;
  }
  const targetMs = Date.parse(launchAtUtc);
  return !Number.isNaN(targetMs) && targetMs > nowMs;
}

function padCountdownUnit(n: number) {
  return n.toString().padStart(2, "0");
}

function rocketNameFromMission(
  mission: string | null | undefined,
): string | null {
  const trimmed = mission?.trim();
  if (!trimmed) {
    return null;
  }
  const rocket = trimmed.split("•")[0]?.trim();
  if (!rocket) {
    return trimmed;
  }
  return rocket;
}

function withRocketPrefix(rocketName: string | null, status: string): string {
  return rocketName ? `${rocketName} · ${status}` : status;
}

/** Tab title: rocket + live countdown, or TBD / Launched when not counting down. */
export function formatCountdownTabTitle(
  launchAtUtc: string | null,
  nowMs: number = Date.now(),
  mission?: string | null,
): string {
  const rocketName = rocketNameFromMission(mission);

  if (!launchAtUtc) {
    return withRocketPrefix(rocketName, "TBD");
  }

  const targetMs = Date.parse(launchAtUtc);
  if (Number.isNaN(targetMs)) {
    return withRocketPrefix(rocketName, "TBD");
  }

  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return withRocketPrefix(rocketName, "Launched");
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const time = `${padCountdownUnit(hours)}:${padCountdownUnit(minutes)}:${padCountdownUnit(seconds)}`;
  const countdown = days > 0 ? `${days}d ${time}` : time;
  return withRocketPrefix(rocketName, countdown);
}
