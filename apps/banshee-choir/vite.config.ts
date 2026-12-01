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

// The Choir lives under /choir/ on the same origin as the Lab (dev: the Lab server proxies
// /choir/ here; production: `pnpm build:site` puts this build in site/choir/).
// `pnpm dev:choir` serves HTTP on localhost (zero browser warnings); `vite --mode phone`
// serves HTTPS (using `.certs/` if present, else a self-signed cert) for LAN phones.
export default defineConfig(({ command, mode }) => {
  const trustedCert = command === "serve" ? loadTrustedCert() : undefined;
  const useHttps = command === "serve" && (mode === "phone" || Boolean(trustedCert));
  return {
    base: "/choir/",
    plugins: useHttps && !trustedCert ? [react(), basicSsl({ domains: getLanDomains() })] : [react()],
    server: {
      host: true,
      port: 5174,
      ...(trustedCert ? { https: trustedCert } : {}),
      proxy: {
        "/relay": { target: RELAY_TARGET, ws: true, rewrite: (p: string) => p.replace(/^\/relay/, "") },
      },
    },
    build: {
      outDir: "dist",
      rollupOptions: {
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
