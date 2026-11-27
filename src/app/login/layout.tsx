import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to Saree Order Book (Velo) to book saree orders, track dispatch, print PDF labels and send WhatsApp updates to customers.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
