import { JsonRpcProvider, hexlify, Contract } from "ethers";
import { MockFhevmInstance } from "@fhevm/mock-utils";
import { FhevmInstance } from "../../fhevmTypes";

export const fhevmMockCreateInstance = async (parameters: {
  rpcUrl: string;
  chainId: number;
  metadata: {
    ACLAddress: `0x${string}`;
    InputVerifierAddress: `0x${string}`;
    KMSVerifierAddress: `0x${string}`;
  };
}): Promise<FhevmInstance> => {
  const provider = new JsonRpcProvider(parameters.rpcUrl);
  
  const inputVerifierContract = new Contract(
    parameters.metadata.InputVerifierAddress,
    ["function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])"],
    provider
  );
  const domain = await inputVerifierContract.eip712Domain();
  const verifyingContractAddressInputVerification = domain[4];
  const gatewayChainId = Number(domain[3]);
  
  const raw = await MockFhevmInstance.create(
    provider,
    provider,
    {
      aclContractAddress: parameters.metadata.ACLAddress,
      chainId: parameters.chainId,
      gatewayChainId: gatewayChainId,
      inputVerifierContractAddress: parameters.metadata.InputVerifierAddress,
      kmsContractAddress: parameters.metadata.KMSVerifierAddress,
      verifyingContractAddressDecryption: "0x5ffdaAB0373E62E2ea2944776209aEf29E631A64",
      verifyingContractAddressInputVerification: verifyingContractAddressInputVerification,
    },
    {
      inputVerifierProperties: {},
      kmsVerifierProperties: {},
    }
  );
  const adapted: FhevmInstance = {
    generateKeypair: () => raw.generateKeypair(),
    createEIP712: (publicKey, contractAddresses, startTimestamp, durationDays) => raw.createEIP712(publicKey, contractAddresses, startTimestamp, durationDays),
    getPublicKey: () => {
      const pk = raw.getPublicKey();
      if (!pk) return null;
      return { id: pk.publicKeyId, publicKey: pk.publicKey };
    },
    getPublicParams: (bitLen: 2048) => {
      const pp = raw.getPublicParams(bitLen);
      if (!pp) return null;
      return { publicParamsId: pp.publicParamsId, publicParams: pp.publicParams };
    },
    createEncryptedInput: (contractAddress: string, userAddress: string) => {
      const inner = raw.createEncryptedInput(contractAddress as `0x${string}`, userAddress as `0x${string}`);
      return {
        add32: (v: number) => inner.add32(v),
        encrypt: async () => {
          const enc = await inner.encrypt();
          return {
            handles: enc.handles.map((h) => hexlify(h)),
            inputProof: hexlify(enc.inputProof),
          };
        },
      };
    },
    userDecrypt: (handles, privateKey, publicKey, signature, contractAddresses, userAddress, startTimestamp, durationDays) =>
      raw.userDecrypt(handles, privateKey, publicKey, signature, contractAddresses as `0x${string}`[], userAddress as `0x${string}`, startTimestamp, durationDays),
  };
  return adapted;
};

