import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Contact Hauslash",
  description:
    "Contact Hauslash for treatment guidance, patch-test questions or appointment support.",
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
