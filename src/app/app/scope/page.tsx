import type { Metadata } from "next";
import { ScopeDesk } from "@/components/spaces/ScopeDesk";
import { PAGE_META } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGE_META.scope.title,
  description: PAGE_META.scope.description,
};

export default function ScopePage() {
  return <ScopeDesk />;
}
