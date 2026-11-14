"use client";

import { Show } from "@refinedev/antd";
import { useShow } from "@refinedev/core";
import { Descriptions, Tag, Typography } from "antd";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { useParams } from "react-router";
import type { OrderRow } from "../providers/api";

dayjs.extend(utc);
dayjs.extend(timezone);

function fmt(v: string | null | undefined) {
  if (!v) return "—";
  return dayjs(v).tz("Asia/Kolkata").format("DD MMM YYYY, hh:mm a");
}

export const OrderShow = () => {
  const { id } = useParams();
  const { query } = useShow<OrderRow>({
    resource: "orders",
    id,
  });

  const record = query.data?.data;
  const paid = (record?.paymentStatus || "").toLowerCase() === "paid";

  return (
    <Show isLoading={query.isLoading} title={`Order ${record?.orderId || ""}`}>
      <Descriptions bordered size="small" column={1}>
        <Descriptions.Item label="Shop">{record?.shopName}</Descriptions.Item>
        <Descriptions.Item label="Order ID">
          <Typography.Text copyable>{record?.orderId}</Typography.Text>
        </Descriptions.Item>
        <Descriptions.Item label="Status">
          <Tag color={record?.status === "DESPATCHED" ? "green" : "orange"}>
            {record?.status || "—"}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Payment">
          {record?.paymentStatus ? (
            <Tag color={paid ? "green" : "gold"}>{record.paymentStatus}</Tag>
          ) : (
            "—"
          )}
        </Descriptions.Item>
        <Descriptions.Item label="Created">{fmt(record?.createdAt)}</Descriptions.Item>
        <Descriptions.Item label="Booking date">
          {record?.bookingDate || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Despatch date">
          {record?.despatchDate || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Quantity">
          {record?.quantity ?? "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Courier">
          {record?.courierName || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Tracking">
          {record?.trackingNumber || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Booked by">
          {record?.bookedBy || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Mobile">
          {record?.bookedMobile || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Recipient">
          <Typography.Paragraph
            style={{ whiteSpace: "pre-wrap", margin: 0 }}
          >
            {record?.recipientDetails || "—"}
          </Typography.Paragraph>
        </Descriptions.Item>
        <Descriptions.Item label="Sender">
          <Typography.Paragraph
            style={{ whiteSpace: "pre-wrap", margin: 0 }}
          >
            {record?.senderDetails || "—"}
          </Typography.Paragraph>
        </Descriptions.Item>
      </Descriptions>
    </Show>
  );
};
