import type { Metadata } from "next";
import { RunDesk } from "@/components/spaces/RunDesk";
import { PAGE_META } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGE_META.run.title,
  description: PAGE_META.run.description,
};

export default function RunPage() {
  return <RunDesk />;
}
