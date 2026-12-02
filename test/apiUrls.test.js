import test from "node:test";
import assert from "node:assert/strict";
import { buildMfcApiUrl } from "../shared/apiUrls.js";
import { parseJsonBody } from "../shared/apiResponse.js";

test("uses the supplied MFC API root and appends the documented v1 route", () => {
  assert.equal(
    buildMfcApiUrl("https://api.mfcvision.com/api", "/auth/login"),
    "https://api.mfcvision.com/api/v1/auth/login",
  );
});

test("accepts a base that already includes the API version", () => {
  assert.equal(
    buildMfcApiUrl("https://api.example.test/api/v1/", "promoters/me"),
    "https://api.example.test/api/v1/promoters/me",
  );
});

test("adds the documented API version when given only an origin", () => {
  assert.equal(
    buildMfcApiUrl("https://api.example.test/", "auth/register"),
    "https://api.example.test/api/v1/auth/register",
  );
});

test("fails clearly when the MFC API base is missing", () => {
  assert.throws(() => buildMfcApiUrl("", "auth/login"), /not configured/);
});

test("parses JSON API responses and recognizes empty success bodies", () => {
  assert.deepEqual(parseJsonBody('{"message":"ok"}'), { message: "ok" });
  assert.equal(parseJsonBody(""), null);
  assert.equal(parseJsonBody("not-json"), null);
});
