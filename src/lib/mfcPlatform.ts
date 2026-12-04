import { bearerHeaders, mfcApiUrl, requestJson } from "./api";

export type MfcUser = {
  id: number;
  name: string;
  email: string;
  phone_no?: string;
  email_verified_at?: string | null;
};

export type MfcSession = { token: string; data: MfcUser };

export type PromoterProfile = {
  id: number;
  referral_code: string;
  fee_status: string;
  kyc_status: string;
  commission_eligible: boolean;
  created_at?: string;
};

export type PromoterDashboard = {
  direct_referrals: number;
  team_promoters: number;
  paid_direct_book_purchases: number;
  paid_direct_sales_kobo: number;
  paid_team_book_purchases: number;
  paid_team_sales_kobo: number;
  commission_balances_kobo: unknown[];
  bonus_balances_kobo: unknown[];
};

type Envelope<T> = { data: T };
type PaymentInitResponse = {
  authorization_url?: string;
  authorizationUrl?: string;
  checkout_url?: string;
  url?: string;
  data?: PaymentInitResponse;
};

const jsonHeaders = { "Content-Type": "application/json", Accept: "application/json" };

export function readMfcSession(): MfcSession | null {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem("mfc_advocate_session") || "null");
    if (!value || typeof value !== "object") return null;
    const session = value as Partial<MfcSession>;
    return typeof session.token === "string" && session.data && typeof session.data.id === "number"
      ? session as MfcSession
      : null;
  } catch {
    return null;
  }
}

export function saveMfcSession(session: MfcSession) {
  sessionStorage.setItem("mfc_advocate_session", JSON.stringify(session));
}

export function clearMfcSession() {
  sessionStorage.removeItem("mfc_advocate_session");
  localStorage.removeItem("mfc_advocate_session");
}

export async function registerMfcUser(input: {
  name: string;
  email: string;
  phone_no: string;
  password: string;
  password_confirmation: string;
}) {
  return requestJson<MfcSession>(mfcApiUrl("auth/register"), {
    method: "POST", headers: jsonHeaders, body: JSON.stringify(input),
  });
}

export async function enrollPromoter(input: {
  name: string;
  email: string;
  phone_no: string;
  password: string;
  password_confirmation: string;
}, token: string) {
  return requestJson<{ message?: string }>(mfcApiUrl("promoters/enroll"), {
    method: "POST",
    headers: { ...jsonHeaders, ...bearerHeaders(token) },
    body: JSON.stringify(input),
  });
}

export async function loginMfcUser(email: string, password: string) {
  return requestJson<MfcSession>(mfcApiUrl("auth/login"), {
    method: "POST", headers: jsonHeaders, body: JSON.stringify({ email, password }),
  });
}

export async function requestPasswordReset(email: string) {
  return requestJson<{ message?: string }>(mfcApiUrl("auth/forgot-password"), {
    method: "POST", headers: jsonHeaders, body: JSON.stringify({ email }),
  });
}

export async function resetMfcPassword(input: {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}) {
  return requestJson<{ message?: string }>(mfcApiUrl("auth/reset-password"), {
    method: "POST", headers: jsonHeaders, body: JSON.stringify(input),
  }, { allowEmptyResponse: true });
}

export async function sendVerificationNotification(input: {
  name: string;
  email: string;
  phone_no: string;
  password: string;
  password_confirmation: string;
}, token: string) {
  return requestJson<{ message?: string }>(mfcApiUrl("auth/email/verification-notification"), {
    method: "POST", headers: { ...jsonHeaders, ...bearerHeaders(token) }, body: JSON.stringify(input),
  });
}

export async function getPromoterProfile(token: string) {
  const response = await requestJson<Envelope<PromoterProfile>>(mfcApiUrl("promoters/me"), {
    headers: bearerHeaders(token),
  });
  return response.data;
}

export async function getPromoterDashboard(token: string) {
  const response = await requestJson<Envelope<PromoterDashboard>>(mfcApiUrl("promoters/dashboard"), {
    headers: bearerHeaders(token),
  });
  return response.data;
}

export async function initializePromoterPayment(token: string, promoter: PromoterProfile) {
  const response = await requestJson<PaymentInitResponse>(mfcApiUrl("promoters/enrollment-payment"), {
    method: "POST",
    headers: { ...jsonHeaders, ...bearerHeaders(token) },
    body: JSON.stringify({ id: promoter.id, referral_code: promoter.referral_code }),
  });
  const paymentUrl = response.authorization_url || response.authorizationUrl || response.checkout_url || response.url
    || response.data?.authorization_url || response.data?.authorizationUrl || response.data?.checkout_url || response.data?.url;
  if (!paymentUrl) throw new Error("MFC did not return a Paystack checkout URL. Contact support before paying.");
  return paymentUrl;
}
