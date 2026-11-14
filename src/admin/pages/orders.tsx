"use client";

import { List, ShowButton, useTable } from "@refinedev/antd";
import { useList } from "@refinedev/core";
import { Input, Select, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { DateRangeBar } from "../components/DateRangeBar";
import {
  parseRangeParam,
  resolveRange,
  type RangeKey,
} from "../lib/dateRange";
import type { OrderRow, OpsShop } from "../providers/api";

dayjs.extend(utc);
dayjs.extend(timezone);

export const OrderList = () => {
  const [params, setParams] = useSearchParams();
  const shopId = params.get("shopId") || "";
  const range = parseRangeParam(params.get("range") || "all");
  const from = params.get("from");
  const to = params.get("to");
  const status = params.get("status") || "";
  const payment = params.get("payment") || "";
  const resolved = useMemo(
    () => resolveRange(range, from, to),
    [range, from, to]
  );
  const [q, setQ] = useState(params.get("q") || "");

  const applyRange = (next: {
    range: RangeKey;
    from?: string | null;
    to?: string | null;
  }) => {
    const p = new URLSearchParams(params);
    if (next.range === "all") p.delete("range");
    else p.set("range", next.range);

    if (next.range === "custom" && next.from && next.to) {
      p.set("from", next.from);
      p.set("to", next.to);
    } else {
      p.delete("from");
      p.delete("to");
    }
    setParams(p, { replace: true });
  };

  const shopsQuery = useList<OpsShop>({ resource: "shops" });
  const shops = shopsQuery.result?.data || [];

  const { tableProps } = useTable<OrderRow>({
    resource: "orders",
    syncWithLocation: false,
    pagination: { pageSize: 50 },
    meta: {
      shopId: shopId || undefined,
      since: resolved.since,
      until: resolved.until || undefined,
      status: status || undefined,
      payment: payment || undefined,
    },
    queryOptions: {
      queryKey: [
        "orders",
        shopId,
        resolved.since,
        resolved.until,
        status,
        payment,
      ],
    },
  });

  const filtered = useMemo(() => {
    const rows = (tableProps.dataSource || []) as OrderRow[];
    if (!q.trim()) return rows;
    const needle = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        r.orderId.toLowerCase().includes(needle) ||
        r.shopName.toLowerCase().includes(needle) ||
        (r.bookedBy || "").toLowerCase().includes(needle) ||
        (r.bookedMobile || "").includes(needle) ||
        (r.recipientDetails || "").toLowerCase().includes(needle)
    );
  }, [tableProps.dataSource, q]);

  return (
    <List
      title="Orders"
      headerProps={{
        subTitle: (
          <Typography.Text type="secondary">{resolved.label}</Typography.Text>
        ),
      }}
    >
      <Space wrap style={{ marginBottom: 16 }} size="middle">
        <DateRangeBar
          range={range}
          from={from}
          to={to}
          onChange={applyRange}
        />
        <Select
          allowClear
          placeholder="All shops"
          style={{ minWidth: 220 }}
          value={shopId || undefined}
          onChange={(v) => {
            const next = new URLSearchParams(params);
            if (v) next.set("shopId", v);
            else next.delete("shopId");
            setParams(next);
          }}
          options={shops.map((s) => ({
            value: s.shopId || s.id,
            label: s.shopName,
          }))}
          showSearch
          optionFilterProp="label"
        />
        <Select
          allowClear
          placeholder="Status"
          style={{ width: 140 }}
          value={status || undefined}
          onChange={(v) => {
            const next = new URLSearchParams(params);
            if (v) next.set("status", v);
            else next.delete("status");
            setParams(next, { replace: true });
          }}
          options={[
            { value: "PENDING", label: "Pending" },
            { value: "DESPATCHED", label: "Despatched" },
          ]}
        />
        <Select
          allowClear
          placeholder="Payment"
          style={{ width: 140 }}
          value={payment || undefined}
          onChange={(v) => {
            const next = new URLSearchParams(params);
            if (v) next.set("payment", v);
            else next.delete("payment");
            setParams(next, { replace: true });
          }}
          options={[
            { value: "paid", label: "Paid" },
            { value: "unpaid", label: "Unpaid" },
            { value: "none", label: "No payment" },
          ]}
        />
        <Input.Search
          allowClear
          placeholder="Search id, name, mobile"
          style={{ width: 240 }}
          defaultValue={q}
          onSearch={setQ}
        />
      </Space>

      <Table
        {...tableProps}
        dataSource={filtered}
        rowKey="id"
        scroll={{ x: 1000 }}
      >
        <Table.Column dataIndex="shopName" title="Shop" width={160} ellipsis />
        <Table.Column
          dataIndex="orderId"
          title="Order"
          width={120}
          render={(v: string) => (
            <Typography.Text code style={{ fontSize: 12 }}>
              {String(v).slice(0, 8)}…
            </Typography.Text>
          )}
        />
        <Table.Column
          dataIndex="createdAt"
          title="Created (IST)"
          width={180}
          render={(v: string | null) =>
            v
              ? dayjs(v).tz("Asia/Kolkata").format("DD MMM YYYY, hh:mm a")
              : "—"
          }
        />
        <Table.Column dataIndex="bookedBy" title="Booked by" ellipsis />
        <Table.Column dataIndex="bookedMobile" title="Mobile" width={120} />
        <Table.Column dataIndex="quantity" title="Qty" width={70} />
        <Table.Column
          dataIndex="status"
          title="Status"
          width={120}
          render={(v: string) => (
            <Tag color={v === "DESPATCHED" ? "green" : "orange"}>
              {v || "—"}
            </Tag>
          )}
        />
        <Table.Column
          dataIndex="paymentStatus"
          title="Payment"
          width={100}
          render={(v: string | null) =>
            v ? (
              <Tag color={v === "paid" ? "green" : "gold"}>{v}</Tag>
            ) : (
              "—"
            )
          }
        />
        <Table.Column
          title=""
          width={70}
          render={(_, r: OrderRow) => (
            <ShowButton hideText size="small" recordItemId={r.id} />
          )}
        />
      </Table>
    </List>
  );
};
