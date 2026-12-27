import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Your bookings",
  description:
    "Securely access your Hauslash appointment history with a one-time email code.",
};

export default function BookingsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
