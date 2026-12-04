import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUp, Menu, X } from "lucide-react";
import { gsap } from "gsap";
import authorPhoto from "../assets/author2.jpg";
import bookPhoto from "../assets/WhatsApp Image 2025-07-09 at 08.47.50_9462555c.jpg";
import maureenPhoto from "../assets/Maureen.jpg";
import gracePhoto from "../assets/grace.jpg";
import lazPhoto from "../assets/WhatsApp Image 2025-07-25 at 23.15.17_633bbef5.jpg";
import zainabPhoto from "../assets/zinab copy 2.jpg";
import valPhoto from "../assets/val.png";
import peterPhoto from "../assets/1.png";
import paulPhoto from "../assets/prof Paul.jpg";
import mfcLogo from "../assets/logo.jpg";
import "./LandingPage.css";
import "../styles/ProductPolish.css";

const familyPhoto = "https://img.magnific.com/free-photo/low-angle-woman-holding-cute-baby_23-2149531354.jpg";
const familyPhotoCredit = "https://www.freepik.com/free-photo/low-angle-woman-holding-cute-baby_29451356.htm";
const familyPlayPhoto = "https://img.magnific.com/free-photo/family-with-little-daughter-lavender-field-beautiful-woman-cute-baby-playing-meadow-field-family-holiday-summer-day_1157-39031.jpg";
const familyPlayCredit = "https://www.freepik.com/free-photo/family-with-little-daughter-lavender-field-beautiful-woman-cute-baby-playing-meadow-field-family-holiday-summer-day_10062817.htm";

const journey = ["Before pregnancy", "Pregnancy", "Birth & early weeks", "Baby & child", "Postpartum", "Partner support"];
const testimonials = [
  { quote: "Indeed, the book is a life-course companion.", name: "Dr. Laz Ude Eze", role: "TalkHealth9ja", photo: lazPhoto },
  { quote: "My Family Companion – From Singlehood to Parenthood is more than a book — it’s a trusted guide for life’s most important journey — Family.", name: "Dr. Zainab Kwaru", role: "National President, MWAN", photo: zainabPhoto },
  { quote: "One of the best family health materials ever written for everyday people.", name: "Dr. Ifeyinwa Maureen Okeke", role: "MWAN", photo: maureenPhoto },
  { quote: "My Family Companion is simply one of the best, most relatable ‘medically non-medical’ books I’ve ever read. Wow!", name: "Dr. Val Oje", role: "NASCP, FMOH", photo: valPhoto },
  { quote: "…the reader is carried away by a well-tailored narrative…", name: "Prof. Emeritus Peter O. Ebigbo", role: "NACP", photo: peterPhoto },
  { quote: "I love the use of relatable stories that humanize medical topics and keep the reader engaged.", name: "Grace Ihejiamizu-Paul", role: "Opportunity Desk", photo: gracePhoto },
  { quote: "The author demystifies parenting and maternal health with the warmth of lived experience and the clarity of medical expertise.", name: "Prof. Paul C. Odinka", role: "UNN", photo: paulPhoto },
];

function LandingTestimonials() {
  const trackRef = useRef<HTMLDivElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    const group = track?.querySelector<HTMLElement>(".testimonial-marquee-group");
    if (!track || !group || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = () => {
      tweenRef.current?.kill();
      gsap.set(track, { x: 0 });
      const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
      const distance = group.getBoundingClientRect().width + gap;
      tweenRef.current = gsap.to(track, { x: -distance, duration: distance / 32, ease: "none", repeat: -1 });
      if (pausedRef.current) tweenRef.current.pause();
    };

    start();
    const observer = new ResizeObserver(start);
    observer.observe(group);
    return () => {
      observer.disconnect();
      tweenRef.current?.kill();
      tweenRef.current = null;
      gsap.set(track, { clearProps: "transform" });
    };
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) tweenRef.current?.pause();
    else tweenRef.current?.play();
  }, [paused]);

  const pauseForInteraction = () => tweenRef.current?.pause();
  const resumeAfterInteraction = () => { if (!paused) tweenRef.current?.play(); };

  return (
    <section className="landing-testimonials" aria-labelledby="testimonials-title">
      <div className="testimonials-heading">
        <div><span>IN THEIR WORDS</span><h2 id="testimonials-title">A guide that speaks like a person.</h2><p>Readers and health professionals share what stood out to them.</p></div>
        <button className="testimonial-motion-toggle" type="button" onClick={() => setPaused((current) => !current)} aria-controls="testimonial-marquee" aria-pressed={paused}>{paused ? "Resume motion" : "Pause motion"}</button>
      </div>
      <div className="testimonial-marquee-window" role="region" aria-label="Reader and expert testimonials. Scroll horizontally to browse." tabIndex={0} onPointerEnter={pauseForInteraction} onPointerLeave={resumeAfterInteraction} onFocus={pauseForInteraction} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) resumeAfterInteraction(); }}>
        <div className="testimonial-marquee-track" id="testimonial-marquee" ref={trackRef}>
          {[0, 1].map((copy) => (
            <div className="testimonial-marquee-group" key={copy} aria-hidden={copy === 1}>
              {testimonials.map((testimonial) => (
                <figure className="landing-testimonial" key={testimonial.name}>
                  <span className="testimonial-quote-mark" aria-hidden="true">“</span>
                  <blockquote>{testimonial.quote}</blockquote>
                  <figcaption><img src={testimonial.photo} alt="" /><span><b>{testimonial.name}</b><small>{testimonial.role}</small></span></figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const [searchParams] = useSearchParams();
  const referralId = searchParams.get("ref")?.trim() || "";
  const bookPrice = referralId ? "₦25,000" : "₦30,000";
  const bookCheckout = referralId ? `/checkout?product=book&ref=${encodeURIComponent(referralId)}` : "/checkout?product=book";
  const advocateJoin = referralId ? `/checkout?product=promoter&ref=${encodeURIComponent(referralId)}` : "/checkout?product=promoter";
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const update = () => setShowBackToTop(window.scrollY > 420);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>(".mfc-landing main > section, .landing-header, .landing-footer");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="mfc-landing">
      <header className="landing-header">
        <a className="landing-brand" href="#top" aria-label="My Family Companion home">
          <img className="landing-mark-image" src={mfcLogo} alt="MFC" />
          <span><b>My Family Companion</b><small>FAMILY HEALTH, MADE HUMAN</small></span>
        </a>
        <button className="landing-menu-toggle" type="button" aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileMenuOpen} aria-controls="landing-nav" onClick={() => setMobileMenuOpen((open) => !open)}>
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav id="landing-nav" className={`landing-nav${mobileMenuOpen ? " is-open" : ""}`} aria-label="Main navigation">
          <a href="#story" onClick={() => setMobileMenuOpen(false)}>Our story</a>
          <a href="#inside" onClick={() => setMobileMenuOpen(false)}>Inside the book</a>
          <Link className="landing-nav-cta" to={bookCheckout} onClick={() => setMobileMenuOpen(false)}>Get the book <span aria-hidden="true">↗</span></Link>
        </nav>
      </header>

      <main id="top">
        <section className="landing-hero">
          <div className="hero-copy">
            {referralId && <div className="referral-welcome"><span className="referral-welcome-icon" aria-hidden="true">✦</span><span><b>An MFC advocate invited you</b><small>Explore clear, compassionate guidance for the family journey—and better conversations about health.</small><em>Your invited price: {bookPrice} for the book</em></span></div>}
            <div className="landing-kicker"><span /> A practical companion for the family journey</div>
            <h1>Good health guidance should reach families <em>before the hard moment.</em></h1>
            <p className="hero-lede">My Family Companion brings clear, compassionate health education to the conversations families have before pregnancy, through birth, and while raising a child.</p>
            <div className="hero-actions">
              <Link className="button-primary" to={bookCheckout}>Buy the book <span aria-hidden="true">→</span></Link>
              <Link className="button-advocate" to={advocateJoin}>Become an MFC advocate <span aria-hidden="true">↗</span></Link>
            </div>
            <p className="hero-note">Book {bookPrice}{referralId ? " through this advocate link" : " direct from MFC"} <i>·</i> Advocate registration ₦5,000 <i>·</i> Separate purchases</p>
          </div>
          <div className="hero-visual" aria-label="Dr. OVO and the My Family Companion book">
            <div className="hero-image-wash" />
            <img className="hero-author" src={authorPhoto} alt="Dr. OVO, creator of My Family Companion" />
            <div className="hero-book-card"><img src={bookPhoto} alt="My Family Companion book editions" /><span><small>THE PRACTICAL GUIDE</small><b>For the questions<br />families carry home</b></span></div>
            <div className="hero-caption"><span className="caption-rule" /><span><b>DR. OVO</b><small>Doctor · Author · Advocate</small></span></div>
          </div>
        </section>

        <section className="choice-section" aria-label="Choose how to take part">
          <div className="choice-intro"><span>START HERE</span><h2>What brings you to MFC?</h2></div>
          <article className="choice-card choice-book">
            <img className="choice-image" src={bookPhoto} alt="My Family Companion book editions" loading="lazy" />
            <div><span className="choice-number">01 / FOR YOUR FAMILY</span><h3>Bring the guide home.</h3><p>One book for the questions that come before, during and after pregnancy—made to support better conversations with your care team.</p></div>
            <div className="choice-bottom"><b>{bookPrice} <small>{referralId ? "advocate referral price" : "direct MFC price"}</small></b><Link to={bookCheckout}>Buy the book <span aria-hidden="true">→</span></Link></div>
          </article>
          <article className="choice-card choice-advocate">
            <img className="choice-image" src={familyPlayPhoto} alt="Parents spending a relaxed moment with their young child" loading="lazy" />
            <div><span className="choice-number">02 / FOR YOUR COMMUNITY</span><h3>Help another family find it.</h3><p>Join the MFC Health Advocate community for program access, product training and approved resources to share the book.</p></div>
            <div className="choice-bottom"><b>₦5,000 <small>one-time registration</small></b><Link to={advocateJoin}>Become an advocate <span aria-hidden="true">→</span></Link></div>
            <small className="choice-footnote">Registration is separate from buying the book. Program terms are shown before payment.</small><a className="choice-photo-credit" href={familyPlayCredit} target="_blank" rel="noreferrer">Photo by Freepik</a>
          </article>
        </section>

        <section className="story-section" id="story">
          <div className="story-label"><span>WHY THIS WORK EXISTS</span><i /></div>
          <div className="story-content"><blockquote>“I survived.<br />My sister didn’t.”</blockquote><figure className="story-family-photo"><img src={familyPhoto} alt="A mother holding her young child close" loading="lazy" /><figcaption>For the moments families share <a href={familyPhotoCredit} target="_blank" rel="noreferrer">Designed by Freepik</a></figcaption></figure><div><p className="story-lead">That loss shaped Dr. OVO’s resolve to make useful health knowledge easier for families to reach.</p><p>My Family Companion turns that purpose into a practical guide: clear information, real family questions and support for knowing when to speak with a qualified health professional.</p><div className="story-signoff"><b>DR. OVO</b><span>Founder, My Family Companion</span></div></div></div>
        </section>

        <LandingTestimonials />

        <section className="inside-section" id="inside">
          <div className="inside-heading"><span>ONE FAMILY JOURNEY</span><h2>From the first question to the early years.</h2><p>The book follows the moments families move through, with practical guidance for each stage.</p></div>
          <div className="journey-strip">{journey.map((step, index) => <div className="journey-step" key={step}><span>0{index + 1}</span><b>{step}</b></div>)}</div>
          <p className="care-note">MFC shares educational information and does not replace diagnosis, treatment or advice from your clinician.</p>
        </section>

        <section className="closing-cta">
          <div><span>MAKE THE NEXT STEP YOURS</span><h2>Start with the guide. Share it when you’re ready.</h2></div>
          <div className="closing-actions"><Link className="button-light" to={bookCheckout}>Buy the book · {bookPrice} <span aria-hidden="true">→</span></Link><Link className="closing-secondary" to={advocateJoin}>Join as an advocate · ₦5,000</Link></div>
        </section>
      </main>
      <footer className="landing-footer"><div className="footer-main"><a className="landing-brand" href="#top"><img className="landing-mark-image" src={mfcLogo} alt="MFC" /><span><b>My Family Companion</b><small>FAMILY HEALTH, MADE HUMAN</small></span></a><p>Clear, compassionate family health education for the questions that matter at every stage.</p></div><div className="footer-links"><div><b>Explore</b><a href="#story">Our story</a><a href="#inside">Inside the book</a></div><div><b>Get started</b><Link to={bookCheckout}>Get the book</Link><Link to={advocateJoin}>Become an advocate</Link></div><div><b>Support</b><a href="mailto:contact@mycompanion.org">Contact MFC</a><Link to="/advocate/login">Advocate sign in</Link></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} My Family Companion</span><span>Educational information does not replace care from a qualified clinician.</span></div></footer>
      <button className={`landing-back-top${showBackToTop ? " is-visible" : ""}`} type="button" aria-label="Back to top" title="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><ArrowUp size={19} strokeWidth={2.2} /></button>
    </div>
  );
}
