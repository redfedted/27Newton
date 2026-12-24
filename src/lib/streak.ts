import type { UploadItem } from "@/types/journal";

export interface StreakDayCell {
  dateKey: string;
  label: string;
  filled: boolean;
  isToday: boolean;
}

/** Format a Date as YYYY-MM-DD in the user's local timezone. */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(base: Date, deltaDays: number): Date {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  copy.setDate(copy.getDate() + deltaDays);
  return copy;
}

/**
 * Compute consecutive-day streak and a 14-day calendar grid from timestamped
 * user uploads (`u.mine && u.createdAt`).
 */
export function computeFieldLogStreak(
  uploads: UploadItem[],
  now: Date = new Date()
): { streakDays: number; last14Days: StreakDayCell[] } {
  const loggedDates = new Set<string>();
  for (const u of uploads) {
    if (!u.mine || !u.createdAt) continue;
    const parsed = new Date(u.createdAt);
    if (Number.isNaN(parsed.getTime())) continue;
    loggedDates.add(toLocalDateKey(parsed));
  }

  const todayKey = toLocalDateKey(now);
  const yesterdayKey = toLocalDateKey(addDays(now, -1));

  let streakDays = 0;
  let cursorOffset: number | null = null;
  if (loggedDates.has(todayKey)) {
    cursorOffset = 0;
  } else if (loggedDates.has(yesterdayKey)) {
    cursorOffset = -1;
  }

  if (cursorOffset !== null) {
    while (loggedDates.has(toLocalDateKey(addDays(now, cursorOffset)))) {
      streakDays += 1;
      cursorOffset -= 1;
    }
  }

  const last14Days: StreakDayCell[] = Array.from({ length: 14 }, (_, idx) => {
    const offset = idx - 13; // -13 .. 0 (today)
    const date = addDays(now, offset);
    const dateKey = toLocalDateKey(date);
    const label = date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
    return {
      dateKey,
      label,
      filled: loggedDates.has(dateKey),
      isToday: offset === 0,
    };
  });

  return { streakDays, last14Days };
}
