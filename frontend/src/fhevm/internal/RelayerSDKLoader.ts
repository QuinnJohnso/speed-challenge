import { SDK_CDN_URL } from "./constants";

type TraceType = (message?: unknown, ...optionalParams: unknown[]) => void;

export class RelayerSDKLoader {
  private _trace?: TraceType;
  constructor(options: { trace?: TraceType }) { this._trace = options.trace; }
  public isLoaded() {
    if (typeof window === "undefined") throw new Error("RelayerSDKLoader: can only be used in the browser.");
    return this.isRelayerSDKValid(window);
  }
  public load(): Promise<void> {
    if (typeof window === "undefined") return Promise.reject(new Error("RelayerSDKLoader: can only be used in the browser."));
    if ("relayerSDK" in window) {
      if (!this.isRelayerSDKValid(window)) throw new Error("RelayerSDKLoader: Unable to load FHEVM Relayer SDK");
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${SDK_CDN_URL}"]`);
      if (existing) {
        if (!this.isRelayerSDKValid(window)) reject(new Error("RelayerSDKLoader: invalid relayerSDK"));
        resolve();
        return;
      }
      const script = document.createElement("script");
      script.src = SDK_CDN_URL;
      script.type = "text/javascript";
      script.async = true;
      script.onload = () => {
        if (!this.isRelayerSDKValid(window)) {
          reject(new Error("RelayerSDKLoader: relayerSDK invalid after load"));
          return;
        }
        resolve();
      };
      script.onerror = () => reject(new Error(`RelayerSDKLoader: Failed to load Relayer SDK from ${SDK_CDN_URL}`));
      document.head.appendChild(script);
    });
  }
  private isRelayerSDKValid(win: any): boolean {
    if (typeof win !== "object" || win === null) {
      this._trace?.("RelayerSDKLoader: window invalid");
      return false;
    }
    if (!("relayerSDK" in win)) {
      this._trace?.("RelayerSDKLoader: window without relayerSDK");
      return false;
    }
    const sdk = win.relayerSDK;
    if (!sdk || typeof sdk !== "object") {
      this._trace?.("RelayerSDKLoader: relayerSDK invalid");
      return false;
    }
    if (typeof sdk.initSDK !== "function") {
      this._trace?.("RelayerSDKLoader: relayerSDK.initSDK is not a function");
      return false;
    }
    if (typeof sdk.createInstance !== "function") {
      this._trace?.("RelayerSDKLoader: relayerSDK.createInstance is not a function");
      return false;
    }
    return true;
  }
}

export function isFhevmWindowType(win: unknown, trace?: TraceType): boolean {
  if (typeof win !== "object" || win === null) {
    trace?.("RelayerSDKLoader: window invalid");
    return false;
  }
  if (!("relayerSDK" in win)) {
    trace?.("RelayerSDKLoader: window without relayerSDK");
    return false;
  }
  const sdk = (win as any).relayerSDK;
  if (!sdk || typeof sdk !== "object") {
    trace?.("RelayerSDKLoader: relayerSDK invalid");
    return false;
  }
  if (typeof sdk.initSDK !== "function" || typeof sdk.createInstance !== "function") {
    trace?.("RelayerSDKLoader: relayerSDK missing required methods");
    return false;
  }
  return true;
}

