import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create your free account",
  description: "Create your Saree Order Book (Velo) account to manage saree orders, product codes, PDF labels and customer WhatsApp updates in one place.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
