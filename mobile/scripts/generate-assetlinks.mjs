#!/usr/bin/env node
/**
 * Gera os arquivos .well-known/assetlinks.json para os hosts informados.
 *
 * Uso:
 *   $env:APP_LINK_HOST="app.investfacil.com"
 *   $env:ANDROID_CERT_SHA256="AA:BB:..."  # upload e, se quiser, debug
 *   node scripts/generate-assetlinks.mjs
 *
 * O arquivo é escrito em artifacts/app-links/<host>/.well-known/assetlinks.json
 * (ignorado pelo git). Publicar o domínio é uma ação externa do proprietário.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const hosts = (process.env.APP_LINK_HOST ?? "")
  .split(",")
  .map((host) => host.trim())
  .filter(Boolean);
const fingerprints = (process.env.ANDROID_CERT_SHA256 ?? "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean)
  .map((value) => {
    const hex = value.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
    return hex.match(/.{2}/g)?.join(":") ?? "";
  })
  .filter((value) => value.length > 0);

if (hosts.length === 0) {
  console.error("APP_LINK_HOST não definido.");
  process.exit(1);
}
if (fingerprints.length === 0) {
  console.error("ANDROID_CERT_SHA256 não definido.");
  process.exit(1);
}

const appJson = JSON.parse(await readFile(new URL("../app.json", import.meta.url), "utf8"));
const packageName = appJson.expo.android.package;

for (const host of hosts) {
  const directory = path.join(process.cwd(), "artifacts", "app-links", host, ".well-known");
  await mkdir(directory, { recursive: true });
  const body = [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: packageName,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
  const target = path.join(directory, "assetlinks.json");
  await writeFile(target, `${JSON.stringify(body, null, 2)}\n`, "utf8");
  console.log(`${host} -> ${target}`);
}
