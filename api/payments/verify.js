import { expectedPaymentAmountMinor, PAYMENT_CURRENCY, PAYMENT_PRODUCTS } from "../../shared/paymentCatalog.js";

function send(res, status, payload) {
  return res.status(status).json(payload);
}

export default async function verifyPayment(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed." });
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
  if (Buffer.byteLength(JSON.stringify(body), "utf8") > 4 * 1024) return send(res, 413, { error: "Request body is too large." });
  const { reference } = body;
  if (typeof reference !== "string" || !/^MFC-[a-zA-Z0-9-]{8,80}$/.test(reference)) {
    return send(res, 400, { error: "A valid payment reference is required." });
  }
  if (!process.env.PAYSTACK_SECRET_KEY) return send(res, 503, { error: "Payment verification is temporarily unavailable." });

  try {
    const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
      signal: AbortSignal.timeout(15_000),
    });
    const verification = await verifyResponse.json();
    const transaction = verification.data;
    if (!verifyResponse.ok || !verification.status || !transaction) return send(res, 502, { error: "Paystack could not verify this payment yet. Please retry shortly." });
    if (transaction.status !== "success") return send(res, 402, { error: "This payment has not been completed." });

    const metadata = transaction.metadata || {};
    const product = metadata.product;
    const offer = typeof product === "string" && Object.hasOwn(PAYMENT_PRODUCTS, product) ? PAYMENT_PRODUCTS[product] : null;
    const referralCode = typeof metadata.referral_code === "string" ? metadata.referral_code : "";
    const expectedAmount = expectedPaymentAmountMinor(product, Boolean(referralCode));
    if ((referralCode && !/^[A-Za-z0-9_-]{2,80}$/.test(referralCode)) || !offer || transaction.reference !== reference || transaction.currency !== PAYMENT_CURRENCY || Number(transaction.amount) !== expectedAmount) {
      return send(res, 400, { error: "The payment details do not match an MFC order. Please contact MFC support." });
    }

    if (product === "promoter") return send(res, 200, { success: true, product, accountSetupRequired: true });
    if (!process.env.MFC_FULFILLMENT_TOKEN) return send(res, 503, { error: "Payment was received, but MFC book fulfillment is not configured. Keep your reference and contact MFC support." });

    let fulfillmentUrl;
    let fulfillmentPayload;
    if (product === "book") {
      if (!process.env.MFC_API_BASE_URL) return send(res, 503, { error: "Payment received, but book order fulfillment needs MFC support. Keep your reference and contact us." });
      fulfillmentUrl = `${process.env.MFC_API_BASE_URL.replace(/\/$/, "")}/orders/local`;
      fulfillmentPayload = {
        firstname: metadata.customer_name,
        email: transaction.customer?.email,
        phone: metadata.phone,
        country: metadata.country,
        countryCode: metadata.country_code,
        city: metadata.city,
        no_of_copies: 1,
        referralCode,
        reference,
      };
    } else {
      if (!process.env.MFC_PROMOTER_REGISTRATION_URL) return send(res, 503, { error: "Payment received, but advocate activation needs MFC support. Keep your reference and contact us." });
      fulfillmentUrl = process.env.MFC_PROMOTER_REGISTRATION_URL;
      fulfillmentPayload = {
        name: metadata.customer_name,
        email: transaction.customer?.email,
        phone: metadata.phone,
        country: metadata.country,
        countryCode: metadata.country_code,
        referralCode: metadata.referral_code || "",
        reference,
        amount: offer.amountMinor / 100,
      };
    }

    const fulfillment = await fetch(fulfillmentUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.MFC_FULFILLMENT_TOKEN}`,
        "Content-Type": "application/json",
        "Idempotency-Key": reference,
      },
      body: JSON.stringify(fulfillmentPayload),
      signal: AbortSignal.timeout(15_000),
    });
    if (!fulfillment.ok) return send(res, 502, { error: "Payment received, but MFC could not finish your order yet. Keep your reference and contact MFC support." });
    return send(res, 200, { success: true, product });
  } catch {
    return send(res, 502, { error: "We could not complete payment verification. Keep your payment reference and retry." });
  }
};
