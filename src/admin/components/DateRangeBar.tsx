"use client";

import { DatePicker, Segmented, Space } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import {
  RANGE_OPTIONS,
  type RangeKey,
  parseDayParam,
} from "../lib/dateRange";

type Props = {
  range: RangeKey;
  from: string | null;
  to: string | null;
  onChange: (next: {
    range: RangeKey;
    from?: string | null;
    to?: string | null;
  }) => void;
};

export function DateRangeBar({ range, from, to, onChange }: Props) {
  const fromDay = parseDayParam(from) || dayjs();
  const toDay = parseDayParam(to) || fromDay;

  return (
    <Space wrap size="middle">
      <Segmented
        value={range}
        onChange={(v) => {
          const next = v as RangeKey;
          if (next === "custom") {
            const f = dayjs().subtract(7, "day").format("YYYY-MM-DD");
            const t = dayjs().format("YYYY-MM-DD");
            onChange({ range: next, from: from || f, to: to || t });
          } else {
            onChange({ range: next, from: null, to: null });
          }
        }}
        options={RANGE_OPTIONS.map((o) => ({
          value: o.value,
          label: o.label,
        }))}
      />
      {range === "custom" && (
        <DatePicker.RangePicker
          allowClear={false}
          value={[fromDay, toDay] as [Dayjs, Dayjs]}
          format="DD MMM YYYY"
          onChange={(vals) => {
            if (!vals?.[0] || !vals?.[1]) return;
            onChange({
              range: "custom",
              from: vals[0].format("YYYY-MM-DD"),
              to: vals[1].format("YYYY-MM-DD"),
            });
          }}
        />
      )}
    </Space>
  );
}
