import { useInMemoryStorage } from "./hooks/useInMemoryStorage";
import { useWallet } from "./hooks/useWallet";
import { useFhevm } from "./fhevm/useFhevm";
import { useSpeedChallenge } from "./hooks/useSpeedChallenge";
import React, { useEffect, useRef, useState } from "react";

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    backgroundColor: "#1a1a2e",
  },
  mainCard: {
    maxWidth: "1200px",
    width: "100%",
    backgroundColor: "#16213e",
    borderRadius: "16px",
    border: "2px solid #0f3460",
    padding: "40px",
    boxShadow: "0 4px 20px rgba(0, 0, 0, 0.5)",
  },
  header: {
    textAlign: "center" as const,
    marginBottom: "40px",
  },
  title: {
    fontSize: "42px",
    fontWeight: "700",
    color: "#e94560",
    marginBottom: "10px",
    letterSpacing: "1px",
  },
  subtitle: {
    fontSize: "16px",
    color: "#a8a8a8",
    marginTop: "10px",
  },
  statusBar: {
    backgroundColor: "#0f3460",
    borderRadius: "12px",
    padding: "20px",
    marginBottom: "30px",
    border: "1px solid #16213e",
  },
  statusRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
    fontSize: "14px",
  },
  statusLabel: {
    color: "#a8a8a8",
    fontWeight: "500",
  },
  statusValue: {
    color: "#ffffff",
    fontWeight: "600",
    wordBreak: "break-all" as const,
  },
  statusValueSuccess: {
    color: "#4ade80",
    fontWeight: "600",
  },
  statusValueWarning: {
    color: "#fbbf24",
    fontWeight: "600",
  },
  statusValueError: {
    color: "#f87171",
    fontWeight: "600",
  },
  gameCard: {
    backgroundColor: "#0f3460",
    borderRadius: "12px",
    padding: "30px",
    marginBottom: "25px",
    border: "1px solid #16213e",
  },
  gameTitle: {
    fontSize: "24px",
    fontWeight: "600",
    color: "#e94560",
    marginBottom: "20px",
    textAlign: "center" as const,
  },
  phaseIndicator: {
    textAlign: "center" as const,
    fontSize: "36px",
    fontWeight: "700",
    padding: "50px",
    borderRadius: "12px",
    marginBottom: "25px",
    transition: "all 0.3s ease",
    border: "3px solid",
  },
  buttonGroup: {
    display: "flex",
    gap: "15px",
    flexWrap: "wrap" as const,
    justifyContent: "center",
    marginTop: "20px",
  },
  button: {
    padding: "14px 32px",
    fontSize: "16px",
    fontWeight: "600",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    transition: "all 0.2s ease",
    backgroundColor: "#e94560",
    color: "#ffffff",
    boxShadow: "0 2px 8px rgba(233, 69, 96, 0.3)",
  },
  buttonHover: {
    backgroundColor: "#d63651",
    boxShadow: "0 4px 12px rgba(233, 69, 96, 0.5)",
  },
  buttonDisabled: {
    opacity: 0.5,
    cursor: "not-allowed",
    backgroundColor: "#4a5568",
    boxShadow: "none",
  },
  buttonSecondary: {
    backgroundColor: "#0ea5e9",
    boxShadow: "0 2px 8px rgba(14, 165, 233, 0.3)",
  },
  buttonSecondaryHover: {
    backgroundColor: "#0284c7",
    boxShadow: "0 4px 12px rgba(14, 165, 233, 0.5)",
  },
  buttonSuccess: {
    backgroundColor: "#10b981",
    boxShadow: "0 2px 8px rgba(16, 185, 129, 0.3)",
  },
  buttonSuccessHover: {
    backgroundColor: "#059669",
    boxShadow: "0 4px 12px rgba(16, 185, 129, 0.5)",
  },
  resultText: {
    textAlign: "center" as const,
    fontSize: "28px",
    fontWeight: "700",
    color: "#4ade80",
    marginTop: "20px",
  },
  infoCard: {
    backgroundColor: "#0f3460",
    borderRadius: "12px",
    padding: "25px",
    marginBottom: "25px",
    border: "1px solid #16213e",
  },
  infoTitle: {
    fontSize: "20px",
    fontWeight: "600",
    color: "#e94560",
    marginBottom: "15px",
  },
  infoText: {
    fontSize: "15px",
    color: "#ffffff",
    marginBottom: "10px",
    wordBreak: "break-all" as const,
  },
  infoLabel: {
    color: "#a8a8a8",
    fontWeight: "500",
    marginRight: "8px",
  },
  messageBox: {
    backgroundColor: "#0f3460",
    borderRadius: "12px",
    padding: "20px",
    border: "1px solid #16213e",
    textAlign: "center" as const,
    marginTop: "20px",
  },
  messageText: {
    fontSize: "16px",
    color: "#ffffff",
    fontWeight: "500",
  },
  connectButton: {
    padding: "20px 50px",
    fontSize: "20px",
    fontWeight: "700",
    borderRadius: "12px",
    border: "none",
    cursor: "pointer",
    backgroundColor: "#e94560",
    color: "#ffffff",
    boxShadow: "0 4px 15px rgba(233, 69, 96, 0.4)",
    transition: "all 0.2s ease",
  },
};

export function App() {
  const { storage } = useInMemoryStorage();
  const { provider, chainId, accounts, isConnected, connect, ethersSigner, ethersReadonlyProvider, sameChain, sameSigner } = useWallet();

  const { instance, status, error } = useFhevm({ provider, chainId, initialMockChains: { 31337: "http://localhost:8545" }, enabled: true });

  const speedChallenge = useSpeedChallenge({ instance, fhevmDecryptionSignatureStorage: storage, eip1193Provider: provider, chainId, ethersSigner, ethersReadonlyProvider, sameChain, sameSigner });

  const [phase, setPhase] = useState<"idle" | "waiting" | "go" | "done">("idle");
  const [startAt, setStartAt] = useState<number | null>(null);
  const [resultMs, setResultMs] = useState<number | null>(null);
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => () => { if (timeoutRef.current) window.clearTimeout(timeoutRef.current); }, []);

  const startGame = () => {
    if (!isConnected) return;
    setPhase("waiting"); setResultMs(null);
    const delay = 1000 + Math.floor(Math.random() * 4000);
    timeoutRef.current = window.setTimeout(() => { setPhase("go"); setStartAt(performance.now()); }, delay);
  };

  const handleClick = () => {
    if (phase === "waiting") {
      setPhase("idle"); setResultMs(null);
      return;
    }
    if (phase === "go" && startAt !== null) {
      const end = performance.now();
      const ms = Math.max(1, Math.round(end - startAt));
      setPhase("done"); setResultMs(ms);
    }
  };

  const submit = async () => {
    if (resultMs && speedChallenge.canSubmit) {
      speedChallenge.submitTime(resultMs);
    }
  };

  const getPhaseStyle = () => {
    const baseStyle = { ...styles.phaseIndicator };
    switch (phase) {
      case "idle":
        return { ...baseStyle, backgroundColor: "#16213e", color: "#a8a8a8", borderColor: "#0f3460" };
      case "waiting":
        return { ...baseStyle, backgroundColor: "#1e3a5f", color: "#fbbf24", borderColor: "#fbbf24" };
      case "go":
        return { ...baseStyle, backgroundColor: "#1e3a5f", color: "#4ade80", borderColor: "#4ade80" };
      case "done":
        return { ...baseStyle, backgroundColor: "#1e3a5f", color: "#0ea5e9", borderColor: "#0ea5e9" };
      default:
        return baseStyle;
    }
  };

  const getPhaseText = () => {
    switch (phase) {
      case "idle":
        return "READY";
      case "waiting":
        return "WAIT...";
      case "go":
        return "CLICK NOW!";
      case "done":
        return "COMPLETED";
      default:
        return "";
    }
  };

  const getStatusText = () => {
    if (status === "ready") return "Ready";
    if (status === "loading") return "Loading";
    if (status === "error") return "Error";
    return "Initializing";
  };

  const getStatusColor = () => {
    if (status === "ready") return styles.statusValueSuccess;
    if (status === "error") return styles.statusValueError;
    return styles.statusValueWarning;
  };

  if (!isConnected) {
    return (
      <div style={styles.container}>
        <div style={{ textAlign: "center" }}>
          <h1 style={styles.title}>Speed Challenge</h1>
          <p style={{ color: "#a8a8a8", fontSize: "18px", marginBottom: "30px", marginTop: "10px" }}>
            Test your reaction speed with fully homomorphic encryption
          </p>
          <button 
            style={styles.connectButton}
            onClick={connect}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#d63651";
              e.currentTarget.style.boxShadow = "0 6px 20px rgba(233, 69, 96, 0.6)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "#e94560";
              e.currentTarget.style.boxShadow = "0 4px 15px rgba(233, 69, 96, 0.4)";
            }}
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.mainCard}>
        <div style={styles.header}>
          <h1 style={styles.title}>Speed Challenge</h1>
          <p style={styles.subtitle}>Powered by FHEVM - Fully Homomorphic Encryption</p>
        </div>

        <div style={styles.statusBar}>
          <div style={styles.statusRow}>
            <span style={styles.statusLabel}>FHEVM Status:</span>
            <span style={getStatusColor()}>{getStatusText()}</span>
            {error && <span style={styles.statusValueError}> - {error.message}</span>}
          </div>
          <div style={styles.statusRow}>
            <span style={styles.statusLabel}>Account:</span>
            <span style={styles.statusValue}>{accounts?.[0] || "Not connected"}</span>
          </div>
          <div style={styles.statusRow}>
            <span style={styles.statusLabel}>Chain ID:</span>
            <span style={styles.statusValue}>{chainId || "Unknown"}</span>
          </div>
          <div style={styles.statusRow}>
            <span style={styles.statusLabel}>Contract:</span>
            <span style={styles.statusValue}>{speedChallenge.contractAddress || "Not deployed"}</span>
          </div>
        </div>

        <div style={{ textAlign: "center", marginBottom: "25px" }}>
          <button 
            style={{
              ...styles.button,
              ...styles.buttonSecondary,
              ...(speedChallenge.canRead ? {} : styles.buttonDisabled),
            }}
            onClick={speedChallenge.refreshHandles}
            disabled={!speedChallenge.canRead}
            onMouseEnter={(e) => {
              if (speedChallenge.canRead) {
                e.currentTarget.style.backgroundColor = "#0284c7";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(14, 165, 233, 0.5)";
              }
            }}
            onMouseLeave={(e) => {
              if (speedChallenge.canRead) {
                e.currentTarget.style.backgroundColor = "#0ea5e9";
                e.currentTarget.style.boxShadow = "0 2px 8px rgba(14, 165, 233, 0.3)";
              }
            }}
          >
            Refresh Scores
          </button>
        </div>

        <div style={styles.gameCard}>
          <h2 style={styles.gameTitle}>Reaction Speed Test</h2>
          <div style={getPhaseStyle()}>
            {getPhaseText()}
          </div>
          <div style={styles.buttonGroup}>
            <button 
              style={{
                ...styles.button,
                ...(!isConnected || speedChallenge.isRefreshing ? styles.buttonDisabled : {}),
              }}
              onClick={startGame}
              disabled={!isConnected || speedChallenge.isRefreshing}
              onMouseEnter={(e) => {
                if (isConnected && !speedChallenge.isRefreshing) {
                  e.currentTarget.style.backgroundColor = "#d63651";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(233, 69, 96, 0.5)";
                }
              }}
              onMouseLeave={(e) => {
                if (isConnected && !speedChallenge.isRefreshing) {
                  e.currentTarget.style.backgroundColor = "#e94560";
                  e.currentTarget.style.boxShadow = "0 2px 8px rgba(233, 69, 96, 0.3)";
                }
              }}
            >
              Start Game
            </button>
            <button 
              style={{
                ...styles.button,
                ...styles.buttonSuccess,
                ...(phase === "idle" ? styles.buttonDisabled : {}),
              }}
              onClick={handleClick}
              disabled={phase === "idle"}
              onMouseEnter={(e) => {
                if (phase !== "idle") {
                  e.currentTarget.style.backgroundColor = "#059669";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(16, 185, 129, 0.5)";
                }
              }}
              onMouseLeave={(e) => {
                if (phase !== "idle") {
                  e.currentTarget.style.backgroundColor = "#10b981";
                  e.currentTarget.style.boxShadow = "0 2px 8px rgba(16, 185, 129, 0.3)";
                }
              }}
            >
              Click!
            </button>
            <button 
              style={{
                ...styles.button,
                ...styles.buttonSecondary,
                ...(!resultMs || !speedChallenge.canSubmit ? styles.buttonDisabled : {}),
              }}
              onClick={submit}
              disabled={!resultMs || !speedChallenge.canSubmit}
              onMouseEnter={(e) => {
                if (resultMs && speedChallenge.canSubmit) {
                  e.currentTarget.style.backgroundColor = "#0284c7";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(14, 165, 233, 0.5)";
                }
              }}
              onMouseLeave={(e) => {
                if (resultMs && speedChallenge.canSubmit) {
                  e.currentTarget.style.backgroundColor = "#0ea5e9";
                  e.currentTarget.style.boxShadow = "0 2px 8px rgba(14, 165, 233, 0.3)";
                }
              }}
            >
              Submit Result
            </button>
          </div>
          {resultMs !== null && (
            <div style={styles.resultText}>
              Your Time: {resultMs} ms
            </div>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "25px" }}>
          <div style={styles.infoCard}>
            <h3 style={styles.infoTitle}>My Best Score</h3>
            <p style={styles.infoText}>
              <span style={styles.infoLabel}>Handle:</span> {String(speedChallenge.myRecordHandle || "No record yet")}
            </p>
            <button 
              style={{
                ...styles.button,
                ...styles.buttonSecondary,
                width: "100%",
                marginTop: "15px",
                ...(speedChallenge.canDecrypt ? {} : styles.buttonDisabled),
              }}
              onClick={speedChallenge.decryptMyRecord}
              disabled={!speedChallenge.canDecrypt}
              onMouseEnter={(e) => {
                if (speedChallenge.canDecrypt) {
                  e.currentTarget.style.backgroundColor = "#0284c7";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(14, 165, 233, 0.5)";
                }
              }}
              onMouseLeave={(e) => {
                if (speedChallenge.canDecrypt) {
                  e.currentTarget.style.backgroundColor = "#0ea5e9";
                  e.currentTarget.style.boxShadow = "0 2px 8px rgba(14, 165, 233, 0.3)";
                }
              }}
            >
              Decrypt My Record
            </button>
            <p style={{ ...styles.infoText, marginTop: "15px" }}>
              <span style={styles.infoLabel}>Decrypted:</span>{" "}
              <span style={{ color: "#4ade80", fontWeight: "700" }}>
                {speedChallenge.clearMyRecord ? `${String(speedChallenge.clearMyRecord.clear)} ms` : "Not decrypted"}
              </span>
            </p>
          </div>

          <div style={styles.infoCard}>
            <h3 style={styles.infoTitle}>World Record</h3>
            <p style={styles.infoText}>
              <span style={styles.infoLabel}>Time Handle:</span> {String(speedChallenge.worldRecordHandle || "No record yet")}
            </p>
            <p style={styles.infoText}>
              <span style={styles.infoLabel}>Holder Handle:</span> {String(speedChallenge.worldRecordHolderHandle || "No record yet")}
            </p>
          </div>
        </div>

        {speedChallenge.message && (
          <div style={styles.messageBox}>
            <p style={styles.messageText}>{speedChallenge.message}</p>
          </div>
        )}
      </div>
    </div>
  );
}

