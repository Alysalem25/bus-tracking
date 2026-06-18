const { URL } = require("url");

/** Hostname suffixes for ngrok tunnels (not hardcoded full URLs). */
const NGROK_HOST_SUFFIXES = [".ngrok-free.app", ".ngrok.io", ".ngrok.app", ".ngrok.dev"];

function normalizeOrigin(value) {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
    return `${u.protocol}//${u.host}`;
  } catch {
    return null;
  }
}

function isLocalhostOrigin(origin) {
  try {
    const { hostname } = new URL(origin);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

function isNgrokOrigin(origin) {
  try {
    const { hostname } = new URL(origin);
    return NGROK_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix));
  } catch {
    return false;
  }
}

function parseCommaSeparatedOrigins(raw) {
  if (!raw || typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((s) => normalizeOrigin(s.trim()))
    .filter(Boolean);
}

function buildStaticOriginSet(env) {
  const list = [];
  list.push(...parseCommaSeparatedOrigins(env.corsOrigins));
  const client = normalizeOrigin(env.clientUrl);
  if (client) list.push(client);
  return new Set(list);
}

/**
 * Dynamic origin check for credentialed cross-origin requests.
 * - Always allows origins listed in CORS_ORIGINS and CLIENT_URL.
 * - Allows *.ngrok.* when not production, or when CORS_ALLOW_NGROK=true.
 * - In non-production, allows any http(s)://localhost or 127.0.0.1 origin (any port).
 */
function createOriginDelegate(env) {
  const staticOrigins = buildStaticOriginSet(env);
  const allowNgrokTunnels =
    env.nodeEnv !== "production" ||
    env.corsAllowNgrok === true ||
    String(env.corsAllowNgrok).toLowerCase() === "true";

  return function corsOrigin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    let normalized;
    try {
      normalized = normalizeOrigin(origin);
    } catch {
      callback(null, false);
      return;
    }

    if (!normalized) {
      callback(null, false);
      return;
    }

    if (staticOrigins.has(normalized)) {
      callback(null, true);
      return;
    }

    if (allowNgrokTunnels && isNgrokOrigin(origin)) {
      callback(null, true);
      return;
    }

    if (env.nodeEnv !== "production" && isLocalhostOrigin(origin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  };
}

/**
 * Express + Socket.IO compatible options for the `cors` package.
 */
function createCorsOptions(env) {
  return {
    origin: createOriginDelegate(env),
    credentials: true,
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "Origin",
      "ngrok-skip-browser-warning"
    ],
    optionsSuccessStatus: 204,
    maxAge: 86_400
  };
}

module.exports = {
  createCorsOptions,
  createOriginDelegate,
  normalizeOrigin
};
