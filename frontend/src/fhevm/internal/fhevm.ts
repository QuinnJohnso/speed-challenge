import { isAddress, Eip1193Provider, JsonRpcProvider } from "ethers";
import type { FhevmInstance } from "../fhevmTypes";
import { RelayerSDKLoader, isFhevmWindowType } from "./RelayerSDKLoader";
import { publicKeyStorageGet, publicKeyStorageSet } from "./PublicKeyStorage";

export class FhevmAbortError extends Error { constructor(message = "FHEVM operation was cancelled") { super(message); this.name = "FhevmAbortError"; } }

type FhevmRelayerStatusType = "sdk-loading" | "sdk-loaded" | "sdk-initializing" | "sdk-initialized" | "creating";

async function getChainId(providerOrUrl: Eip1193Provider | string): Promise<number> {
  if (typeof providerOrUrl === "string") { const provider = new JsonRpcProvider(providerOrUrl); return Number((await provider.getNetwork()).chainId); }
  const chainId = await providerOrUrl.request({ method: "eth_chainId" }); return Number.parseInt(chainId as string, 16);
}

async function getWeb3Client(rpcUrl: string) {
  const rpc = new JsonRpcProvider(rpcUrl);
  try { return await rpc.send("web3_clientVersion", []); } finally { rpc.destroy(); }
}

async function getFHEVMRelayerMetadata(rpcUrl: string) {
  const rpc = new JsonRpcProvider(rpcUrl);
  try { return await rpc.send("fhevm_relayer_metadata", []); } finally { rpc.destroy(); }
}

type MockResolveResult = { isMock: true; chainId: number; rpcUrl: string };
type GenericResolveResult = { isMock: false; chainId: number; rpcUrl?: string };
type ResolveResult = MockResolveResult | GenericResolveResult;

async function resolve(providerOrUrl: Eip1193Provider | string, mockChains?: Record<number, string>): Promise<ResolveResult> {
  const chainId = await getChainId(providerOrUrl);
  let rpcUrl = typeof providerOrUrl === "string" ? providerOrUrl : undefined;
  const _mockChains: Record<number, string> = { 31337: "http://localhost:8545", ...(mockChains ?? {}) };
  if (Object.prototype.hasOwnProperty.call(_mockChains, chainId)) { if (!rpcUrl) rpcUrl = _mockChains[chainId]; return { isMock: true, chainId, rpcUrl }; }
  return { isMock: false, chainId, rpcUrl };
}

export const createFhevmInstance = async (parameters: { provider: Eip1193Provider | string; mockChains?: Record<number, string>; signal: AbortSignal; onStatusChange?: (status: FhevmRelayerStatusType) => void; }): Promise<FhevmInstance> => {
  const { signal, onStatusChange, provider: providerOrUrl, mockChains } = parameters;
  const throwIfAborted = () => { if (signal.aborted) throw new FhevmAbortError(); };
  const notify = (s: FhevmRelayerStatusType) => { if (onStatusChange) onStatusChange(s); };

  const { isMock, rpcUrl, chainId } = await resolve(providerOrUrl, mockChains);
  if (isMock) {
    const version = await getWeb3Client(rpcUrl);
    if (typeof version === "string" && version.toLowerCase().includes("hardhat")) {
      try {
        const metadata = await getFHEVMRelayerMetadata(rpcUrl);
        if (metadata && typeof metadata === "object" && "ACLAddress" in metadata) {
          notify("creating");
          const fhevmMock = await import("./mock/fhevmMock");
          const instance = await fhevmMock.fhevmMockCreateInstance({ rpcUrl, chainId, metadata });
          throwIfAborted();
          return instance;
        }
      } catch {}
    }
  }

  throwIfAborted();
  if (!isFhevmWindowType(window, console.log)) { notify("sdk-loading"); const loader = new RelayerSDKLoader({ trace: console.log }); await loader.load(); throwIfAborted(); notify("sdk-loaded"); }

  if (!(window as any).relayerSDK.__initialized__) { notify("sdk-initializing"); const ok = await (window as any).relayerSDK.initSDK(); if (!ok) throw new Error("relayerSDK.initSDK failed"); throwIfAborted(); notify("sdk-initialized"); }

  const relayerSDK = (window as any).relayerSDK;
  const sdkConfig = relayerSDK.ZamaEthereumConfig || relayerSDK.SepoliaConfig;
  if (!sdkConfig) throw new Error("RelayerSDK: Neither ZamaEthereumConfig nor SepoliaConfig is available");
  const aclAddress: `0x${string}` = sdkConfig.aclContractAddress as `0x${string}`;
  if (!isAddress(aclAddress)) throw new Error(`Invalid address: ${aclAddress}`);
  const pub = await publicKeyStorageGet(aclAddress);
  throwIfAborted();
  const hasValidPublicKey = pub.publicKey && pub.publicKey.id !== null && pub.publicKey.data !== null;
  if (hasValidPublicKey) {
    const config = { ...sdkConfig, network: providerOrUrl, publicKey: { id: pub.publicKey!.id, data: pub.publicKey!.data }, publicParams: pub.publicParams };
    notify("creating");
    const instance = await relayerSDK.createInstance(config);
    const pk = instance.getPublicKey();
    const storedPk = pk ? { publicKeyId: pk.id, publicKey: pk.publicKey } : null;
    const params = instance.getPublicParams(2048);
    const storedParams = params ? { publicParamsId: params.publicParamsId, publicParams: params.publicParams } : null;
    await publicKeyStorageSet(aclAddress, storedPk, storedParams);
    throwIfAborted();
    return instance;
  }
  if (pub.publicParams) {
    const tempConfig = { ...sdkConfig, network: providerOrUrl };
    notify("creating");
    const tempInstance = await relayerSDK.createInstance(tempConfig);
    const tempPk = tempInstance.getPublicKey();
    if (!tempPk) throw new Error("Failed to generate public key");
    const config = { ...sdkConfig, network: providerOrUrl, publicKey: { id: tempPk.id, data: tempPk.publicKey }, publicParams: pub.publicParams };
    const instance = await relayerSDK.createInstance(config);
    const pk = instance.getPublicKey();
    const storedPk = pk ? { publicKeyId: pk.id, publicKey: pk.publicKey } : null;
    const params = instance.getPublicParams(2048);
    const storedParams = params ? { publicParamsId: params.publicParamsId, publicParams: params.publicParams } : null;
    await publicKeyStorageSet(aclAddress, storedPk, storedParams);
    throwIfAborted();
    return instance;
  }
  const config = { ...sdkConfig, network: providerOrUrl };
  notify("creating");
  const instance = await relayerSDK.createInstance(config);
  const pk = instance.getPublicKey();
  const storedPk = pk ? { publicKeyId: pk.id, publicKey: pk.publicKey } : null;
  const params = instance.getPublicParams(2048);
  const storedParams = params ? { publicParamsId: params.publicParamsId, publicParams: params.publicParams } : null;
  await publicKeyStorageSet(aclAddress, storedPk, storedParams);
  throwIfAborted();
  return instance;
};

