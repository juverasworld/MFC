import { useCallback, useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight, BadgeCheck, BookOpen, Check, ChevronDown, CircleHelp, Copy,
  Clock3, CreditCard, Gift, IdCard, Link2, LogOut, Mail, Menu, Network, Phone, RefreshCw, ShieldCheck, ShoppingBag, Sparkles, Trophy, UserRound, UsersRound, Wallet,
} from "lucide-react";
import {
  clearMfcSession, getPromoterDashboard, getPromoterProfile,
  initializePromoterPayment, readMfcSession,
} from "../lib/mfcPlatform";
import type { PromoterDashboard, PromoterProfile } from "../lib/mfcPlatform";
import mfcLogo from "../assets/logo.jpg";
import bookProductImage from "../assets/book-display.png";
import bookEditionsPhoto from "../assets/WhatsApp Image 2025-07-09 at 08.47.50_9462555c.jpg";
import "./AffiliateExperience.css";
import "./PlatformIntegration.css";
import "../styles/ProductPolish.css";

type Section = "Overview" | "Book store" | "My network" | "Leaderboard" | "Resources" | "Payouts";
const sections: { label: Section; icon: ComponentType<{ size?: number; strokeWidth?: number }> }[] = [
  { label: "Overview", icon: Network },
  { label: "Book store", icon: ShoppingBag },
  { label: "My network", icon: UsersRound },
  { label: "Leaderboard", icon: Trophy },
  { label: "Resources", icon: BookOpen },
  { label: "Payouts", icon: Wallet },
];

function count(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : 0;
}

function moneyFromKobo(value: unknown) {
  const amount = count(value) / 100;
  return `₦${amount.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
}

function balanceTotalKobo(value: unknown): number | null {
  if (!Array.isArray(value)) return null;
  let found = false;
  let total = 0;
  const visit = (entry: unknown) => {
    if (typeof entry === "number" && Number.isFinite(entry)) { total += entry; found = true; return; }
    if (!entry || typeof entry !== "object") return;
    if (Array.isArray(entry)) { entry.forEach(visit); return; }
    for (const [key, child] of Object.entries(entry)) {
      if (/kobo/i.test(key) && Number.isFinite(Number(child))) { total += Number(child); found = true; }
      else if (child && typeof child === "object") visit(child);
    }
  };
  value.forEach(visit);
  return found ? total : null;
}

export default function AffiliateExperience() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const routeSection = location.pathname.split("/")[2];
  const sectionByPath: Record<string, Section> = { overview: "Overview", book: "Book store", network: "My network", leaderboard: "Leaderboard", resources: "Resources", payouts: "Payouts" };
  const section = sectionByPath[routeSection || "overview"] || "Overview";
  const [mobileNav, setMobileNav] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [loading, setLoading] = useState(true);
  const [accessState, setAccessState] = useState<"checking" | "ready" | "pending" | "unavailable">("checking");
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [profile, setProfile] = useState<PromoterProfile | null>(null);
  const [dashboard, setDashboard] = useState<PromoterDashboard | null>(null);
  const [error, setError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [message, setMessage] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const session = readMfcSession();
  const hasSession = Boolean(session?.token);
  const paymentReturned = searchParams.has("reference") || searchParams.has("trxref");

  const goToSection = (next: Section) => {
    const path: Record<Section, string> = { Overview: "overview", "Book store": "book", "My network": "network", Leaderboard: "leaderboard", Resources: "resources", Payouts: "payouts" };
    setMobileNav(false);
    navigate(`/dashboard/${path[next]}`);
  };

  const loadDashboard = useCallback(async (background = false) => {
    const currentSession = readMfcSession();
    if (!currentSession) { navigate("/advocate/login", { replace: true }); return; }
    setError("");
    setPaymentError("");
    setAccessState("checking");
    if (background) setRefreshing(true); else setLoading(true);
    let enrollmentConfirmed = false;
    try {
      if (!currentSession.data.email_verified_at) {
        clearMfcSession();
        navigate(`/advocate/login?email=${encodeURIComponent(currentSession.data.email || "")}`, { replace: true });
        return;
      }
      let nextProfile: PromoterProfile;
      try {
        nextProfile = await getPromoterProfile(currentSession.token);
      } catch (requestError) {
        setAccessState("unavailable");
        setError(requestError instanceof Error ? requestError.message : "We couldn’t verify your promoter enrollment with MFC.");
        return;
      }
      if (!nextProfile?.id || !nextProfile.referral_code) {
        setAccessState("pending");
        return;
      }
      setProfile(nextProfile);
      enrollmentConfirmed = true;
      setAccessState("ready");
      const nextDashboard = await getPromoterDashboard(currentSession.token);
      setDashboard(nextDashboard);
      setLastUpdated(new Date());
      setMessage(paymentReturned
        ? "Payment returned to MFC. Refresh your promoter status if the fee still shows as unpaid."
        : "");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn’t load your MFC promoter account.");
      if (!enrollmentConfirmed) setAccessState("unavailable");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigate, paymentReturned]);

  useEffect(() => {
    document.title = "MFC | Promoter Hub";
    if (!hasSession) { navigate("/advocate/login", { replace: true }); return; }
    void loadDashboard();
  }, [loadDashboard, navigate, hasSession]);

  useEffect(() => {
    if (location.pathname === "/dashboard") navigate("/dashboard/overview", { replace: true });
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (!mobileNav) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileNav(false); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [mobileNav]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const closeOutside = (event: PointerEvent) => { if (!accountMenuRef.current?.contains(event.target as Node)) setAccountMenuOpen(false); };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setAccountMenuOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeOnEscape); };
  }, [accountMenuOpen]);

  const referralLink = profile?.referral_code
    ? `${window.location.origin}/?ref=${encodeURIComponent(profile.referral_code)}`
    : "";

  const copyReferral = async () => {
    if (!referralLink) return;
    setCopyError("");
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopyError("Could not copy automatically. Select the link and copy it manually.");
    }
  };

  const payEnrollment = async () => {
    if (!session || !profile) return;
    if (!profile.id || !profile.referral_code) {
      setPaymentError("MFC has not assigned a promoter ID and referral code to this profile yet. Refresh your profile or contact support.");
      return;
    }
    setPaying(true);
    setPaymentError("");
    try {
      const checkoutUrl = await initializePromoterPayment(session.token, profile);
      const destination = new URL(checkoutUrl, window.location.origin);
      if (destination.protocol !== "https:" || !/(^|\.)paystack\.com$/i.test(destination.hostname)) {
        throw new Error("MFC returned an unexpected payment destination. Contact support before continuing.");
      }
      window.location.assign(destination.toString());
    } catch (requestError) {
      setPaymentError(requestError instanceof Error ? requestError.message : "We couldn’t start Paystack checkout.");
      setPaying(false);
    }
  };

  const signOut = () => {
    clearMfcSession();
    navigate(`/advocate/login${session?.data.email ? `?email=${encodeURIComponent(session.data.email)}` : ""}`, { replace: true });
  };

  const commissionKobo = dashboard ? balanceTotalKobo(dashboard.commission_balances_kobo) : null;
  const bonusKobo = dashboard ? balanceTotalKobo(dashboard.bonus_balances_kobo) : null;
  const displayName = session?.data.name || "Promoter";
  const initials = displayName.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || "").join("");

  if (!hasSession) return null;
  if (loading || accessState === "checking") {
    return <DashboardAccessGate state="checking" email={session?.data.email || ""} onRetry={() => void loadDashboard()} onSignOut={signOut} />;
  }
  if (accessState === "pending") {
    return <DashboardAccessGate state="pending" email={session?.data.email || ""} onRetry={() => void loadDashboard(true)} onSignOut={signOut} />;
  }
  if (accessState === "unavailable") {
    return <DashboardAccessGate state="unavailable" email={session?.data.email || ""} onRetry={() => void loadDashboard(true)} onSignOut={signOut} />;
  }

  return <div className="affiliate-app">
    <aside id="promoter-sidebar" className={`affiliate-sidebar ${mobileNav ? "open" : ""}`}>
      <Link className="affiliate-brand" to="/dashboard" aria-label="My Family Companion dashboard"><img className="affiliate-brand-logo" src={mfcLogo} alt="MFC" /><span className="affiliate-brand-name"><b>My Family Companion</b><small>PROMOTER DASHBOARD</small></span></Link>
      <div className="hub-badge"><span /> PROMOTER HUB</div>
      <div className="affiliate-nav-label">WORKSPACE</div>
      <nav className="affiliate-nav" aria-label="Promoter navigation">
        {sections.map(({ label, icon: Icon }) => <Link key={label} className={section === label ? "active" : ""} to={`/dashboard/${({ Overview: "overview", "Book store": "book", "My network": "network", Leaderboard: "leaderboard", Resources: "resources", Payouts: "payouts" } as const)[label]}`} onClick={() => setMobileNav(false)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span></Link>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-book-card"><img className="sidebar-book-cover-image" src={bookEditionsPhoto} alt="My Family Companion book editions" /><div><small>YOUR FEATURED BOOK</small><strong>My Family Companion</strong><button onClick={() => goToSection("Book store")}>View book <ArrowRight size={13} /></button></div></div>
        <div className="affiliate-profile"><span className="profile-initials">{initials}</span><span><b>{displayName}</b><small>{profile?.fee_status === "paid" ? "Verified promoter" : "Promoter account"}</small></span><button onClick={signOut} aria-label="Sign out"><LogOut size={16} /></button></div>
      </div>
    </aside>
    {mobileNav && <button className="affiliate-scrim" aria-label="Close menu" onClick={() => setMobileNav(false)} />}

    <main className="affiliate-main">
      <header className="affiliate-topbar">
        <div className="topbar-left"><button className="affiliate-menu-toggle" type="button" onClick={() => setMobileNav((open) => !open)} aria-label={mobileNav ? "Close menu" : "Open menu"} aria-controls="promoter-sidebar" aria-expanded={mobileNav}><Menu size={20} /></button><div className="affiliate-breadcrumb">Promoter hub <span>/</span> <b>{section}</b></div></div>
        <div className="affiliate-top-actions"><span className="api-data-label">LIVE ACCOUNT</span><button className="help-button" onClick={() => goToSection("Resources")}><CircleHelp size={16} /><span>Help & resources</span></button><div className="account-menu-wrap" ref={accountMenuRef}><button className="top-profile" aria-label={`Open account menu for ${displayName}`} aria-haspopup="dialog" aria-expanded={accountMenuOpen} onClick={() => setAccountMenuOpen((open) => !open)}><span className="top-profile-avatar">{initials || "MFC"}</span><span className="top-profile-label"><b>{displayName}</b><small>{profile?.fee_status === "paid" ? "Promoter account" : "Account details"}</small></span><ChevronDown className={`top-profile-chevron ${accountMenuOpen ? "is-open" : ""}`} size={16} /></button>{accountMenuOpen && <section className="account-dropdown" role="dialog" aria-labelledby="account-dropdown-title"><div className="account-dropdown-head"><span className="profile-initials">{initials || "MFC"}</span><span className="account-dropdown-identity"><b id="account-dropdown-title">{displayName}</b><small>{session?.data.email || ""}</small><span className="account-verified"><BadgeCheck size={13} /> Verified MFC account</span></span></div><div className="account-details-section"><span className="account-details-heading">PERSONAL INFORMATION</span><AccountDetail icon={UserRound} label="Full name" value={session?.data.name || "—"} /><AccountDetail icon={Mail} label="Email address" value={session?.data.email || "—"} /><AccountDetail icon={Phone} label="Phone number" value={session?.data.phone_no || "Not provided"} /></div><div className="account-details-section promoter-details"><span className="account-details-heading">PROMOTER PROFILE</span><AccountDetail icon={IdCard} label="Promoter ID" value={profile?.id ?? "—"} /><AccountDetail icon={Link2} label="Referral code" value={profile?.referral_code || "—"} /><AccountDetail icon={CreditCard} label="Registration" value={profile?.fee_status || "Unavailable"} /><AccountDetail icon={ShieldCheck} label="KYC status" value={profile?.kyc_status || "Unavailable"} /></div><div className="account-dropdown-actions"><button className="account-menu-profile" onClick={() => { goToSection("Overview"); setAccountMenuOpen(false); }}><UserRound size={16} />Dashboard overview <ArrowRight size={15} /></button><button className="account-signout" onClick={signOut}><LogOut size={16} />Sign out</button></div></section>}</div></div>
      </header>

      {loading ? <section className="platform-state"><span className="checkout-spinner" /><h1>Loading your promoter account</h1><p>Connecting to your MFC profile and dashboard…</p></section>
        : error ? <section className="platform-state"><span className="checkout-eyebrow">ACCOUNT COULD NOT LOAD</span><h1>We couldn’t load your promoter data.</h1><p>{error}</p><div className="platform-state-actions"><button className="checkout-submit" onClick={() => void loadDashboard()}>Try again <ArrowRight size={16} /></button><button className="outline-action" onClick={signOut}>Sign out</button></div></section>
          : section === "Book store" ? <BookStore referralLink={referralLink} copied={copied} copyError={copyError} onCopy={() => void copyReferral()} />
            : section === "Overview" ? <Overview
              name={displayName} profile={profile} dashboard={dashboard} referralLink={referralLink} copied={copied}
              copyError={copyError} message={message} error={paymentError} paying={paying} onCopy={() => void copyReferral()}
              onPay={() => void payEnrollment()} onRefresh={() => void loadDashboard(true)} refreshing={refreshing}
              lastUpdated={lastUpdated} onSection={goToSection}
            />
              : section === "My network" ? <NetworkView dashboard={dashboard} />
                : section === "Leaderboard" ? <UnavailableView icon={Trophy} title="MFC rankings aren’t available here yet." detail="Your live promoter totals and account balances remain available in Overview and Payouts." />
                  : section === "Resources" ? <ResourcesView />
                    : <PayoutsView commissionKobo={commissionKobo} bonusKobo={bonusKobo} />}
    </main>
  </div>;
}

function DashboardAccessGate({ state, email, onRetry, onSignOut }: {
  state: "checking" | "pending" | "unavailable";
  email: string;
  onRetry: () => void;
  onSignOut: () => void;
}) {
  const checking = state === "checking";
  const pending = state === "pending";
  const title = checking ? "Checking your MFC account" : pending ? "Your enrollment is being prepared" : "We couldn’t confirm your enrollment";
  const description = checking
    ? "We’re confirming your email verification and promoter profile before opening the dashboard."
    : pending
      ? "Your email is verified, but MFC hasn’t finished setting up your promoter profile. Dashboard access will open when your promoter ID and referral code are ready."
      : "We couldn’t verify your promoter profile with MFC just now. Your dashboard will stay locked until we can confirm your enrollment.";

  return <main className="dashboard-access-gate">
    <section className="dashboard-access-card" aria-live="polite">
      <Link to="/" className="dashboard-gate-brand"><img src={mfcLogo} alt="" /><span><b>My Family Companion</b><small>HEALTH ADVOCATE PROGRAM</small></span></Link>
      <div className={`dashboard-gate-icon ${pending ? "pending" : ""}`}>{checking ? <RefreshCw size={23} className="gate-spin" /> : pending ? <Clock3 size={24} /> : <ShieldCheck size={24} />}</div>
      <span className="dashboard-gate-eyebrow">{checking ? "SECURE ACCOUNT CHECK" : pending ? "ENROLLMENT IN PROGRESS" : "ACCESS CHECK"}</span>
      <h1>{title}</h1>
      <p>{description}</p>
      {email && <div className="dashboard-gate-account"><span>Account email</span><b>{email}</b></div>}
      {!checking && <div className="dashboard-gate-actions"><button type="button" className="checkout-submit" onClick={onRetry}><RefreshCw size={16} />Check again</button><button type="button" className="dashboard-gate-signout" onClick={onSignOut}>Sign out</button></div>}
      {checking && <span className="dashboard-gate-status" role="status">Please wait while we check your account.</span>}
    </section>
  </main>;
}

function Overview({ name, profile, dashboard, referralLink, copied, copyError, message, error, paying, onCopy, onPay, onRefresh, refreshing, lastUpdated, onSection }: {
  name: string; profile: PromoterProfile | null; dashboard: PromoterDashboard | null; referralLink: string; copied: boolean; copyError: string;
  message: string; error: string; paying: boolean; onCopy: () => void; onPay: () => void; onRefresh: () => void;
  refreshing: boolean; lastUpdated: Date | null; onSection: (section: Section) => void;
}) {
  const status = profile?.fee_status?.toLowerCase() || "unknown";
  const canStartPayment = status === "unpaid" && Boolean(profile?.id && profile.referral_code);
  return <div className="affiliate-content">
    <section className="affiliate-welcome"><div><div className="affiliate-eyebrow"><Sparkles size={14} aria-hidden="true" /> YOUR MFC PROMOTER ACCOUNT</div><h1>Welcome, {name.split(/\s+/)[0]}.</h1><p>Your account activity and referral profile, straight from MFC.</p></div><button className="outline-action" onClick={onRefresh} disabled={refreshing}>{refreshing ? <RefreshCw className="refresh-icon" size={15} /> : <RefreshCw size={15} />}{refreshing ? "Refreshing…" : "Refresh data"}</button></section>
    {message && <p className="access-notice" role="status">{message}</p>}
    {status !== "paid" && <section className={`enrollment-banner ${error ? "has-payment-error" : ""}`}><div><span className="earnings-kicker">PROMOTER REGISTRATION</span><h2>{status === "unpaid" ? "Complete your ₦5,000 registration." : "Confirm your promoter status."}</h2><p>{status === "unpaid" ? "Your account is created. Complete the one-time registration payment to activate promoter eligibility." : `Current fee status: ${profile?.fee_status || "not available"}. Refresh after any payment to sync your account.`}</p></div><button className="checkout-submit" onClick={onPay} disabled={paying || !canStartPayment || Boolean(error)}>{paying ? "Opening Paystack…" : error ? "Checkout unavailable" : "Pay ₦5,000 registration"}<ArrowRight size={16} /></button>{status === "unpaid" && !canStartPayment && <p className="checkout-error" role="status">MFC has not assigned your promoter ID and referral code yet. Refresh later or contact support.</p>}{error && <p className="checkout-error" role="alert">{error}</p>}</section>}
    {status === "paid" && <section className="account-status"><BadgeCheck size={18} /><span><b>Promoter fee confirmed</b><small>{profile?.commission_eligible ? "Your account is eligible for commissions." : "Your account is active; MFC will confirm commission eligibility based on program rules."}</small></span><button onClick={onRefresh} disabled={refreshing}>{refreshing ? "Refreshing…" : "Sync status"}</button></section>}
    <div className="platform-sync"><span><span className="sync-dot" /> CONNECTED TO MFC API</span><small>{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Waiting for account data"}</small></div>
    <section className="stats-grid" aria-label="MFC promoter dashboard metrics">
      <Metric icon={UsersRound} label="DIRECT REFERRALS" value={count(dashboard?.direct_referrals).toLocaleString()} detail="Promoters referred directly to you" />
      <Metric icon={Network} label="TEAM PROMOTERS" value={count(dashboard?.team_promoters).toLocaleString()} detail="Promoters in your team" />
      <Metric icon={ShoppingBag} label="PAID DIRECT BOOKS" value={count(dashboard?.paid_direct_book_purchases).toLocaleString()} detail={moneyFromKobo(dashboard?.paid_direct_sales_kobo)} />
      <Metric icon={BookOpen} label="PAID TEAM BOOKS" value={count(dashboard?.paid_team_book_purchases).toLocaleString()} detail={moneyFromKobo(dashboard?.paid_team_sales_kobo)} />
    </section>
    <section className="affiliate-row">
      <div className="commission-panel"><div className="panel-heading"><div><span className="panel-eyebrow">PROMOTER PROFILE</span><h2>Your account status</h2></div><BadgeCheck size={21} /></div><div className="profile-data-list"><div><span>Registration fee</span><b>{profile?.fee_status || "Unavailable"}</b></div><div><span>KYC status</span><b>{profile?.kyc_status || "Unavailable"}</b></div><div><span>Commission eligibility</span><b>{profile?.commission_eligible ? "Eligible" : "Not eligible yet"}</b></div><div><span>Referral code</span><b>{profile?.referral_code || "Not assigned"}</b></div></div><button className="activity-link" onClick={() => onSection("Payouts")}>View available balances <ArrowRight size={14} /></button></div>
      <div className="referral-panel"><div className="referral-heading"><span className="referral-icon"><Link2 size={17} /></span></div><span className="panel-eyebrow">YOUR PERSONAL REFERRAL LINK</span><h2>Share good<br />things forward.</h2><p>Families who visit using this link can access the MFC book offer connected to your referral.</p><div className="referral-link-box"><span>{referralLink || "Your referral link appears after MFC assigns a code."}</span>{referralLink && <button type="button" className="referral-copy-button" onClick={onCopy} aria-label={copied ? "Referral link copied" : "Copy referral link"}>{copied ? <Check size={15} /> : <Copy size={15} />}<span>{copied ? "Copied" : "Copy link"}</span></button>}</div><div className={`copy-feedback ${copied ? "visible" : ""} ${copyError ? "error" : ""}`} role={copyError ? "alert" : "status"} aria-live="polite">{copyError || (copied ? "Link copied — ready to share" : "Your unique MFC promoter link")}</div></div>
    </section>
    <section className="insights-grid"><div className="network-analytics"><div className="panel-heading"><div><span className="panel-eyebrow">YOUR COMMUNITY</span><h2>Network snapshot</h2></div><span className="analytics-total">{count(dashboard?.team_promoters).toLocaleString()} team</span></div><p>See the number of promoters currently connected to your MFC network.</p><button className="activity-link" onClick={() => onSection("My network")}>View network <ArrowRight size={14} /></button></div><div className="leaderboard-panel"><div className="panel-heading"><div><span className="panel-eyebrow">PROMOTER RECOGNITION</span><h2>Leaderboard</h2></div><Trophy size={20} /></div><p>Your ranking will appear here when MFC publishes promoter standings.</p><button className="activity-link" onClick={() => onSection("Leaderboard")}>View leaderboard <ArrowRight size={14} /></button></div></section>
    <section className="promoter-callout"><span className="callout-icon"><Gift size={18} /></span><div><b>Share the MFC book with your community</b><p>Use your personal referral link so MFC can associate eligible book purchases with your account.</p></div><button onClick={() => onSection("Resources")}>Open resources <ArrowRight size={14} /></button></section>
  </div>;
}

function Metric({ icon: Icon, label, value, detail }: { icon: ComponentType<{ size?: number }>; label: string; value: string; detail: string }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><i><Icon size={16} /></i></div><strong>{value}</strong><small>{detail}</small></article>;
}

function AccountDetail({ icon: Icon, label, value }: { icon: ComponentType<{ size?: number; strokeWidth?: number }>; label: string; value: string | number }) {
  return <div className="account-detail-row"><span className="account-detail-icon"><Icon size={15} strokeWidth={1.8} /></span><span className="account-detail-copy"><small>{label}</small><b title={String(value)}>{value}</b></span></div>;
}

function BookStore({ referralLink, copied, copyError, onCopy }: { referralLink: string; copied: boolean; copyError: string; onCopy: () => void }) {
  return <div className="store-content"><div className="store-breadcrumb">MFC <span>/</span> The book</div><section className="store-hero"><div className="store-copy"><span className="store-kicker"><span /> A PRACTICAL GUIDE FOR REAL FAMILY LIFE</span><h1>Knowledge for<br />the <em>whole journey.</em></h1><p>From choosing a partner with health in mind to caring for your baby and yourself after birth — find clear, relatable guidance for every chapter of family life.</p><div className="store-price"><strong>₦30,000</strong><small>direct MFC price · one-time purchase</small></div><Link className="store-buy-button" to="/checkout?product=book">Get the book <ArrowRight size={17} /></Link><small className="store-delivery">Referral purchases are ₦25,000 where eligible.</small></div><div className="book-scene"><img className="book-product-image" src={bookProductImage} alt="My Family Companion book and digital editions" /></div></section><section className="store-affiliate-card"><span className="affiliate-gift"><Gift size={20} /></span><div><span className="panel-eyebrow">YOUR REFERRAL LINK</span><h3>Help families find this guide.</h3><p>Share your personal referral link to connect eligible purchases to your MFC profile.</p>{referralLink && <code>{referralLink}</code>}<span className={`copy-feedback ${copied ? "visible" : ""} ${copyError ? "error" : ""}`} role={copyError ? "alert" : "status"} aria-live="polite">{copyError || (copied ? "Link copied — ready to share" : "")}</span></div>{referralLink && <button type="button" onClick={onCopy}>{copied ? "Copied" : "Copy my link"} {copied ? <Check size={15} /> : <Copy size={15} />}</button>}</section><footer className="store-footer">My Family Companion <span>·</span> A clearer start for every family</footer></div>;
}

function NetworkView({ dashboard }: { dashboard: PromoterDashboard | null }) {
  const teamCount = count(dashboard?.team_promoters);
  const directCount = count(dashboard?.direct_referrals);
  return <div className="workspace-content"><div className="workspace-heading"><div><span className="panel-eyebrow">YOUR COMMUNITY</span><h1>My network</h1><p>Live promoter totals from your MFC account.</p></div></div><section className="network-count-grid" aria-label="Promoter network totals"><article><span>Direct referrals</span><strong>{directCount.toLocaleString()}</strong><small>Promoters you referred</small></article><article><span>Team promoters</span><strong>{teamCount.toLocaleString()}</strong><small>Promoters recorded across your team</small></article></section><p className="network-note"><BadgeCheck size={15} /> MFC currently provides network totals only. Individual promoter details are not available in this dashboard.</p></div>;
}

function UnavailableView({ icon: Icon, title, detail }: { icon: ComponentType<{ size?: number }>; title: string; detail: string }) {
  return <div className="workspace-content"><div className="workspace-heading"><div><span className="panel-eyebrow">PROMOTER RECOGNITION</span><h1>Leaderboard</h1><p>Track how your MFC community is growing.</p></div></div><section className="platform-state compact"><Icon size={24} /><h2>{title}</h2><p>{detail}</p></section></div>;
}

function PayoutsView({ commissionKobo, bonusKobo }: { commissionKobo: number | null; bonusKobo: number | null }) {
  return <div className="workspace-content"><div className="workspace-heading"><div><span className="panel-eyebrow">MFC ACCOUNT BALANCES</span><h1>Earnings & balances</h1><p>Current commission and bonus balances returned by MFC.</p></div></div><div className="payout-summary live-payout-summary"><div><span>COMMISSION BALANCE</span><b>{commissionKobo === null ? "—" : moneyFromKobo(commissionKobo)}</b><small>From your live promoter dashboard</small></div><div><span>BONUS BALANCE</span><b>{bonusKobo === null ? "—" : moneyFromKobo(bonusKobo)}</b><small>From your live promoter dashboard</small></div></div><section className="platform-state compact"><Wallet size={22} /><h2>Need payout details?</h2><p>MFC does not provide transaction history or withdrawal actions in this dashboard yet. Contact support for a statement or payout guidance.</p><a className="activity-link" href="mailto:contact@mycompanion.org">Email MFC support <ArrowRight size={14} /></a></section></div>;
}

function ResourcesView() {
  return <div className="workspace-content"><div className="workspace-heading"><div><span className="panel-eyebrow">PROMOTER TOOLKIT</span><h1>Resources to help you share MFC</h1><p>Official pages and practical guidance for introducing the book.</p></div></div><section className="resource-feature"><div className="resource-feature-art"><img src={bookProductImage} alt="My Family Companion book and digital editions" /></div><div><span className="panel-eyebrow">THE MFC FAMILY GUIDE</span><h2>Start with the official book page.</h2><p>Review the book, current price and purchase options before sharing it with a family.</p><Link className="share-button" to="/dashboard/book">View book details <ArrowRight size={15} /></Link></div></section><div className="resource-grid"><article className="resource-card"><span className="resource-icon green"><BookOpen size={19} /></span><span className="panel-eyebrow">BOOK OVERVIEW</span><h3>Explore the family guide</h3><p>Families can review the book, price and purchase options on the MFC home page.</p><Link to="/">Open MFC home <ArrowRight size={14} /></Link></article><article className="resource-card"><span className="resource-icon peach"><Link2 size={19} /></span><span className="panel-eyebrow">YOUR REFERRAL</span><h3>Share your promoter link</h3><p>Your personal referral link is available in Overview. Eligible purchases can be associated with your account.</p><Link to="/dashboard/overview">Open Overview <ArrowRight size={14} /></Link></article><article className="resource-card"><span className="resource-icon lilac"><CircleHelp size={19} /></span><span className="panel-eyebrow">MFC SUPPORT</span><h3>Need help with your account?</h3><p>Contact the MFC team for registration, verification or promoter profile questions.</p><a href="mailto:contact@mycompanion.org">Email MFC support <ArrowRight size={14} /></a></article></div><div className="resource-tip"><BadgeCheck size={17} /><span><b>Share with care.</b> Describe the book accurately and avoid medical promises or income guarantees.</span></div></div>;
}
