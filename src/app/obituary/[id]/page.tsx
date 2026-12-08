import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ObituaryRecord from "@/components/ObituaryRecord";
import { isRecordId } from "@/lib/obituary-api";

// Do not fetch Express during server rendering or metadata generation.
export const metadata: Metadata = {
  title: "Obituary Record | Fairview City Library",
  description: "View an obituary record from the Fairview City Library local history collection.",
};
export default async function RecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isRecordId(id)) notFound();
  return <ObituaryRecord key={id} id={id}/>;
}
