import { test } from "node:test";
import assert from "node:assert/strict";
import { GET } from "../src/app/api/company-logo/route.ts";

const logo = query => GET({ nextUrl: new URL("https://example.invalid/?" + query) });

test("Logo.dev lookup and cache policy", async t => {
  const paths = [];
  const previous = process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN;
  t.after(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN;
    else process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN = previous;
  });
  t.mock.method(globalThis, "fetch", async raw => {
    const url = new URL(raw);
    paths.push(url.pathname);
    assert.equal(url.origin, "https://img.logo.dev");
    assert.equal(url.searchParams.get("token"), "pk_fixture");
    if (url.pathname === "/missing.invalid") return new Response(null, {status:404});
    return new Response("fixture", {headers:{"content-type":"image/png"}});
  });
  delete process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN;
  const empty = await logo("name=Example");
  assert.equal(empty.headers.get("cache-control"), "no-store");
  assert.equal(paths.length, 0);
  process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN = "pk_fixture";
  assert.equal((await logo("domain=invalid")).status, 400);
  const direct = await logo("domain=www.example.com&name=Example");
  assert.equal(direct.headers.get("x-logo-source"), "logo-dev-domain");
  assert.match(direct.headers.get("cache-control"), /max-age=2592000/);
  const alternative = await logo("domain=missing.invalid&name=Example+Bank");
  assert.equal(alternative.headers.get("x-logo-source"), "logo-dev-company-name");
  assert.deepEqual(paths, ["/example.com","/missing.invalid","/name/Example%20Bank"]);
  const missing = await logo("domain=missing.invalid");
  assert.equal(missing.headers.get("x-logo-source"), "rivalmap-initials-fallback");
});
