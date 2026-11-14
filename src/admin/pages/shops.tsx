"use client";

import { List, useTable } from "@refinedev/antd";
import { Input, Space, Table, Typography } from "antd";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import type { OpsShop } from "../providers/api";

dayjs.extend(utc);
dayjs.extend(timezone);

function fmtIst(v: string | null | undefined) {
  if (!v) return "—";
  return dayjs(v).tz("Asia/Kolkata").format("DD MMM YYYY, hh:mm a");
}

export const ShopList = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const { tableProps } = useTable<OpsShop>({
    resource: "shops",
    syncWithLocation: false,
    pagination: { pageSize: 50 },
  });

  const data = useMemo(() => {
    const rows = (tableProps.dataSource || []) as OpsShop[];
    if (!q.trim()) return rows;
    const needle = q.trim().toLowerCase();
    return rows.filter(
      (s) =>
        s.shopName.toLowerCase().includes(needle) ||
        (s.email || "").toLowerCase().includes(needle) ||
        (s.mobile || "").includes(needle) ||
        (s.productCodePrefix || "").toLowerCase().includes(needle)
    );
  }, [tableProps.dataSource, q]);

  return (
    <List
      title="Shops"
      headerProps={{
        subTitle: (
          <Typography.Text type="secondary">
            Sorted by last APK / app sign-in (IST)
          </Typography.Text>
        ),
      }}
    >
      <Space style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          placeholder="Search email, mobile, prefix"
          style={{ width: 280 }}
          onSearch={setQ}
          onChange={(e) => setQ(e.target.value)}
        />
      </Space>
      <Table
        {...tableProps}
        dataSource={data}
        rowKey="id"
        scroll={{ x: 1100 }}
        onRow={(r) => ({
          onClick: () => navigate(`/orders?shopId=${r.shopId}&range=all`),
          style: { cursor: "pointer" },
        })}
      >
        <Table.Column dataIndex="shopName" title="Shop" ellipsis />
        <Table.Column dataIndex="email" title="Email" ellipsis />
        <Table.Column dataIndex="mobile" title="Mobile" width={130} />
        <Table.Column
          dataIndex="productCodePrefix"
          title="Prefix"
          width={90}
        />
        <Table.Column
          dataIndex="lastSignInAt"
          title="Last login"
          width={170}
          render={(v: string | null) => fmtIst(v)}
        />
        <Table.Column
          dataIndex="signedUpAt"
          title="Signed up"
          width={170}
          render={(v: string | null) => fmtIst(v)}
        />
        <Table.Column dataIndex="orderCount" title="Orders" width={80} />
        <Table.Column dataIndex="pendingCount" title="Pending" width={80} />
        <Table.Column
          dataIndex="lastOrderAt"
          title="Last order"
          width={170}
          render={(v: string | null) => fmtIst(v)}
        />
      </Table>
    </List>
  );
};
