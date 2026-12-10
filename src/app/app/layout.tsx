import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { AppShell } from "@/components/app/AppShell";
import { WorkspaceProvider } from "@/components/app/WorkspaceProvider";
import { PAGE_META } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGE_META.run.title,
  description: PAGE_META.run.description,
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="studio h-dvh" />}>
      <WorkspaceProvider>
        <AppShell>{children}</AppShell>
      </WorkspaceProvider>
    </Suspense>
  );
}
