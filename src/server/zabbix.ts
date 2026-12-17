import "server-only";

import { z } from "zod";

const hosts = z.array(z.object({
  hostid: z.string(),
  name: z.string(),
}));

const items = z.array(z.object({
  hostid: z.string(),
  key_: z.string(),
  lastclock: z.string(),
  lastvalue: z.string(),
}));

type Reachability = "reachable" | "unreachable" | "unknown";
type NetworkComputers =
  | { status: "disabled" | "unavailable" }
  | { status: "ready"; computers: { id: string; name: string; reachability: Reachability }[] };

export async function getNetworkComputers(): Promise<NetworkComputers> {
  const endpoint = process.env.ZABBIX_API_URL?.trim();
  const token = process.env.ZABBIX_API_TOKEN?.trim();
  const groupId = process.env.ZABBIX_PC_GROUP_ID?.trim();
  if (!endpoint && !token && !groupId) return { status: "disabled" };
  if (!endpoint || !token || !groupId || !/^[1-9]\d*$/.test(groupId)) {
    return { status: "unavailable" };
  }

  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.username || url.password ||
        url.search || url.hash || !url.pathname.endsWith("/api_jsonrpc.php")) {
      return { status: "unavailable" };
    }

    async function request(method: "host.get" | "item.get", params: Record<string, unknown>) {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json-rpc",
        },
        body: JSON.stringify({ jsonrpc: "2.0", method, params: { groupids: [groupId], ...params }, id: 1 }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error("Falha na API do Zabbix");
      const { result } = z.object({ result: z.array(z.unknown()) }).parse(await response.json());
      return result;
    }

    const [monitoredHosts, pingItems] = await Promise.all([
      request("host.get", { output: ["hostid", "name"], monitored_hosts: true }).then(result => hosts.parse(result)),
      request("item.get", {
        output: ["hostid", "key_", "lastclock", "lastvalue"],
        search: { key_: "icmpping" },
        startSearch: true,
        monitored: true,
      }).then(result => items.parse(result)).catch(() => []),
    ]);

    const now = Math.floor(Date.now() / 1000);
    const latestPings = new Map<string, { checkedAt: number; reachability: Reachability }>();
    for (const item of pingItems) {
      if (item.key_ !== "icmpping" && !item.key_.startsWith("icmpping[")) continue;
      if (item.lastvalue !== "0" && item.lastvalue !== "1") continue;
      const checkedAt = Number(item.lastclock);
      if (!Number.isFinite(checkedAt) || checkedAt < now - 300 || checkedAt > now) continue;
      if (checkedAt <= (latestPings.get(item.hostid)?.checkedAt ?? 0)) continue;
      latestPings.set(item.hostid, {
        checkedAt,
        reachability: item.lastvalue === "1" ? "reachable" : "unreachable",
      });
    }

    const computers = monitoredHosts.map(host => ({
      id: host.hostid,
      name: host.name,
      reachability: latestPings.get(host.hostid)?.reachability ?? "unknown",
    }));
    computers.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    return { status: "ready", computers };
  } catch {
    return { status: "unavailable" };
  }
}
