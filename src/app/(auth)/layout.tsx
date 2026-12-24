import type { Metadata } from "next";
import "../globals.css";


export const metadata: Metadata = {
  title: "RivalMap",
  description: "Executive competitive intelligence platform",
};

/**
 * Auth layout — no AppShell, no sidebar.
 * Wraps /login, /signup, and future /invite pages.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827]">
      {children}
    </div>
  );
}
