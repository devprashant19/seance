# Security Policy

## Supported Versions

| Version | Supported |
|---|---|
| `main` (latest) | :white_check_mark: |

## Security Architecture

- **Zero Client Secrets**: Static scans across `apps/` and `packages/` confirm no hardcoded API keys, tokens, or unsafe `eval()` / `dangerouslySetInnerHTML` usage.
- **Ephemeral WebSocket Relay**: `seance-relay` enforces per-room rate limits, origin checks, and payload validation without persisting sensor telemetry to disk.
- **Transport Security**: DeviceMotion and DeviceOrientation APIs require HTTPS (`window.isSecureContext`) in production; non-secure origins are caught and handled gracefully via `<SpiritTrouble />`.

## Reporting a Vulnerability

If you discover a security vulnerability in Séance, please **do not** open a public issue.

Instead, please report it privately via GitHub's **Security Advisories** ("Report a vulnerability" under the **Security** tab) or contact the maintainers directly. We will acknowledge receipt within 48 hours and work with you on a fix before any public disclosure.

