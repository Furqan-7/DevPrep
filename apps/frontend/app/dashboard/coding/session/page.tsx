import type { Metadata } from "next";
import { CodingRoom } from "@/components/coding/room/CodingRoom";

export const metadata: Metadata = { title: "Coding interview · DevPrep" };

export default function CodingInterviewPage() {
  return <CodingRoom />;
}
