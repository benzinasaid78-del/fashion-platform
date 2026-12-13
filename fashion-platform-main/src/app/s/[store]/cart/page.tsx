import { redirect } from "next/navigation";

export default async function Removed({ params }: { params: Promise<{ store: string }> }) {
  redirect(`/s/${(await params).store}`);
}
