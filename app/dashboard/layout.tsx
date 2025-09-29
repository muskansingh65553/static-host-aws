import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard - StaticHost",
  description: "Manage your static hosting projects, deployments, and analytics with StaticHost dashboard.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      {children}
    </div>
  );
}
