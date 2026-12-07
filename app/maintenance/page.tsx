import type { Metadata } from "next";
import MaintenanceView from "./MaintenanceView";
import "./maintenance.css";

export const metadata: Metadata = { title: "Sarkari Saathi — Under maintenance", robots: { index: false } };

export default function Maintenance() {
  return <MaintenanceView />;
}
