import type { Metadata } from "next";
import { Suspense } from "react";
import { SandboxDesk } from "@/components/spaces/SandboxDesk";
import { PAGE_META } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGE_META.sandbox.title,
  description: PAGE_META.sandbox.description,
};

export default function SandboxPage() {
  return (
    <Suspense fallback={<div className="empty-state">Loading sandbox…</div>}>
      <SandboxDesk />
    </Suspense>
  );
}
