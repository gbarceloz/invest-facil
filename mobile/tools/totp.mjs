// Gera um código TOTP (RFC 6238) para testar o MFA localmente.
// Uso: node tools/totp.mjs <BASE32_SECRET> [timestamp_ms]
import { createHmac } from "node:crypto";

const secret = process.argv[2];
if (!secret) {
  console.error("Informe o segredo BASE32.");
  process.exit(1);
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Decode(input) {
  const clean = input.replace(/=+$/g, "").replace(/\s+/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of clean) {
    const index = ALPHABET.indexOf(char);
    if (index < 0) throw new Error(`Caractere BASE32 inválido: ${char}`);
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

const key = base32Decode(secret);
const timestamp = Number(process.argv[3] ?? Date.now());
const counter = Math.floor(timestamp / 1000 / 30);
const buffer = Buffer.alloc(8);
buffer.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
buffer.writeUInt32BE(counter >>> 0, 4);
const digest = createHmac("sha1", key).update(buffer).digest();
const offset = digest[digest.length - 1] & 0x0f;
const binary =
  ((digest[offset] & 0x7f) << 24) |
  ((digest[offset + 1] & 0xff) << 16) |
  ((digest[offset + 2] & 0xff) << 8) |
  (digest[offset + 3] & 0xff);
console.log(String(binary % 1_000_000).padStart(6, "0"));
