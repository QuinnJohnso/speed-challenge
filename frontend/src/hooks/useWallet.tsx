import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ethers } from "ethers";

export function useWallet() {
  const [provider, setProvider] = useState<ethers.Eip1193Provider | undefined>(undefined);
  const [ethersSigner, setEthersSigner] = useState<ethers.JsonRpcSigner | undefined>(undefined);
  const [ethersReadonlyProvider, setReadonly] = useState<ethers.ContractRunner | undefined>(undefined);
  const [accounts, setAccounts] = useState<string[] | undefined>(undefined);
  const [chainId, setChainId] = useState<number | undefined>(undefined);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const sameChain = useRef<(id: number | undefined) => boolean>(() => false);
  const sameSigner = useRef<(s: ethers.JsonRpcSigner | undefined) => boolean>(() => false);

  const connect = useCallback(async () => {
    const anyWin = window as any;
    const eth = anyWin.ethereum as ethers.Eip1193Provider | undefined;
    if (!eth) { alert("No injected provider"); return; }
    setProvider(eth);
    const a = (await eth.request({ method: "eth_requestAccounts" })) as string[];
    setAccounts(a);
    const chainHex = (await eth.request({ method: "eth_chainId" })) as string;
    setChainId(parseInt(chainHex, 16));
    const web = new ethers.BrowserProvider(eth);
    setReadonly(web);
    const signer = await web.getSigner();
    setEthersSigner(signer);
    setIsConnected(true);
  }, []);

  useEffect(() => {
    const anyWin = window as any;
    const eth = anyWin.ethereum as ethers.Eip1193Provider | undefined;
    if (!eth) return;
    setProvider(eth);
    (async () => {
      try {
        const a = (await eth.request({ method: "eth_accounts" })) as string[];
        if (a && a.length > 0) {
          setAccounts(a);
          const chainHex = (await eth.request({ method: "eth_chainId" })) as string;
          setChainId(parseInt(chainHex, 16));
          const web = new ethers.BrowserProvider(eth);
          setReadonly(web);
          const signer = await web.getSigner();
          setEthersSigner(signer);
          setIsConnected(true);
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    sameChain.current = (id: number | undefined) => chainId !== undefined && id === chainId;
  }, [chainId]);

  useEffect(() => {
    sameSigner.current = (s: ethers.JsonRpcSigner | undefined) => ethersSigner?.address === s?.address;
  }, [ethersSigner]);

  return { provider, accounts, chainId, isConnected, connect, ethersSigner, ethersReadonlyProvider, sameChain, sameSigner } as const;
}

