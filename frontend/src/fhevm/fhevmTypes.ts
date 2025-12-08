import type { Eip1193Provider } from "ethers";

export type EIP712Type = {
  types: Record<string, Array<{ name: string; type: string }>>;
  primaryType: string;
  domain: Record<string, string | number>;
  message: Record<string, unknown>;
};

export type FhevmInstanceConfig = {
  network: string | Eip1193Provider;
  protocolId: number;
  aclContractAddress: `0x${string}`;
  kmsContractAddress: `0x${string}`;
  inputVerifierContractAddress: `0x${string}`;
  gatewayChainId: number;
  publicKey?: {
    id: string | null;
    data: Uint8Array | null;
  };
  publicParams: {
    2048: { publicParamsId: string; publicParams: Uint8Array };
  } | null;
};

export type FhevmInstance = {
  generateKeypair: () => { publicKey: string; privateKey: string };
  createEIP712: (
    publicKey: string,
    contractAddresses: string[],
    startTimestamp: number,
    durationDays: number
  ) => EIP712Type;
  getPublicKey: () => { id: string; publicKey: Uint8Array } | null;
  getPublicParams: (bitLen: 2048) => { publicParamsId: string; publicParams: Uint8Array } | null;
  createEncryptedInput: (contractAddress: string, userAddress: string) => {
    add32: (v: number) => void;
    encrypt: () => Promise<{ handles: string[]; inputProof: string }>;
  };
  userDecrypt: (
    handles: { handle: string; contractAddress: string }[],
    privateKey: string,
    publicKey: string,
    signature: string,
    contractAddresses: string[],
    userAddress: string,
    startTimestamp: number,
    durationDays: number
  ) => Promise<Record<string, string | bigint | boolean>>;
};

export type UserDecryptResults = Record<string, string | bigint | boolean>;
export type DecryptedResults = UserDecryptResults;

