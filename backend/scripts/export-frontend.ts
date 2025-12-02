import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "fs";
import { resolve } from "path";

type DeploymentFile = {
  address: string;
  abi: unknown[];
  chainId?: number;
  chainName?: string;
};

function listDeploymentEntries(): Array<{ path: string; network: string; mtimeMs: number }> {
  const base = resolve(process.cwd(), "deployments");
  try {
    const networks = readdirSync(base).filter((d: string) => statSync(resolve(base, d)).isDirectory());
    const entries: Array<{ path: string; network: string; mtimeMs: number }> = [];
    for (const n of networks) {
      const p = resolve(base, n, "SpeedChallenge.json");
      try {
        const st = statSync(p);
        entries.push({ path: p, network: n, mtimeMs: st.mtimeMs });
      } catch {}
    }
    return entries.sort((a, b) => b.mtimeMs - a.mtimeMs);
  } catch {
    return [];
  }
}

function getChainIdForNetworkFolder(network: string, baseDir: string, jsonChainId?: number): number | undefined {
  try {
    const chainIdTxt = readFileSync(resolve(baseDir, network, ".chainId"), "utf8").trim();
    const parsed = parseInt(chainIdTxt, 10);
    if (!Number.isNaN(parsed)) return parsed;
  } catch {}
  if (typeof jsonChainId === "number") return jsonChainId;
  // Fallback known mappings
  if (network === "sepolia") return 11155111;
  if (network === "localhost" || network === "hardhat" || network === "anvil") return 31337;
  return undefined;
}

function run() {
  const base = resolve(process.cwd(), "deployments");
  const entries = listDeploymentEntries();
  if (entries.length === 0) { throw new Error("No deployments found for SpeedChallenge"); }

  const outDir = resolve(process.cwd(), "..", "frontend", "src", "abi");
  mkdirSync(outDir, { recursive: true });

  // Prefer ABI from the most recent deployment
  const latest = entries[0];
  const latestJson: DeploymentFile = JSON.parse(readFileSync(latest.path, "utf8"));
  const abiTs = `export const SpeedChallengeABI = ${JSON.stringify({ abi: latestJson.abi }, null, 2)} as const;\n`;
  writeFileSync(resolve(outDir, "SpeedChallengeABI.ts"), abiTs);

  // Aggregate addresses for all networks where deployed
  const addressesMap: Record<string, { address: string; chainId?: number; chainName?: string }> = {};
  for (const e of entries) {
    const json: DeploymentFile = JSON.parse(readFileSync(e.path, "utf8"));
    const chainId = getChainIdForNetworkFolder(e.network, base, json.chainId);
    const key = chainId ? String(chainId) : e.network;
    addressesMap[key] = {
      address: json.address,
      chainId: chainId,
      chainName: json.chainName ?? e.network,
    };
  }
  const addrTs = `export const SpeedChallengeAddresses = ${JSON.stringify(addressesMap, null, 2)} as const;\n`;
  writeFileSync(resolve(outDir, "SpeedChallengeAddresses.ts"), addrTs);

  console.log("Exported ABI and addresses to frontend/src/abi");
}

run();

