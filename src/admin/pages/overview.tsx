"use client";

import {
  Alert,
  Card,
  Col,
  Input,
  Row,
  Space,
  Statistic,
  Table,
  Typography,
} from "antd";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { DateRangeBar } from "../components/DateRangeBar";
import {
  parseRangeParam,
  resolveRange,
  type RangeKey,
} from "../lib/dateRange";
import { fetchOverview, type Overview, type OverviewShop } from "../providers/api";

dayjs.extend(utc);
dayjs.extend(timezone);

export const OverviewPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const range = parseRangeParam(params.get("range"));
  const from = params.get("from");
  const to = params.get("to");
  const resolved = useMemo(
    () => resolveRange(range, from, to),
    [range, from, to]
  );

  const [shopQ, setShopQ] = useState("");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const applyRange = (next: {
    range: RangeKey;
    from?: string | null;
    to?: string | null;
  }) => {
    const p = new URLSearchParams(params);
    if (next.range === "today") p.delete("range");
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

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const body = await fetchOverview(resolved.since, resolved.until);
      setOverview(body);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [resolved.since, resolved.until]);

  useEffect(() => {
    void load();
  }, [load]);

  const shops = useMemo(() => {
    const rows = overview?.shops || [];
    if (!shopQ.trim()) return rows;
    const q = shopQ.trim().toLowerCase();
    return rows.filter((s) => s.shopName.toLowerCase().includes(q));
  }, [overview, shopQ]);

  const totals = overview?.totals;

  const goOrders = (opts?: { shopId?: string; status?: string }) => {
    const p = new URLSearchParams();
    p.set("range", range);
    if (range === "custom" && from && to) {
      p.set("from", from);
      p.set("to", to);
    }
    if (opts?.shopId) p.set("shopId", opts.shopId);
    if (opts?.status) p.set("status", opts.status);
    navigate(`/orders?${p.toString()}`);
  };

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <div className="ob-admin-page-head">
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>
            Overview
          </Typography.Title>
          <Typography.Text type="secondary">
            All shops — by created_at — {resolved.label}
          </Typography.Text>
        </div>
        <Space wrap>
          <DateRangeBar
            range={range}
            from={from}
            to={to}
            onChange={applyRange}
          />
          <Input.Search
            allowClear
            placeholder="Filter shops"
            onSearch={setShopQ}
            onChange={(e) => setShopQ(e.target.value)}
            style={{ width: 200 }}
          />
          <a onClick={() => void load()}>Refresh</a>
        </Space>
      </div>

      {error && <Alert type="error" message={error} showIcon />}

      <Row gutter={[16, 16]}>
        <Col xs={12} md={8} lg={4}>
          <Card loading={loading} hoverable onClick={() => goOrders()}>
            <Statistic title="Orders" value={totals?.orderCount ?? 0} />
          </Card>
        </Col>
        <Col xs={12} md={8} lg={4}>
          <Card
            loading={loading}
            hoverable
            onClick={() => goOrders({ status: "PENDING" })}
          >
            <Statistic title="Pending" value={totals?.pendingCount ?? 0} />
          </Card>
        </Col>
        <Col xs={12} md={8} lg={4}>
          <Card
            loading={loading}
            hoverable
            onClick={() => goOrders({ status: "DESPATCHED" })}
          >
            <Statistic
              title="Despatched"
              value={totals?.despatchedCount ?? 0}
            />
          </Card>
        </Col>
        <Col xs={12} md={8} lg={4}>
          <Card loading={loading}>
            <Statistic title="Paid" value={totals?.paidCount ?? 0} />
          </Card>
        </Col>
        <Col xs={12} md={8} lg={4}>
          <Card loading={loading}>
            <Statistic title="Unpaid" value={totals?.unpaidCount ?? 0} />
          </Card>
        </Col>
        <Col xs={12} md={8} lg={4}>
          <Card loading={loading} hoverable onClick={() => navigate("/shops")}>
            <Statistic title="Shops" value={totals?.shopCount ?? 0} />
          </Card>
        </Col>
      </Row>

      <Typography.Title level={5} style={{ marginBottom: 0 }}>
        Per shop ({shops.length})
      </Typography.Title>

      <Table<OverviewShop>
        loading={loading}
        rowKey="shopId"
        dataSource={shops}
        pagination={{ pageSize: 20 }}
        onRow={(r) => ({
          onClick: () => goOrders({ shopId: r.shopId }),
          style: { cursor: "pointer" },
        })}
        columns={[
          { title: "Shop", dataIndex: "shopName", ellipsis: true },
          { title: "Orders", dataIndex: "orderCount", width: 90 },
          { title: "Pending", dataIndex: "pendingCount", width: 90 },
          { title: "Despatched", dataIndex: "despatchedCount", width: 110 },
          { title: "Paid", dataIndex: "paidCount", width: 80 },
          { title: "Unpaid", dataIndex: "unpaidCount", width: 90 },
          {
            title: "Last order",
            dataIndex: "lastOrderAt",
            width: 170,
            render: (v: string | null | undefined) =>
              v
                ? dayjs(v).tz("Asia/Kolkata").format("DD MMM YYYY, hh:mm a")
                : "—",
          },
        ]}
      />
    </Space>
  );
};
