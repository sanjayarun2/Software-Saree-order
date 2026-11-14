import { supabase } from "@/lib/supabase";

export type OverviewShop = {
  shopId: string;
  shopName: string;
  orderCount: number;
  pendingCount: number;
  despatchedCount: number;
  paidCount: number;
  unpaidCount: number;
  lastOrderAt?: string | null;
};

export type Overview = {
  since: string;
  until: string | null;
  totals: {
    orderCount: number;
    pendingCount: number;
    despatchedCount: number;
    paidCount: number;
    unpaidCount: number;
    shopCount: number;
  };
  shops: OverviewShop[];
};

export type OpsShop = {
  id: string;
  shopId: string;
  shopName: string;
  email: string | null;
  mobile: string | null;
  productCodePrefix: string | null;
  maxDevices: number | null;
  orderCount: number;
  pendingCount: number;
  despatchedCount: number;
  lastOrderAt: string | null;
  lastSignInAt: string | null;
  signedUpAt: string | null;
  updatedAt: string | null;
};

export type OrderRow = {
  id: string;
  orderId: string;
  shopId: string;
  shopName: string;
  status: string;
  paymentStatus: string | null;
  quantity: number | null;
  courierName: string | null;
  bookingDate: string | null;
  despatchDate: string | null;
  bookedBy: string | null;
  bookedMobile: string | null;
  recipientDetails: string | null;
  senderDetails: string | null;
  trackingNumber?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

function rpcError(error: { message?: string } | null): never {
  throw new Error(error?.message || "Request failed");
}

export async function fetchOverview(
  since: string,
  until: string | null
): Promise<Overview> {
  const { data, error } = await supabase.rpc("platform_ops_overview", {
    p_since: since,
    p_until: until,
  });
  if (error) rpcError(error);
  return data as Overview;
}

export async function fetchShops(): Promise<OpsShop[]> {
  const { data, error } = await supabase.rpc("platform_ops_shops");
  if (error) rpcError(error);
  const rows = (data || []) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.shopId),
    shopId: String(r.shopId),
    shopName: String(r.shopName || r.shopId),
    email: (r.email as string) || null,
    mobile: (r.mobile as string) || null,
    productCodePrefix: (r.productCodePrefix as string) || null,
    maxDevices: (r.maxDevices as number) ?? null,
    orderCount: Number(r.orderCount || 0),
    pendingCount: Number(r.pendingCount || 0),
    despatchedCount: Number(r.despatchedCount || 0),
    lastOrderAt: (r.lastOrderAt as string) || null,
    lastSignInAt: (r.lastSignInAt as string) || null,
    signedUpAt: (r.signedUpAt as string) || null,
    updatedAt: (r.updatedAt as string) || null,
  }));
}

export async function fetchOrders(opts: {
  since: string;
  until?: string | null;
  shopId?: string | null;
  status?: string | null;
  payment?: string | null;
  limit?: number;
  offset?: number;
}): Promise<{ total: number; data: OrderRow[] }> {
  const { data, error } = await supabase.rpc("platform_ops_orders", {
    p_since: opts.since,
    p_until: opts.until ?? null,
    p_shop_id: opts.shopId || null,
    p_status: opts.status || null,
    p_payment: opts.payment || null,
    p_limit: opts.limit ?? 200,
    p_offset: opts.offset ?? 0,
  });
  if (error) rpcError(error);
  const body = data as { total?: number; data?: OrderRow[] };
  return { total: body.total ?? 0, data: body.data ?? [] };
}

export async function fetchOrder(id: string): Promise<OrderRow> {
  const { data, error } = await supabase.rpc("platform_ops_order_get", {
    p_id: id,
  });
  if (error) rpcError(error);
  return data as OrderRow;
}

export async function checkIsPlatformOps(): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_platform_ops");
  if (error) return false;
  return Boolean(data);
}
