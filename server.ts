import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Ephemeral fallback signing key in memory if SESSION_SECRET is not configured
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_ATTEMPTS_PER_WINDOW = 10;
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

interface ClaimedPasscodeRecord {
  saltHex: string;
  hashHex: string;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface TokenPayload {
  jti: string;
  iat: number;
  exp: number;
}

let claimedPasscode: ClaimedPasscodeRecord | null = null;
const revokedTokenIds = new Map<string, number>();
const rateLimits = new Map<string, RateLimitEntry>();

function getEnvPasscode(): string {
  return (process.env.ACCESS_PASSCODE ?? '').trim();
}

function getAuthSource(): 'env' | 'claimed' | 'none' {
  if (getEnvPasscode().length > 0) return 'env';
  if (claimedPasscode !== null) return 'claimed';
  return 'none';
}

function hashPasscodeWithScrypt(passcode: string, saltHex: string): Buffer {
  return crypto.scryptSync(passcode, saltHex, 64);
}

function verifyEnvPasscode(input: string, expected: string): boolean {
  const inputDigest = crypto.createHash('sha256').update(input, 'utf8').digest();
  const expectedDigest = crypto
    .createHash('sha256')
    .update(expected, 'utf8')
    .digest();
  return crypto.timingSafeEqual(inputDigest, expectedDigest);
}

function verifyClaimedPasscode(
  input: string,
  record: ClaimedPasscodeRecord
): boolean {
  const derived = hashPasscodeWithScrypt(input, record.saltHex);
  const stored = Buffer.from(record.hashHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function signSessionToken(): { token: string; expiresAt: number } {
  const now = Date.now();
  const payload: TokenPayload = {
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payloadB64)
    .digest('base64url');
  return {
    token: `${payloadB64}.${signature}`,
    expiresAt: payload.exp,
  };
}

function pruneRevokedTokens(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokenIds.entries()) {
    if (exp <= now) {
      revokedTokenIds.delete(jti);
    }
  }
}

function verifySessionToken(token: string): TokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payloadB64)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (
      !decoded ||
      typeof decoded.jti !== 'string' ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }
    if (decoded.exp <= Date.now()) return null;
    if (revokedTokenIds.has(decoded.jti)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(req: Request): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const key = getClientKey(req);
  const now = Date.now();
  const existing = rateLimits.get(key);

  if (!existing || existing.resetAt <= now) {
    if (rateLimits.size > 2000) {
      for (const [k, v] of rateLimits.entries()) {
        if (v.resetAt <= now) rateLimits.delete(k);
      }
    }
    rateLimits.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= MAX_ATTEMPTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

function resetRateLimit(req: Request): void {
  rateLimits.delete(getClientKey(req));
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Prevent search engine indexing across all routes
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    next();
  });

  // Block search engine crawlers via robots.txt
  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.type('text/plain');
    res.send('User-agent: *\nDisallow: /\n');
  });

  // Auth status endpoint (public metadata only, never exposes secrets)
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const source = getAuthSource();
    res.json({
      configured: source !== 'none',
      source,
    });
  });

  // One-time initial passcode claim when ACCESS_PASSCODE env var is not configured
  app.post('/api/auth/setup', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');

    const limit = checkRateLimit(req);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Demasiados intentos. Espera ${Math.ceil(limit.retryAfterSeconds / 60)} minutos.`,
      });
      return;
    }

    if (getAuthSource() !== 'none') {
      res.status(409).json({
        error: 'La clave de acceso ya se encuentra configurada.',
      });
      return;
    }

    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const confirmPasscode =
      typeof req.body?.confirmPasscode === 'string'
        ? req.body.confirmPasscode.trim()
        : '';

    if (passcode.length < 6 || passcode.length > 128) {
      res.status(400).json({
        error: 'La clave debe tener entre 6 y 128 caracteres.',
      });
      return;
    }

    if (passcode !== confirmPasscode) {
      res.status(400).json({
        error: 'Las claves ingresadas no coinciden.',
      });
      return;
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = hashPasscodeWithScrypt(passcode, saltHex).toString('hex');
    claimedPasscode = { saltHex, hashHex };
    resetRateLimit(req);

    const session = signSessionToken();
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      source: 'claimed',
    });
  });

  // Verify shared team passcode on the server
  app.post('/api/auth/login', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');

    const limit = checkRateLimit(req);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Demasiados intentos fallidos. Intenta de nuevo en ${Math.ceil(limit.retryAfterSeconds / 60)} minutos.`,
      });
      return;
    }

    const source = getAuthSource();
    if (source === 'none') {
      res.status(409).json({
        error: 'Aún no se ha configurado una clave de acceso.',
      });
      return;
    }

    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    if (!passcode || passcode.length > 128) {
      res.status(400).json({
        error: 'Ingresa una clave de acceso válida.',
      });
      return;
    }

    const isValid =
      source === 'env'
        ? verifyEnvPasscode(passcode, getEnvPasscode())
        : claimedPasscode !== null &&
          verifyClaimedPasscode(passcode, claimedPasscode);

    if (!isValid) {
      res.status(401).json({
        error: 'Clave incorrecta. Verifica con el equipo comercial.',
      });
      return;
    }

    resetRateLimit(req);
    const session = signSessionToken();
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      source,
    });
  });

  // Verify Bearer token validity
  app.get('/api/auth/verify', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const token = extractBearerToken(req);
    const payload = token ? verifySessionToken(token) : null;
    if (!payload) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      expiresAt: payload.exp,
    });
  });

  // Revoke active Bearer token
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    pruneRevokedTokens();
    const token = extractBearerToken(req);
    const payload = token ? verifySessionToken(token) : null;
    if (payload) {
      revokedTokenIds.set(payload.jti, payload.exp);
    }
    res.json({ ok: true });
  });

  // Mount Vite dev middleware in development or serve static dist in production
  const distPath = path.resolve(__dirname, 'dist');

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
