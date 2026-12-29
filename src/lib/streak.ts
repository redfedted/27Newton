import type { MerchRequest, UploadItem } from "@/types/journal";

export interface StreakDayCell {
  dateKey: string;
  label: string;
  filled: boolean;
  isToday: boolean;
}

export interface ExplorerBadge {
  label: string;
  unlocked: boolean;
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
 * uploads. Defaults to filtering by `u.mine`, or pass `includeAll: true` when
 * passing pre-filtered uploads for a specific explorer.
 */
export function computeFieldLogStreak(
  uploads: UploadItem[],
  now: Date = new Date(),
  includeAll: boolean = false
): { streakDays: number; last14Days: StreakDayCell[] } {
  const loggedDates = new Set<string>();
  for (const u of uploads) {
    if ((!includeAll && !u.mine) || !u.createdAt) continue;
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

/** Compute explorer achievement badges for a list of uploads and merch requests. */
export function computeExplorerBadges(
  explorerUploads: UploadItem[],
  merchRequests: MerchRequest[]
): ExplorerBadge[] {
  const count = explorerUploads.length;
  return [
    { label: "FIRST LOG", unlocked: count >= 1 },
    {
      label: "CLOUD WATCHER",
      unlocked: explorerUploads.some((u) => u.promptId === "p06"),
    },
    { label: "TEE REQUESTED", unlocked: merchRequests.length >= 1 },
    { label: "FIELD REGULAR", unlocked: count >= 3 },
  ];
}
