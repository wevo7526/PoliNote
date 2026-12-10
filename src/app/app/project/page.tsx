import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectDesk } from "@/components/spaces/ProjectDesk";
import { PAGE_META } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGE_META.project.title,
  description: PAGE_META.project.description,
};

export default function ProjectPage() {
  return (
    <Suspense fallback={<div className="empty-state">Loading project…</div>}>
      <ProjectDesk />
    </Suspense>
  );
}
