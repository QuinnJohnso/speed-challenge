import { useMemo } from "react";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

export function useInMemoryStorage() {
  const storage = useMemo(() => new GenericStringStorage(), []);
  return { storage } as const;
}

