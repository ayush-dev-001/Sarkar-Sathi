import type { Metadata } from "next";
import Saathi from "@/components/saathi/Saathi";

export const metadata: Metadata = { title: "Saathi se baat karein — Sarkari Saathi" };

export default function SaathiPage() {
  return <Saathi />;
}
