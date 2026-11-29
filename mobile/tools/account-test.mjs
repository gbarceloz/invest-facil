// Teste real de MFA, troca de senha e revogação de sessões no backend local.
// Uso: node tools/account-test.mjs
// Cria um usuário descartável. Não imprime tokens/segredos.

import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

const API = (process.env.API_URL ?? "http://localhost:8081").replace(/\/+$/, "");
const stamp = Date.now();
const email = `account-${stamp}@example.com`;
const password = "AccountTest1234!";
const newPassword = "AccountTest5678!";
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Decode(input) {
  const clean = input.replace(/=+$/g, "").replace(/\s+/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of clean) {
    const index = ALPHABET.indexOf(char);
    if (index < 0) throw new Error("BASE32 inválido");
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function totp(secret, timestamp) {
  const counter = Math.floor(timestamp / 1000 / 30);
  const buffer = Buffer.alloc(8);
  buffer.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buffer.writeUInt32BE(counter >>> 0, 4);
  const digest = createHmac("sha1", base32Decode(secret)).update(buffer).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

async function request(path, { method = "GET", token, body, headers } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: response.status, data };
}

function must(result, label) {
  if (result.status < 200 || result.status >= 300) {
    throw new Error(`${label} falhou (${result.status}): ${JSON.stringify(result.data).slice(0, 400)}`);
  }
  return result.data;
}

const report = { api: API, email };
let stage = "start";

try {
  stage = "register";
  const register = must(
    await request("/api/v1/auth/register", {
      method: "POST",
      body: { name: "Account Test", email, password },
    }),
    "register",
  );
  must(
    await request("/api/v1/auth/verify-email", {
      method: "POST",
      body: { token: register.devVerificationToken },
    }),
    "verify",
  );

  stage = "login";
  const login = must(
    await request("/api/v1/auth/mobile/login", {
      method: "POST",
      body: { email, password },
    }),
    "login",
  );

  stage = "mfa setup";
  const setup = must(
    await request("/api/v1/auth/mfa/setup", {
      method: "POST",
      token: login.accessToken,
      body: { password },
    }),
    "mfa setup",
  );
  assert.ok(setup.secret);
  assert.ok(setup.otpauthUri.startsWith("otpauth://totp/"));

  stage = "mfa enable";
  const enableCode = totp(setup.secret, Date.now() - 30_000);
  must(
    await request("/api/v1/auth/mfa/enable", {
      method: "POST",
      token: login.accessToken,
      body: { code: enableCode },
    }),
    "mfa enable",
  );

  stage = "login requires MFA";
  const challenge = must(
    await request("/api/v1/auth/mobile/login", {
      method: "POST",
      body: { email, password },
    }),
    "login mfa challenge",
  );
  assert.equal(challenge.mfaRequired, true);
  assert.ok(challenge.challengeToken);

  stage = "mfa login verify";
  const loginCode = totp(setup.secret, Date.now());
  const mfaAuth = must(
    await request("/api/v1/auth/mobile/mfa/verify", {
      method: "POST",
      body: { challengeToken: challenge.challengeToken, code: loginCode },
    }),
    "mfa verify",
  );
  assert.ok(mfaAuth.accessToken);
  assert.ok(mfaAuth.refreshToken);

  stage = "mfa disable";
  const disableCode = totp(setup.secret, Date.now() + 30_000);
  must(
    await request("/api/v1/auth/mfa/disable", {
      method: "POST",
      token: mfaAuth.accessToken,
      body: { password, code: disableCode },
    }),
    "mfa disable",
  );

  stage = "change password";
  must(
    await request("/api/v1/auth/change-password", {
      method: "POST",
      token: mfaAuth.accessToken,
      body: { currentPassword: password, newPassword },
    }),
    "change password",
  );

  stage = "old password rejected";
  const oldLogin = await request("/api/v1/auth/mobile/login", {
    method: "POST",
    body: { email, password },
  });
  assert.equal(oldLogin.status, 401);

  stage = "new password accepted";
  const newLogin = must(
    await request("/api/v1/auth/mobile/login", {
      method: "POST",
      body: { email, password: newPassword },
    }),
    "new login",
  );
  assert.ok(newLogin.refreshToken);

  stage = "old refresh revoked";
  const oldRefresh = await request("/api/v1/auth/mobile/refresh", {
    method: "POST",
    headers: { "X-Refresh-Token": mfaAuth.refreshToken },
  });
  assert.equal(oldRefresh.status, 401);

  stage = "profile sees MFA off";
  const profile = must(
    await request("/api/v1/users/me", { token: newLogin.accessToken }),
    "profile",
  );
  assert.equal(profile.mfaEnabled, false);

  Object.assign(report, {
    mfaSetup: true,
    mfaRequiredOnLogin: true,
    mfaLoginVerified: true,
    mfaDisabled: true,
    passwordChanged: true,
    oldPasswordRejected: oldLogin.status === 401,
    newPasswordAccepted: true,
    oldRefreshRevoked: oldRefresh.status === 401,
    mfaEnabledAfterDisable: profile.mfaEnabled,
    result: "PASS",
  });
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  report.result = "FAIL";
  report.stage = stage;
  report.error = error instanceof Error ? error.message : String(error);
  console.error(JSON.stringify(report, null, 2));
  process.exitCode = 1;
}
