import test from "node:test";
import assert from "node:assert/strict";
import { catalog, clean, safe } from "../src/components/marketing/catalog.ts";
const row = {
  competitor: "sgs",
  advertiser: "SGS",
  id: "a",
  ad_id: "1",
  country: null,
  first_seen: "2026-10-23",
  last_seen: "2026-11-01",
};
const rows = [
  row,
  { ...row, id: "b", country: "IN" },
  { ...row, id: "c", country: "US" },
  { ...row, id: "d", ad_id: "2", competitor: "dnv", advertiser: "DNV" },
];
test("group global and scoped matches, keep unknown distinct", () => {
  const all = catalog(rows, new URLSearchParams());
  assert.equal(all.total, 2);
  assert.equal(all.unknown, 1);
  assert.deepEqual(all.items[0].markets, ["IN", "US"]);
  assert.equal(
    catalog(rows, new URLSearchParams("country=unknown")).items[0].ad_id,
    "2",
  );
  assert.equal(
    catalog(rows, new URLSearchParams("country=IN&q=sgs")).items[0].id,
    "b",
  );
});
test("strip template text and reject unsafe links", () => {
  assert.equal(clean("{{product.brand}}"), "");
  assert.equal(safe("javascript:alert(1)"), undefined);
  assert.equal(safe("https://example.com/"), "https://example.com/");
});
test("search matches original image text and respects geographic scope", () => {
  const localized = [
    { ...row, ocr: { status: "partial", text: "تدقيق ISO 14001" } },
    {
      ...row,
      id: "b",
      country: "IN",
      ad_id: "2",
      ocr: { status: "read", text: "नया प्रमाणपत्र" },
    },
  ];
  assert.equal(
    catalog(localized, new URLSearchParams({ q: "تدقيق" })).total,
    1,
  );
  assert.equal(
    catalog(localized, new URLSearchParams({ q: "iso 14001", country: "IN" }))
      .total,
    0,
  );
  assert.equal(
    catalog(localized, new URLSearchParams({ q: "प्रमाणपत्र" })).items[0].id,
    "b",
  );
});
