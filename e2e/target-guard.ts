import fs from "node:fs";
import path from "node:path";

// Global setup creates an organisation, users and data, so the suite must
// never run against production. These checks stop it before anything is
// created; they back up, not replace, using an isolated test environment.

// Production web domains; subdomains count (app.plutusng.com, www.plutusng.com).
const PRODUCTION_DOMAINS = ["plutusng.com", "plutusbiztech.com"];

// The production API. The frontend's own production build settings are read
// as well, so the guard follows the API if it moves.
const KNOWN_PRODUCTION_API_HOSTS = [
  "plutus-hr-system-production.up.railway.app",
  // The retired API, taken offline in October 2026.
  "plutus-api-production-5678.up.railway.app",
];

// Railway's generated domains name the environment: <service>-production-<id>.
const RAILWAY_PRODUCTION_HOST = /^[a-z0-9-]+-production(-[a-z0-9]+)?\.up\.railway\.app$/;

// URL.hostname keeps the brackets around an IPv6 address.
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function productionApiHostsFromEnvFile(envFile: string): string[] {
  let text: string;
  try {
    text = fs.readFileSync(envFile, "utf8");
  } catch {
    return [];
  }
  const hosts: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*NEXT_PUBLIC_API_BASE_URL\s*=\s*(\S+)/.exec(line);
    if (!match) continue;
    try {
      hosts.push(new URL(match[1]).hostname.toLowerCase());
    } catch {
      // A malformed value can't name a host to block.
    }
  }
  return hosts;
}

export type GuardOptions = { confirmed: boolean; productionHosts: string[] };

export function defaultGuardOptions(): GuardOptions {
  return {
    confirmed: process.env.E2E_CONFIRM_NON_PRODUCTION === "1",
    productionHosts: [
      ...KNOWN_PRODUCTION_API_HOSTS,
      ...productionApiHostsFromEnvFile(path.join(__dirname, "..", ".env.production")),
    ],
  };
}

export function assertNonProductionTarget(
  targets: { label: string; url: string }[],
  options: GuardOptions = defaultGuardOptions(),
): void {
  if (!options.confirmed) {
    throw new Error(
      "E2E safety stop: set E2E_CONFIRM_NON_PRODUCTION=1 only after confirming the frontend and API point to an isolated, disposable test environment.",
    );
  }

  const productionHosts = new Set(options.productionHosts.map((host) => host.toLowerCase()));
  for (const { label, url: value } of targets) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error(`E2E safety stop: invalid ${label} URL: ${value}`);
    }

    const hostname = url.hostname.toLowerCase();
    const onProductionDomain = PRODUCTION_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
    );
    if (onProductionDomain || productionHosts.has(hostname) || RAILWAY_PRODUCTION_HOST.test(hostname)) {
      throw new Error(`E2E safety stop: ${label} URL ${url.origin} is a Plutus production address.`);
    }
    if (url.protocol !== "https:" && !LOCAL_HOSTS.has(hostname)) {
      throw new Error(`E2E safety stop: remote ${label} targets must use HTTPS.`);
    }
  }
}
