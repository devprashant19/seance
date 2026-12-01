import { existsSync, readFileSync } from "fs";
import { networkInterfaces } from "os";
import { resolve } from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

/** Local relay the dev server proxies `/relay` to (same-origin wss:// avoids mixed-content blocking). */
const RELAY_TARGET = process.env["SEANCE_RELAY_TARGET"] ?? "ws://127.0.0.1:4000";

function getLanDomains(): string[] {
  const domains = ["localhost", "127.0.0.1"];
  for (const addrs of Object.values(networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === "IPv4" && !addr.internal) {
        domains.push(addr.address);
      }
    }
  }
  return domains;
}

function loadTrustedCert(): { cert: Buffer; key: Buffer } | undefined {
  const certPath = resolve(__dirname, "../../.certs/dev-cert.pem");
  const keyPath = resolve(__dirname, "../../.certs/dev-key.pem");
  if (existsSync(certPath) && existsSync(keyPath)) {
    return { cert: readFileSync(certPath), key: readFileSync(keyPath) };
  }
  return undefined;
}

// `pnpm dev:lab` serves HTTP on localhost (secure context, zero browser warnings).
// `vite --mode phone` serves HTTPS (using `.certs/` if present, else a self-signed cert)
// so phones on the LAN grant motion/orientation access.
export default defineConfig(({ command, mode }) => {
  const trustedCert = command === "serve" ? loadTrustedCert() : undefined;
  const useHttps = command === "serve" && (mode === "phone" || Boolean(trustedCert));
  return {
    plugins: useHttps && !trustedCert ? [react(), basicSsl({ domains: getLanDomains() })] : [react()],
    server: {
      port: 5173,
      host: true,
      ...(trustedCert ? { https: trustedCert } : {}),
      proxy: {
        "/relay": { target: RELAY_TARGET, ws: true, rewrite: (p: string) => p.replace(/^\/relay/, "") },
        // Banshee Choir dev server (base /choir/), so both apps share one origin like production.
        "/choir": {
          target: `${useHttps ? "https" : "http"}://127.0.0.1:5174`,
          ws: true,
          secure: false, // the Choir's dev certificate may be self-signed
          changeOrigin: true,
        },
      },
    },
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        join: resolve(__dirname, "join.html"),
      },
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three")) return "three";
          if (
            id.includes("node_modules/react-router") ||
            id.includes("node_modules/@remix-run")
          ) {
            return "router";
          }
          if (
            id.includes("node_modules/react") ||
            id.includes("node_modules/react-dom")
          ) {
            return "react";
          }
        },
      },
    },
  },
  };
});
