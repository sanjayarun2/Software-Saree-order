import dayjs, { type Dayjs } from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);
dayjs.extend(timezone);

export type RangeKey = "today" | "yesterday" | "7" | "30" | "90" | "all" | "custom";

const TZ = "Asia/Kolkata";

export type ResolvedRange = {
  range: RangeKey;
  since: string;
  until: string | null;
  label: string;
};

export function nowIst(): Dayjs {
  return dayjs().tz(TZ);
}

export function parseRangeParam(raw: string | null | undefined): RangeKey {
  if (
    raw === "yesterday" ||
    raw === "7" ||
    raw === "30" ||
    raw === "90" ||
    raw === "all" ||
    raw === "today" ||
    raw === "custom"
  ) {
    return raw;
  }
  return "today";
}

export function parseDayParam(raw: string | null | undefined): Dayjs | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const d = dayjs.tz(raw, TZ);
  return d.isValid() ? d.startOf("day") : null;
}

export function resolveRange(
  range: RangeKey,
  fromParam?: string | null,
  toParam?: string | null
): ResolvedRange {
  const todayStart = nowIst().startOf("day");

  if (range === "all") {
    return {
      range,
      since: "1970-01-01T00:00:00.000Z",
      until: null,
      label: "All time",
    };
  }

  if (range === "today") {
    return {
      range,
      since: todayStart.toISOString(),
      until: todayStart.add(1, "day").toISOString(),
      label: "Today",
    };
  }

  if (range === "yesterday") {
    const yStart = todayStart.subtract(1, "day");
    return {
      range,
      since: yStart.toISOString(),
      until: todayStart.toISOString(),
      label: "Yesterday",
    };
  }

  if (range === "custom") {
    let from = parseDayParam(fromParam) || todayStart;
    let to = parseDayParam(toParam) || from;
    if (to.isBefore(from)) {
      const tmp = from;
      from = to;
      to = tmp;
    }
    return {
      range,
      since: from.toISOString(),
      until: to.add(1, "day").startOf("day").toISOString(),
      label: `${from.format("DD MMM")} – ${to.format("DD MMM YYYY")}`,
    };
  }

  const days = Number(range);
  const since = todayStart.subtract(days, "day");
  return {
    range,
    since: since.toISOString(),
    until: null,
    label:
      range === "7"
        ? "Last 7 days"
        : range === "30"
          ? "Last 30 days"
          : "Last 90 days",
  };
}

export function labelForRange(
  range: RangeKey,
  from?: string | null,
  to?: string | null
): string {
  return resolveRange(range, from, to).label;
}

export const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "all", label: "All" },
  { value: "custom", label: "Custom" },
];
