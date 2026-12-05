import { lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Link,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

const AffiliateExperience = lazy(() => import("./pages/AffiliateExperience"));
const LandingPage = lazy(() => import("./pages/LandingPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const AdvocateAccessPage = lazy(() => import("./pages/AdvocateAccessPage"));

function NotFoundPage() {
  return (
    <main className="not-found-page">
      <p>404 · PAGE NOT FOUND</p>
      <h1>We couldn’t find that page.</h1>
      <Link to="/landing">Return to My Family Companion</Link>
    </main>
  );
}

function AppContent() {
  return (
    <Suspense fallback={<div className="route-loading" role="status" aria-live="polite">Loading My Family Companion…</div>}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/advocate/join" element={<AdvocateAccessPage key="advocate-join" mode="join" />} />
        <Route path="/advocate/login" element={<AdvocateAccessPage key="advocate-login" mode="login" />} />
        <Route path="/advocate/forgot-password" element={<AdvocateAccessPage key="advocate-forgot" mode="forgot" />} />
        <Route path="/auth/reset-password" element={<AdvocateAccessPage key="password-reset" mode="reset" />} />
        <Route path="/dashboard" element={<AffiliateExperience />} />
        <Route path="/dashboard/:section" element={<AffiliateExperience />} />
        <Route path="/companion" element={<Navigate replace to="/dashboard" />} />
        <Route path="/AffiliateExperience" element={<Navigate replace to="/dashboard" />} />
        <Route path="/book" element={<Navigate replace to="/landing#inside" />} />
        <Route path="/blog" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
