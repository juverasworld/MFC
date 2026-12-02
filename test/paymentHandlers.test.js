import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import initializePayment from "../api/payments/initialize.js";
import verifyPayment from "../api/payments/verify.js";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

function responseStub() {
  return {
    statusCode: 200,
    payload: undefined,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.payload = payload; return this; },
  };
}

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key];
  }
  Object.assign(process.env, originalEnv);
  globalThis.fetch = originalFetch;
});

test("initializes checkout with a server-controlled amount and secret", async () => {
  process.env.PAYSTACK_SECRET_KEY = "test_secret_do_not_log";
  process.env.APP_BASE_URL = "https://mfc.example.test";
  process.env.MFC_API_BASE_URL = "https://api.mfcvision.com/api/v1";
  process.env.MFC_FULFILLMENT_TOKEN = "fulfillment_test_token";
  let paystackRequest;
  globalThis.fetch = async (url, init) => {
    paystackRequest = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ status: true, data: { authorization_url: "https://checkout.paystack.com/demo" } }), { status: 200 });
  };

  const res = responseStub();
  await initializePayment({ method: "POST", body: { product: "book", name: "Test Buyer", email: "buyer@example.test", phone: "+2348000000000", city: "Lagos" } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.authorizationUrl, "https://checkout.paystack.com/demo");
  assert.equal(paystackRequest.url, "https://api.paystack.co/transaction/initialize");
  assert.equal(paystackRequest.init.headers.Authorization, "Bearer test_secret_do_not_log");
  assert.equal(paystackRequest.body.amount, 3_000_000);
  assert.equal(paystackRequest.body.currency, "NGN");
});

test("rejects a checkout product not in the server catalog", async () => {
  process.env.PAYSTACK_SECRET_KEY = "test_secret";
  process.env.APP_BASE_URL = "https://mfc.example.test";
  globalThis.fetch = async () => { throw new Error("fetch must not run for invalid input"); };

  const res = responseStub();
  await initializePayment({ method: "POST", body: { product: "made-up" } }, res);
  assert.equal(res.statusCode, 400);
});

test("verifies Paystack before submitting the book order with an idempotency key", async () => {
  process.env.PAYSTACK_SECRET_KEY = "test_secret";
  process.env.MFC_FULFILLMENT_TOKEN = "fulfillment_test_token";
  process.env.MFC_API_BASE_URL = "https://api.mfcvision.com/api/v1";
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (calls.length === 1) {
      return new Response(JSON.stringify({ status: true, data: {
        status: "success", reference: "MFC-12345678", currency: "NGN", amount: 3_000_000,
        metadata: { product: "book", customer_name: "Test Buyer", phone: "+2348000000000", city: "Lagos", country: "Nigeria", country_code: "NG" },
        customer: { email: "buyer@example.test" },
      } }), { status: 200 });
    }
    return new Response(JSON.stringify({ success: true }), { status: 201 });
  };

  const res = responseStub();
  await verifyPayment({ method: "POST", body: { reference: "MFC-12345678" } }, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.payload, { success: true, product: "book" });
  assert.match(calls[0].url, /api\.paystack\.co\/transaction\/verify\/MFC-12345678$/);
  assert.equal(calls[1].url, "https://api.mfcvision.com/api/v1/orders/local");
  assert.equal(calls[1].init.headers["Idempotency-Key"], "MFC-12345678");
  assert.equal(JSON.parse(calls[1].init.body).email, "buyer@example.test");
});
