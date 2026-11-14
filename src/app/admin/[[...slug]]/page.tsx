import AdminClient from "./AdminClient";

export function generateStaticParams() {
  return [
    { slug: [] },
    { slug: ["login"] },
    { slug: ["orders"] },
    { slug: ["shops"] },
    { slug: ["orders", "show", "_"] },
  ];
}

export default function AdminCatchAllPage() {
  return <AdminClient />;
}
