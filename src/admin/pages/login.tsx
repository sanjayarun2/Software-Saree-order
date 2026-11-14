"use client";

import { useLogin } from "@refinedev/core";
import { Button, Card, Form, Input, Typography } from "antd";

export const LoginPage = () => {
  const { mutate: login, isPending } = useLogin();

  return (
    <div className="ob-admin-login-wrap">
      <Card className="ob-admin-login-card">
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Orderbook Ops
        </Typography.Title>
        <Typography.Paragraph type="secondary">
          Velosoft platform dashboard — all shops
        </Typography.Paragraph>
        <Form
          layout="vertical"
          onFinish={(values) =>
            login({ email: values.email, password: values.password })
          }
          requiredMark={false}
        >
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, message: "Enter email" }]}
          >
            <Input size="large" type="email" autoComplete="username" autoFocus />
          </Form.Item>
          <Form.Item
            name="password"
            label="Password"
            rules={[{ required: true, message: "Enter password" }]}
          >
            <Input.Password size="large" autoComplete="current-password" />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={isPending}
          >
            Sign in
          </Button>
        </Form>
      </Card>
    </div>
  );
};
