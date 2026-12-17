import { redirect } from "next/navigation";
import { requirePanelSession } from "@/lib/require-session";

export default async function Home() {
  await requirePanelSession();
  redirect("/componentes");
}
