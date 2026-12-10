import type { Metadata } from "next";
import { DraftDesk } from "@/components/spaces/DraftDesk";
import { PAGE_META } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGE_META.draft.title,
  description: PAGE_META.draft.description,
};

export default function DraftPage() {
  return <DraftDesk />;
}
