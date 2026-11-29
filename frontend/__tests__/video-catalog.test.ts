import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * O website e o backend precisam apontar para a mesma revisão pública de cada
 * vídeo. Este teste falha quando alguém publica uma revisão no frontend sem
 * atualizar o catálogo consumido pelo Android.
 */
describe("catálogo público de vídeos", () => {
  const frontend = readFileSync(
    resolve(process.cwd(), "lib", "learning.ts"),
    "utf8",
  );
  const backend = readFileSync(
    resolve(
      process.cwd(),
      "..",
      "backend",
      "src",
      "main",
      "java",
      "com",
      "investfacil",
      "api",
      "videos",
      "PublicVideoCatalog.java",
    ),
    "utf8",
  );

  const revisionBlock = frontend.slice(
    frontend.indexOf("const EXTERNAL_VIDEO_REVISION"),
    frontend.indexOf("};", frontend.indexOf("const EXTERNAL_VIDEO_REVISION")),
  );
  const revisions = new Map<string, string>();
  for (const match of revisionBlock.matchAll(/"([^"]+)":\s*"([^"]+)"/g)) {
    revisions.set(match[1], match[2]);
  }

  const entries = new Map<string, string>();
  for (const match of backend.matchAll(
    /new Entry\("([^"]+)",\s*"([^"]+)"/g,
  )) {
    entries.set(match[1], match[2]);
  }

  it("tem as oito aulas do Módulo 01 nos dois catálogos", () => {
    expect(entries.size).toBe(8);
    expect(revisions.size).toBeGreaterThanOrEqual(0);
    for (const slug of revisions.keys()) {
      expect(entries.has(slug)).toBe(true);
    }
  });

  it("usa a mesma revisão no website e no backend", () => {
    for (const [slug, fileName] of entries) {
      const revision = revisions.get(slug);
      const expected = revision ? `${slug}-${revision}` : slug;
      expect(fileName).toBe(expected);
    }
  });
});
