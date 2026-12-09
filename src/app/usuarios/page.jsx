import { requireSession } from "@/lib/require-session";
import Painel from "./Painel";

export default async function Page() {
  await requireSession("/usuarios");
  return <Painel />;
}
