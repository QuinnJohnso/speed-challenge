import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, "");
  let basePath = env.VITE_BASE_PATH;
  
  // If VITE_BASE_PATH is not set, default to "/"
  if (basePath === undefined || basePath === null) {
    basePath = "/";
  }
  
  // Normalize basePath: ensure it starts with "/" and ends with "/" (unless it's empty or root)
  if (basePath && basePath !== "/" && basePath !== "") {
    if (!basePath.startsWith("/")) basePath = "/" + basePath;
    if (!basePath.endsWith("/")) basePath = basePath + "/";
  } else if (basePath === "/") {
    // Keep root as "/" (no trailing slash for root)
    basePath = "/";
  }
  // If basePath is empty string, keep it as "" (for user/organization pages)

  return {
    base: basePath,
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
  };
});

