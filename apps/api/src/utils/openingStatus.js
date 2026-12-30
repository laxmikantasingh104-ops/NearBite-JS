import { BUSINESS_STATUS, DEFAULT_TIMEZONE, OPEN_STATUS, OPEN_STATUS_LABELS } from '@nearbite/shared';

const DAY_INDEX_MAP = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function parseTimeToMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== 'string') return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatMinutesToDisplay(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function getZonedParts(date, timeZone = DEFAULT_TIMEZONE) {
  let safeZone = timeZone || DEFAULT_TIMEZONE;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: safeZone }).format(date);
  } catch {
    safeZone = DEFAULT_TIMEZONE;
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: safeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const map = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const hour = map.hour === '24' ? 0 : Number(map.hour);
  const minute = Number(map.minute);
  const dateKey = `${map.year}-${map.month}-${map.day}`;

  return {
    timeZone: safeZone,
    dateKey,
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    dayOfWeek: DAY_INDEX_MAP[map.weekday] ?? 0,
    minutesNow: hour * 60 + minute,
  };
}

function addDaysToDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utc.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getPeriodsForDay(dayOfWeek, dateKey, weeklyHours = [], specialHours = []) {
  const special = specialHours.find((sh) => sh.date === dateKey);
  if (special) {
    if (special.isClosed) {
      return { isClosed: true, isSpecialHour: true, note: special.reason || 'Holiday', periods: [] };
    }
    return {
      isClosed: false,
      isSpecialHour: true,
      note: special.reason || 'Special hours',
      periods: normalizePeriods(special.periods || [{ openTime: special.openTime, closeTime: special.closeTime }]),
    };
  }

  const regular = weeklyHours.find((wh) => wh.dayOfWeek === dayOfWeek);
  if (!regular || regular.isClosed) {
    return { isClosed: true, isSpecialHour: false, note: null, periods: [] };
  }

  return {
    isClosed: false,
    isSpecialHour: false,
    note: null,
    periods: normalizePeriods(regular.periods || []),
  };
}

function normalizePeriods(periods) {
  const parsed = [];
  for (const period of periods) {
    const start = parseTimeToMinutes(period?.openTime);
    const endRaw = parseTimeToMinutes(period?.closeTime);
    if (start === null || endRaw === null) continue;
    // Handle 24-hour or overnight windows (e.g. 20:00 -> 02:00)
    const isOvernight = endRaw <= start;
    const end = isOvernight ? endRaw + 1440 : endRaw;
    parsed.push({
      start,
      end,
      openTime: period.openTime,
      closeTime: period.closeTime,
      isOvernight,
    });
  }
  return parsed.sort((a, b) => a.start - b.start);
}

/**
 * Computes real-time business opening status strictly on the server
 * using the business's configured IANA timezone.
 */
export function calculateOpeningStatus({
  business,
  weeklyHours = [],
  specialHours = [],
  now = new Date(),
  openingSoonThresholdMinutes = 60,
  closingSoonThresholdMinutes = 45,
}) {
  const tz = business?.timezone || DEFAULT_TIMEZONE;

  if (business?.status === BUSINESS_STATUS.PERMANENTLY_CLOSED) {
    return {
      status: OPEN_STATUS.CLOSED,
      label: 'Permanently Closed',
      isOpen: false,
      todayHoursText: 'Permanently closed',
      nextChangeText: null,
      isSpecialHour: false,
      specialNote: null,
      timezone: tz,
    };
  }

  if (business?.status === BUSINESS_STATUS.TEMPORARILY_CLOSED) {
    return {
      status: OPEN_STATUS.CLOSED,
      label: 'Temporarily Closed',
      isOpen: false,
      todayHoursText: business.temporaryClosureReason || 'Temporarily closed',
      nextChangeText: business.temporaryClosureUntil
        ? `Expected reopen: ${new Date(business.temporaryClosureUntil).toLocaleDateString('en-IN')}`
        : null,
      isSpecialHour: true,
      specialNote: business.temporaryClosureReason || 'Temporarily closed',
      timezone: tz,
    };
  }

  const local = getZonedParts(now, tz);
  const yesterdayKey = addDaysToDateKey(local.dateKey, -1);
  const yesterdayDow = (local.dayOfWeek + 6) % 7;

  const yesterdaySchedule = getPeriodsForDay(yesterdayDow, yesterdayKey, weeklyHours, specialHours);
  const todaySchedule = getPeriodsForDay(local.dayOfWeek, local.dateKey, weeklyHours, specialHours);

  const todayHoursText =
    todaySchedule.periods.length > 0
      ? todaySchedule.periods
          .map((p) => `${formatMinutesToDisplay(p.start)} - ${formatMinutesToDisplay(p.end)}`)
          .join(', ')
      : todaySchedule.isClosed
        ? 'Closed today'
        : 'Hours not listed';

  // Build candidate windows covering overnight spillover from yesterday + today
  const activeWindows = [];
  for (const p of yesterdaySchedule.periods) {
    if (p.isOvernight) {
      activeWindows.push({ start: p.start - 1440, end: p.end - 1440 });
    }
  }
  for (const p of todaySchedule.periods) {
    activeWindows.push({ start: p.start, end: p.end });
  }

  const nowMin = local.minutesNow;

  // Check if currently open
  for (const win of activeWindows) {
    if (nowMin >= win.start && nowMin < win.end) {
      const remaining = win.end - nowMin;
      const isClosingSoon = remaining <= closingSoonThresholdMinutes;
      const status = isClosingSoon ? OPEN_STATUS.CLOSING_SOON : OPEN_STATUS.OPEN;
      return {
        status,
        label: OPEN_STATUS_LABELS[status],
        isOpen: true,
        todayHoursText,
        nextChangeText: `Closes at ${formatMinutesToDisplay(win.end)}`,
        isSpecialHour: todaySchedule.isSpecialHour,
        specialNote: todaySchedule.note,
        timezone: local.timeZone,
      };
    }
  }

  // Check if opening later today
  const upcomingToday = todaySchedule.periods.find((p) => p.start > nowMin);
  if (upcomingToday) {
    const minsUntilOpen = upcomingToday.start - nowMin;
    const isOpeningSoon = minsUntilOpen <= openingSoonThresholdMinutes;
    const status = isOpeningSoon ? OPEN_STATUS.OPENING_SOON : OPEN_STATUS.CLOSED;
    return {
      status,
      label: OPEN_STATUS_LABELS[status],
      isOpen: false,
      todayHoursText,
      nextChangeText: `Opens at ${formatMinutesToDisplay(upcomingToday.start)}`,
      isSpecialHour: todaySchedule.isSpecialHour,
      specialNote: todaySchedule.note,
      timezone: local.timeZone,
    };
  }

  // No hours listed at all
  if (weeklyHours.length === 0 && specialHours.length === 0) {
    return {
      status: OPEN_STATUS.CLOSED,
      label: 'Hours Unlisted',
      isOpen: false,
      todayHoursText: 'Hours not provided yet',
      nextChangeText: null,
      isSpecialHour: false,
      specialNote: null,
      timezone: local.timeZone,
    };
  }

  // Look ahead up to 7 days for next opening
  let nextChangeText = null;
  for (let offset = 1; offset <= 7; offset += 1) {
    const dKey = addDaysToDateKey(local.dateKey, offset);
    const dow = (local.dayOfWeek + offset) % 7;
    const sched = getPeriodsForDay(dow, dKey, weeklyHours, specialHours);
    if (sched.periods.length > 0) {
      const dayLabel = offset === 1 ? 'tomorrow' : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dow];
      nextChangeText = `Opens ${dayLabel} at ${formatMinutesToDisplay(sched.periods[0].start)}`;
      break;
    }
  }

  const status = todaySchedule.isClosed ? OPEN_STATUS.CLOSED_TODAY : OPEN_STATUS.CLOSED;
  return {
    status,
    label: OPEN_STATUS_LABELS[status],
    isOpen: false,
    todayHoursText,
    nextChangeText,
    isSpecialHour: todaySchedule.isSpecialHour,
    specialNote: todaySchedule.note,
    timezone: local.timeZone,
  };
}
