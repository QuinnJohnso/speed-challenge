"use client";
import { ethers } from "ethers";
import { RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";
import { SpeedChallengeABI } from "@/abi/SpeedChallengeABI";
import { SpeedChallengeAddresses } from "@/abi/SpeedChallengeAddresses";

export type ClearValueType = { handle: string; clear: string | bigint | boolean };
type SpeedChallengeInfoType = { abi: typeof SpeedChallengeABI.abi; address?: `0x${string}`; chainId?: number; chainName?: string };

function getSpeedChallengeByChainId(chainId: number | undefined): SpeedChallengeInfoType {
  if (!chainId) return { abi: SpeedChallengeABI.abi } as SpeedChallengeInfoType;
  const entry = SpeedChallengeAddresses[chainId.toString() as keyof typeof SpeedChallengeAddresses] as any;
  if (!entry || !("address" in entry) || entry.address === ethers.ZeroAddress) return { abi: SpeedChallengeABI.abi, chainId };
  return { address: entry.address as `0x${string}`, chainId: entry?.chainId ?? chainId, chainName: entry?.chainName, abi: SpeedChallengeABI.abi };
}

export const useSpeedChallenge = (parameters: { instance: FhevmInstance | undefined; fhevmDecryptionSignatureStorage: GenericStringStorage; eip1193Provider: ethers.Eip1193Provider | undefined; chainId: number | undefined; ethersSigner: ethers.JsonRpcSigner | undefined; ethersReadonlyProvider: ethers.ContractRunner | undefined; sameChain: RefObject<(chainId: number | undefined) => boolean>; sameSigner: RefObject<(ethersSigner: ethers.JsonRpcSigner | undefined) => boolean>; }) => {
  const { instance, fhevmDecryptionSignatureStorage, chainId, ethersSigner, ethersReadonlyProvider, sameChain, sameSigner } = parameters;
  const [myRecordHandle, setMyRecordHandle] = useState<string | undefined>(undefined);
  const [worldRecordHandle, setWorldRecordHandle] = useState<string | undefined>(undefined);
  const [worldRecordHolderHandle, setWorldRecordHolderHandle] = useState<string | undefined>(undefined);
  const [clearMyRecord, setClearMyRecord] = useState<ClearValueType | undefined>(undefined);
  const [clearWorldRecord, setClearWorldRecord] = useState<ClearValueType | undefined>(undefined);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const speedChallengeRef = useRef<SpeedChallengeInfoType | undefined>(undefined);
  const isRefreshingRef = useRef(isRefreshing); const isDecryptingRef = useRef(isDecrypting); const isSubmittingRef = useRef(isSubmitting);

  const speedChallenge = useMemo(() => {
    const c = getSpeedChallengeByChainId(chainId); speedChallengeRef.current = c; return c;
  }, [chainId]);

  const isDeployed = useMemo(() => { if (!speedChallenge) return undefined; return Boolean(speedChallenge.address) && speedChallenge.address !== ethers.ZeroAddress; }, [speedChallenge]);
  const canRead = useMemo(() => speedChallenge.address && ethersReadonlyProvider && !isRefreshing, [speedChallenge.address, ethersReadonlyProvider, isRefreshing]);

  const refreshHandles = useCallback(() => {
    if (isRefreshingRef.current) return; if (!speedChallengeRef.current || !speedChallengeRef.current?.address || !ethersReadonlyProvider) return;
    isRefreshingRef.current = true; setIsRefreshing(true);
    const c = new ethers.Contract(speedChallengeRef.current.address!, speedChallengeRef.current.abi, ethersReadonlyProvider);
    const thisChainId = chainId; const thisAddr = speedChallengeRef.current.address;
    (async () => {
      try {
        let my: string | undefined = undefined;
        try {
          const accounts = await (ethersReadonlyProvider as any).listAccounts?.();
          const user = Array.isArray(accounts) && accounts.length > 0 ? accounts[0] : undefined;
          my = user ? await c.getRecordOf(user) : await c.getMyRecord();
        } catch { my = await c.getMyRecord(); }
        const [wr, holder] = await Promise.all([c.getWorldRecordTime(), c.getWorldRecordHolder()]);
        if (sameChain.current(thisChainId) && thisAddr === speedChallengeRef.current?.address) { setMyRecordHandle(my); setWorldRecordHandle(wr); setWorldRecordHolderHandle(holder); }
      } finally {
        isRefreshingRef.current = false; setIsRefreshing(false);
      }
    })();
  }, [ethersReadonlyProvider, chainId, sameChain]);
  useEffect(() => { refreshHandles(); }, [refreshHandles]);

  const canDecrypt = useMemo(() => speedChallenge.address && instance && ethersSigner && !isRefreshing && !isDecrypting && myRecordHandle && myRecordHandle !== ethers.ZeroHash && myRecordHandle !== clearMyRecord?.handle, [speedChallenge.address, instance, ethersSigner, isRefreshing, isDecrypting, myRecordHandle, clearMyRecord]);
  const canSubmit = useMemo(() => speedChallenge.address && instance && ethersSigner && !isRefreshing && !isSubmitting, [speedChallenge.address, instance, ethersSigner, isRefreshing, isSubmitting]);

  const decryptMyRecord = useCallback(() => {
    if (isRefreshingRef.current || isDecryptingRef.current) return; if (!speedChallenge.address || !instance || !ethersSigner || !myRecordHandle) return;
    const thisHandle = myRecordHandle; const thisAddr = speedChallenge.address; const thisSigner = ethersSigner; const thisChainId = chainId;
    isDecryptingRef.current = true; setIsDecrypting(true); setMessage("Decrypting your record...");
    (async () => {
      try {
        const sig = await FhevmDecryptionSignature.loadOrSign(instance, [thisAddr as `0x${string}`], thisSigner, fhevmDecryptionSignatureStorage);
        if (!sig) { setMessage("Unable to build decryption signature"); return; }
        const res = await instance.userDecrypt([{ handle: thisHandle, contractAddress: thisAddr }], sig.privateKey, sig.publicKey, sig.signature, sig.contractAddresses, sig.userAddress, sig.startTimestamp, sig.durationDays);
        setClearMyRecord({ handle: thisHandle, clear: res[thisHandle] }); setMessage("Record decrypted successfully");
      } finally { isDecryptingRef.current = false; setIsDecrypting(false); }
    })();
  }, [fhevmDecryptionSignatureStorage, ethersSigner, speedChallenge.address, instance, myRecordHandle, chainId]);

  const submitTime = useCallback((timeMs: number) => {
    if (isRefreshingRef.current || isSubmittingRef.current) return; if (!speedChallenge.address || !instance || !ethersSigner || timeMs <= 0) return;
    const thisChainId = chainId; const thisAddr = speedChallenge.address; const thisSigner = ethersSigner;
    isSubmittingRef.current = true; setIsSubmitting(true); setMessage("Preparing submission...");
    (async () => {
      try {
        await new Promise((r) => setTimeout(r, 50));
        const input = instance.createEncryptedInput(thisAddr, thisSigner.address);
        input.add32(timeMs);
        const enc = await input.encrypt();
        const contract = new ethers.Contract(thisAddr, speedChallenge.abi, thisSigner);
        setMessage("Submitting your time...");
        const tx = await contract.recordSpeedTime(enc.handles[0], enc.inputProof);
        setMessage(`Transaction submitted. Waiting for confirmation...`);
        await tx.wait();
        setMessage("Time recorded successfully");
        await new Promise((r) => setTimeout(r, 1200));
        refreshHandles();
      } catch (e) { setMessage("Submission failed. Please try again."); } finally { isSubmittingRef.current = false; setIsSubmitting(false); }
    })();
  }, [ethersSigner, speedChallenge.address, speedChallenge.abi, instance, chainId, refreshHandles]);

  return { contractAddress: speedChallenge.address, refreshHandles, decryptMyRecord, submitTime, canDecrypt, canSubmit, canRead, isRefreshing, isDecrypting, isSubmitting, myRecordHandle, worldRecordHandle, worldRecordHolderHandle, clearMyRecord, message, isDeployed } as const;
};

