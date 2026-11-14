"use client";

import { Authenticated, Refine } from "@refinedev/core";
import {
  ErrorComponent,
  ThemedLayout,
  ThemedSider,
  ThemedTitle,
  useNotificationProvider,
} from "@refinedev/antd";
import "@refinedev/antd/dist/reset.css";
import routerProvider, {
  CatchAllNavigate,
  DocumentTitleHandler,
  UnsavedChangesNotifier,
} from "@refinedev/react-router";
import { App as AntdApp, ConfigProvider } from "antd";
import {
  DashboardOutlined,
  ShoppingOutlined,
  ShopOutlined,
} from "@ant-design/icons";
import { BrowserRouter, Outlet, Route, Routes } from "react-router";
import { authProvider } from "./providers/authProvider";
import { dataProvider } from "./providers/dataProvider";
import { LoginPage } from "./pages/login";
import { OverviewPage } from "./pages/overview";
import { ShopList } from "./pages/shops";
import { OrderList } from "./pages/orders";
import { OrderShow } from "./pages/order-show";
import "./index.css";

export default function AdminApp() {
  return (
    <div className="ob-admin-root">
      <BrowserRouter basename="/admin">
        <ConfigProvider
          theme={{
            token: {
              colorPrimary: "#0f766e",
              borderRadius: 8,
              fontFamily:
                '"DM Sans", "Segoe UI", system-ui, -apple-system, sans-serif',
            },
          }}
        >
          <AntdApp>
            <Refine
              authProvider={authProvider}
              dataProvider={dataProvider}
              routerProvider={routerProvider}
              notificationProvider={useNotificationProvider}
              resources={[
                {
                  name: "overview",
                  list: "/",
                  meta: { label: "Overview", icon: <DashboardOutlined /> },
                },
                {
                  name: "orders",
                  list: "/orders",
                  show: "/orders/show/:id",
                  meta: { label: "Orders", icon: <ShoppingOutlined /> },
                },
                {
                  name: "shops",
                  list: "/shops",
                  meta: { label: "Shops", icon: <ShopOutlined /> },
                },
              ]}
              options={{
                syncWithLocation: true,
                warnWhenUnsavedChanges: true,
              }}
            >
              <Routes>
                <Route
                  element={
                    <Authenticated
                      key="authenticated-layout"
                      fallback={<CatchAllNavigate to="/login" />}
                    >
                      <ThemedLayout
                        Title={({ collapsed }) => (
                          <ThemedTitle
                            collapsed={collapsed}
                            text="Orderbook Ops"
                            icon={
                              <span className="ob-admin-brand-mark">O</span>
                            }
                          />
                        )}
                        Sider={() => (
                          <ThemedSider
                            Title={({ collapsed }) => (
                              <ThemedTitle
                                collapsed={collapsed}
                                text="Orderbook Ops"
                                icon={
                                  <span className="ob-admin-brand-mark">O</span>
                                }
                              />
                            )}
                          />
                        )}
                      >
                        <Outlet />
                      </ThemedLayout>
                    </Authenticated>
                  }
                >
                  <Route index element={<OverviewPage />} />
                  <Route path="/orders" element={<OrderList />} />
                  <Route path="/orders/show/:id" element={<OrderShow />} />
                  <Route path="/shops" element={<ShopList />} />
                  <Route path="*" element={<ErrorComponent />} />
                </Route>
                <Route
                  element={
                    <Authenticated
                      key="authenticated-auth"
                      fallback={<Outlet />}
                    >
                      <CatchAllNavigate to="/" />
                    </Authenticated>
                  }
                >
                  <Route path="/login" element={<LoginPage />} />
                </Route>
              </Routes>
              <UnsavedChangesNotifier />
              <DocumentTitleHandler handler={() => "Orderbook Ops"} />
            </Refine>
          </AntdApp>
        </ConfigProvider>
      </BrowserRouter>
    </div>
  );
}
