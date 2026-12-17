import { redirect } from "next/navigation";
import { panelDestination, requireSession } from "@/lib/require-session";

export default async function Home() {
  redirect(panelDestination(await requireSession()));
}
