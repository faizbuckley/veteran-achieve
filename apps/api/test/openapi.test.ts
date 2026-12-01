import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app.js";
import { docsEnabled } from "../src/openapi/router.js";
import { openApiDocument } from "../src/openapi/document.js";
import { apiRouter, mounts } from "../src/routes/index.js";
import { prisma } from "../src/lib/prisma.js";

let baseUrl = "";
let close: () => Promise<unknown>;

before(async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  close = () => new Promise((resolve) => server.close(resolve));
});
after(async () => {
  await close();
  await prisma.$disconnect();
});

describe("penyajian docs", () => {
  it("aktif di luar production, mati di production kecuali dinyalakan", () => {
    assert.equal(docsEnabled("development", undefined), true);
    assert.equal(docsEnabled(undefined, undefined), true);
    assert.equal(docsEnabled("production", undefined), false);
    assert.equal(docsEnabled("production", "true"), true);
    assert.equal(docsEnabled("development", "false"), false);
  });

  it("menyajikan spec mentah", async () => {
    const res = await fetch(`${baseUrl}/openapi.json`);
    assert.equal(res.status, 200);
    const doc = (await res.json()) as { openapi: string };
    assert.equal(doc.openapi, "3.1.0");
  });

  it("menyajikan halaman Swagger UI beserta asetnya", async () => {
    const page = await fetch(`${baseUrl}/docs/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /swagger-ui/);

    const init = await fetch(`${baseUrl}/docs/swagger-ui-init.js`);
    assert.equal(init.status, 200);
    assert.match(await init.text(), /Veteran Achieve API/);
  });
});

const METHODS = ["get", "post", "put", "patch", "delete"] as const;

type Operation = {
  operationId?: string;
  security?: unknown[];
  parameters?: { in?: string; name?: string }[];
  responses?: Record<string, unknown>;
};

function documented() {
  return Object.entries(openApiDocument.paths ?? {}).flatMap(([path, item]) =>
    METHODS.flatMap((method) => {
      const operation = (item as Record<string, unknown>)[method] as Operation | undefined;
      return operation ? [{ method: method.toUpperCase(), path, operation }] : [];
    }),
  );
}

// Dibaca dari router Express, jadi route baru otomatis ikut terhitung.
function registered() {
  const found = ["GET /health"];
  for (const [prefix, router] of mounts) {
    for (const layer of router.stack) {
      if (!layer.route) {
        assert.ok(!("stack" in layer.handle), `router bersarang di ${prefix} belum didukung test ini`);
        continue;
      }
      const route = layer.route as unknown as { path: string; methods: Record<string, boolean> };
      const path = (prefix + route.path).replace(/\/$/, "").replace(/:(\w+)/g, "{$1}");
      for (const method of Object.keys(route.methods)) found.push(`${method.toUpperCase()} ${path}`);
    }
  }
  return found;
}

describe("kecocokan dokumen dengan route", () => {
  it("semua route API dipasang lewat daftar mounts", () => {
    assert.equal(apiRouter.stack.length, mounts.length);
  });

  it("tiap route terdokumentasi, dan tiap dokumentasi punya route", () => {
    assert.deepEqual(documented().map((o) => `${o.method} ${o.path}`).sort(), registered().sort());
  });

  it("tiap parameter di path dideklarasikan", () => {
    for (const { method, path, operation } of documented()) {
      const inPath = [...path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      const declared = (operation.parameters ?? []).filter((p) => p.in === "path").map((p) => p.name).sort();
      assert.deepEqual(declared, inPath, `${method} ${path}`);
    }
  });

  it("operationId terisi dan unik", () => {
    const ids = documented().map((o) => o.operation.operationId);
    assert.ok(ids.every(Boolean));
    assert.equal(new Set(ids).size, ids.length);
  });

  it("tanda wajib login sesuai perilaku server", async () => {
    for (const { method, path, operation } of documented()) {
      const url = (path === "/health" ? "" : "/api") + path.replace(/\{\w+\}/g, "x");
      const res = await fetch(baseUrl + url, { method, redirect: "manual" });
      const label = `${method} ${path} membalas ${res.status}`;
      if (operation.security?.length) {
        assert.equal(res.status, 401, label);
        assert.ok(operation.responses?.["401"], `${method} ${path} belum mencantumkan 401`);
      } else {
        assert.notEqual(res.status, 401, label);
      }
    }
  });
});
