import type {
  BaseRecord,
  DataProvider,
  GetListParams,
  GetListResponse,
  GetOneParams,
  GetOneResponse,
} from "@refinedev/core";
import { fetchOrder, fetchOrders, fetchShops, type OrderRow, type OpsShop } from "./api";

export const dataProvider: DataProvider = {
  getList: async <TData extends BaseRecord = BaseRecord>({
    resource,
    meta,
    pagination,
  }: GetListParams): Promise<GetListResponse<TData>> => {
    if (resource === "shops") {
      const data = await fetchShops();
      return { data: data as unknown as TData[], total: data.length };
    }

    if (resource === "orders") {
      const current = pagination?.currentPage ?? 1;
      const pageSize = pagination?.pageSize ?? 50;
      const res = await fetchOrders({
        since: (meta?.since as string) || "1970-01-01T00:00:00.000Z",
        until: (meta?.until as string) || null,
        shopId: (meta?.shopId as string) || null,
        status: (meta?.status as string) || null,
        payment: (meta?.payment as string) || null,
        limit: pageSize,
        offset: (current - 1) * pageSize,
      });
      return {
        data: res.data as unknown as TData[],
        total: res.total,
      };
    }

    return { data: [] as TData[], total: 0 };
  },

  getOne: async <TData extends BaseRecord = BaseRecord>({
    resource,
    id,
  }: GetOneParams): Promise<GetOneResponse<TData>> => {
    if (resource === "shops") {
      const shops = await fetchShops();
      const row = shops.find((s: OpsShop) => s.id === String(id));
      if (!row) throw new Error("Shop not found");
      return { data: row as unknown as TData };
    }
    if (resource === "orders") {
      const row = await fetchOrder(String(id));
      return { data: row as unknown as TData };
    }
    throw new Error("Unknown resource");
  },

  create: async () => {
    throw new Error("Create not supported");
  },
  update: async () => {
    throw new Error("Update not supported");
  },
  deleteOne: async () => {
    throw new Error("Delete not supported");
  },
  getApiUrl: () => "supabase-rpc",
};

export type { OrderRow, OpsShop };
