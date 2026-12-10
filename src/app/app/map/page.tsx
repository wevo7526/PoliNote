import type { Metadata } from "next";
import { MapDesk } from "@/components/spaces/MapDesk";
import { PAGE_META } from "@/lib/site";

export const metadata: Metadata = {
  title: PAGE_META.map.title,
  description: PAGE_META.map.description,
};

export default function MapPage() {
  return <MapDesk />;
}
