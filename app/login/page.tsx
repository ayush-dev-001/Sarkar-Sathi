import type { Metadata } from "next";
import Login from "@/components/login/Login";

export const metadata: Metadata = { title: "Login — Sarkari Saathi" };

export default function LoginPage() {
  return <Login />;
}
