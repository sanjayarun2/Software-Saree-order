"use client";

import dynamic from "next/dynamic";

const AdminApp = dynamic(() => import("@/admin/App"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        fontFamily: "system-ui, sans-serif",
        color: "#0f766e",
      }}
    >
      Loading Orderbook Ops…
    </div>
  ),
});

export default function AdminClient() {
  return <AdminApp />;
}
