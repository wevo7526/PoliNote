import type { Metadata } from "next";
import { SourcesDesk } from "@/components/spaces/SourcesDesk";
import { PAGE_META } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGE_META.sources.title,
  description: PAGE_META.sources.description,
};

export default function SourcesPage() {
  return <SourcesDesk />;
}
