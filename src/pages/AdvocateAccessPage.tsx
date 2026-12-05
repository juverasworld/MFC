import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { phoneCountries } from "../data/phoneCountries";
import authorPhoto from "../assets/author2.jpg";
import bookPhoto from "../assets/WhatsApp Image 2025-07-09 at 08.47.50_9462555c.jpg";
import {
  enrollPromoter,
  getPromoterProfile,
  loginMfcUser,
  registerMfcUser,
  requestPasswordReset,
  sendVerificationNotification,
  resetMfcPassword,
  saveMfcSession,
} from "../lib/mfcPlatform";
import "./AdvocateAccessPage.css";
import "./PlatformIntegration.css";
import "../styles/ProductPolish.css";

type Mode = "join" | "login" | "forgot" | "reset";

export default function AdvocateAccessPage({ mode }: { mode: Mode }) {
  const isJoin = mode === "join";
  const isLogin = mode === "login";
  const isForgot = mode === "forgot";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sponsorCode = searchParams.get("ref")?.trim() || "";
  const resetToken = searchParams.get("token")?.trim() || "";
  const [countryCode, setCountryCode] = useState("NG");
  const [form, setForm] = useState({ name: "", email: searchParams.get("email") || "", phone: "", referralCode: sponsorCode, password: "", passwordConfirmation: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [completed, setCompleted] = useState(false);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const selectedCountry = useMemo(() => phoneCountries.find((country) => country.cca2 === countryCode) ?? phoneCountries[0], [countryCode]);
  const showCompleted = completed && (isJoin || mode === "reset");

  useEffect(() => {
    if (sponsorCode) setForm((current) => ({ ...current, referralCode: sponsorCode }));
  }, [sponsorCode]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if ((isJoin || mode === "reset") && form.password !== form.passwordConfirmation) {
      setError("Your passwords don’t match.");
      return;
    }

    setBusy(true);
    let registeredTokenForRetry = verificationToken;
    try {
      if (isJoin) {
        const dialDigits = selectedCountry.dialCode.replace(/\D/g, "");
        let phoneDigits = form.phone.replace(/\D/g, "");
        if (phoneDigits.startsWith(dialDigits)) phoneDigits = phoneDigits.slice(dialDigits.length);
        phoneDigits = phoneDigits.replace(/^0+/, "");
        const credentials = {
          name: form.name.trim(),
          email: form.email.trim(),
          // The MFC register endpoint validates phone_no as digits only.
          phone_no: `${dialDigits}${phoneDigits}`,
          password: form.password,
          password_confirmation: form.passwordConfirmation,
        };
        let token = verificationToken;
        if (!token) {
          const registered = await registerMfcUser(credentials);
          // The documented register response may only confirm account creation;
          // login is the documented endpoint that returns the bearer token.
          token = registered.token || (await loginMfcUser(credentials.email, credentials.password)).token;
          if (!token) throw new Error("MFC created the account but did not return a sign-in token. Try signing in, then request verification again.");
          registeredTokenForRetry = token;
          setVerificationToken(token);
        }
        const enrollment = await enrollPromoter(credentials, token);
        try {
          const verification = await sendVerificationNotification(credentials, token);
          setNotice(verification.message || enrollment.message || "Your promoter registration was received. Check your email to verify your address before signing in.");
        } catch {
          setNotice(enrollment.message || "Your promoter registration was received.");
          setError("Your promoter registration is complete, but MFC couldn’t send the verification email. Use the resend option below to try again.");
        }
        setCompleted(true);
      } else if (isLogin) {
        const session = await loginMfcUser(form.email.trim(), form.password);
        if (!session.token || !session.data) throw new Error("MFC returned an incomplete sign-in response.");
        if (!session.data.email_verified_at) {
          throw new Error("Verify your email from the MFC message before signing in.");
        }
        let promoterProfile;
        try {
          promoterProfile = await getPromoterProfile(session.token);
        } catch {
          throw new Error("Your email is verified, but MFC is still preparing your promoter enrollment. Try signing in again shortly.");
        }
        if (!promoterProfile?.id || !promoterProfile.referral_code) {
          throw new Error("Your email is verified, but your promoter enrollment is not ready yet. Try again after MFC finishes setting up your profile.");
        }
        saveMfcSession(session);
        navigate("/dashboard", { replace: true });
      } else if (isForgot) {
        const response = await requestPasswordReset(form.email.trim());
        setNotice(response.message || "If an account exists for this email address, a password reset link has been sent.");
      } else {
        if (!resetToken) throw new Error("This reset link is missing its token. Request a new password reset email.");
        const response = await resetMfcPassword({
          token: resetToken,
          email: form.email.trim(),
          password: form.password,
          password_confirmation: form.passwordConfirmation,
        });
        setNotice(response.message || "Your password has been updated. You can sign in now.");
        setCompleted(true);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn’t reach MFC. Please try again.");
      if (isJoin && registeredTokenForRetry) {
        setVerificationToken(registeredTokenForRetry);
        setNotice("Your account is created, but promoter enrollment did not finish. Submit again to retry enrollment.");
      }
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!verificationToken) return;
    setResending(true);
    setError("");
    try {
      const dialDigits = selectedCountry.dialCode.replace(/\D/g, "");
      let phoneDigits = form.phone.replace(/\D/g, "");
      if (phoneDigits.startsWith(dialDigits)) phoneDigits = phoneDigits.slice(dialDigits.length);
      phoneDigits = phoneDigits.replace(/^0+/, "");
      const response = await sendVerificationNotification({
        name: form.name.trim(),
        email: form.email.trim(),
        phone_no: `${dialDigits}${phoneDigits}`,
        password: form.password,
        password_confirmation: form.passwordConfirmation,
      }, verificationToken);
      setNotice(response.message || "A new verification link has been sent.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn’t resend the verification email.");
    } finally {
      setResending(false);
    }
  };

  const title = isJoin ? "Join the MFC promoter community." : isLogin ? "Sign in to your account." : isForgot ? "Reset your password." : "Choose a new password.";
  const eyebrow = isJoin ? "PROMOTER REGISTRATION · STEP 1 OF 2" : isLogin ? "WELCOME BACK" : "ACCOUNT ACCESS";

  return <main className="advocate-access">
    <header className="access-header"><Link to="/landing" className="checkout-brand"><span className="checkout-mark">MFC</span><span><b>My Family Companion</b><small>HEALTH ADVOCATE PROGRAM</small></span></Link><span>{eyebrow}</span></header>
    <div className="access-layout">
    <aside className="access-visual" aria-label="Family health learning">
      <img src={authorPhoto} alt="Dr. OVO, creator of My Family Companion" fetchPriority="high" />
      <img className="access-visual-inset" src={bookPhoto} alt="" loading="lazy" />
      <div className="access-visual-shade" />
      <div className="access-visual-copy"><span>MY FAMILY COMPANION</span><h2>Clear guidance for the moments that matter.</h2><p>Learn, share and support families with confidence.</p></div>
    </aside>
    <section className="access-card">
      <Link to={isJoin && showCompleted ? `/advocate/login?email=${encodeURIComponent(form.email.trim())}` : "/landing"} className="access-back">← &nbsp;{isJoin && showCompleted ? "Back to sign in" : "Back to MFC"}</Link>
      {showCompleted ? <>
        <span className="checkout-success-icon">✓</span>
        <span className="checkout-eyebrow">{isJoin ? "CHECK YOUR EMAIL" : "REQUEST RECEIVED"}</span>
        <h1>{isJoin ? "Verify your email to continue." : "You’re all set for the next step."}</h1>
        <p className="access-intro">{notice}</p>
        {isJoin && <><ol className="access-progress" aria-label="Promoter signup progress"><li className="is-complete"><span>1</span><b>Account created</b></li><li className="is-current"><span>2</span><b>Verify your email</b></li><li><span>3</span><b>Sign in & activate</b></li></ol><div className="access-program-note"><b>What happens next</b><span>Verify the email address you registered with, then sign in. Your ₦5,000 one-time promoter fee is paid from your promoter dashboard. Book purchase is separate.</span></div>{error && <p className="access-error" role="alert">{error}</p>}<button className="access-text-button" onClick={() => void resend()} disabled={resending || !verificationToken}>{resending ? "Sending…" : "Resend verification email"}</button></>}
        {mode === "reset" && <Link className="checkout-submit" to="/advocate/login">Continue to sign in <span aria-hidden="true">→</span></Link>}
        {isJoin && <button type="button" className="checkout-submit verified-signin-cta" onClick={() => navigate(`/advocate/login?email=${encodeURIComponent(form.email.trim())}`, { replace: true })}>I’ve verified my email · Continue to sign in <span aria-hidden="true">→</span></button>}
        {isForgot && <Link className="checkout-submit" to="/advocate/login">Back to sign in <span aria-hidden="true">→</span></Link>}
      </> : <>
        <span className="checkout-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="access-intro">{isJoin
          ? "Share approved MFC resources and help families find the book. The ₦5,000 one-time promoter registration is separate from the book. Register and verify your email before signing in and paying the fee."
          : isLogin
            ? "Sign in to view your verified promoter profile, registration status, dashboard and referral link."
            : isForgot
              ? "Enter your account email. If it’s registered, MFC will send a password reset link."
              : "Use the email address that received your password reset link."}</p>
        {isJoin && <div className="access-program-note"><b>Promoter registration · ₦5,000</b><span>Includes promoter profile and referral access after MFC confirms your enrollment. This does not include the book.</span></div>}
        <form className="access-form" onSubmit={submit}>
          {isJoin && <label>Full name<input required autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></label>}
          <label>Email address<input type="email" required autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
          {isJoin && <label>Phone number<div className="access-phone"><select aria-label="Country calling code" value={countryCode} onChange={(event) => setCountryCode(event.target.value)}>{phoneCountries.map((country) => <option key={country.cca2} value={country.cca2}>{country.flag} {country.dialCode} · {country.name}</option>)}</select><input type="tel" required autoComplete="tel-national" inputMode="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Phone number" /></div></label>}
          {isJoin && <label>Referral ID <span className="optional-label">optional</span><input autoComplete="off" value={form.referralCode} onChange={(event) => setForm({ ...form, referralCode: event.target.value.trimStart() })} placeholder="Enter an invitation code" /><small className="access-field-hint">Pre-filled when you open an MFC advocate link.</small></label>}
          {isLogin && <label>Password<div className="access-password"><input type={showPassword ? "text" : "password"} required autoComplete="current-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Your password" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button></div></label>}
          {(isJoin || mode === "reset") && <>
            <label>Password<div className="access-password"><input type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button></div><small className="access-field-hint">Use at least 8 characters.</small></label>
            <label>Confirm password<input type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" value={form.passwordConfirmation} onChange={(event) => setForm({ ...form, passwordConfirmation: event.target.value })} placeholder="Enter your password again" /></label>
          </>}
          {error && <p className="access-error" role="alert">{error}</p>}
          {notice && <p className="access-notice" role="status">{notice}</p>}
          <button className="checkout-submit" disabled={busy}>{busy ? "Connecting to MFC…" : isJoin ? "Create promoter account" : isLogin ? "Sign in" : isForgot ? "Send reset link" : "Update password"}<span aria-hidden="true">→</span></button>
        </form>
        {isLogin && <p className="access-switch"><Link to="/advocate/forgot-password">Forgot password?</Link></p>}
        {(isJoin || isLogin) && <p className="access-switch">{isJoin ? "Already have an MFC account?" : "New to the MFC promoter program?"} <Link to={`${isJoin ? "/advocate/login" : "/advocate/join"}${sponsorCode ? `?ref=${encodeURIComponent(sponsorCode)}` : ""}`}>{isJoin ? "Sign in" : "Register as a promoter"}</Link></p>}
      </>}
    </section>
    </div>
    <footer className="access-footer">My Family Companion <span>·</span> Clear health knowledge for every family</footer>
  </main>;
}
