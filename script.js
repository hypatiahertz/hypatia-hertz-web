document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";
  const hasScrollTrigger = typeof window.ScrollTrigger !== "undefined";
  const hasLenis = typeof window.Lenis !== "undefined";

  if (hasGSAP && hasScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  // =========================================================================
  // 1. LENIS SMOOTH SCROLL (Darkroom Engineering) + GSAP SYNC
  // =========================================================================
  let lenis = null;
  if (hasLenis && !prefersReducedMotion) {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    if (hasGSAP && hasScrollTrigger) {
      lenis.on("scroll", window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  // =========================================================================
  // 2. HEADER SCROLL STATE & MOBILE MENU
  // =========================================================================
  const siteNav = document.getElementById("site-nav");
  const mobileToggle = document.getElementById("mobile-toggle");

  const updateNavScroll = () => {
    if (!siteNav) return;
    siteNav.classList.toggle("is-scrolled", window.scrollY > 36);
  };
  updateNavScroll();
  window.addEventListener("scroll", updateNavScroll, { passive: true });

  const closeMobileMenu = () => {
    if (!mobileToggle || !siteNav) return;
    mobileToggle.classList.remove("is-active");
    siteNav.classList.remove("menu-open");
    mobileToggle.setAttribute("aria-expanded", "false");
  };

  if (mobileToggle && siteNav) {
    mobileToggle.addEventListener("click", () => {
      const isOpen = mobileToggle.classList.toggle("is-active");
      siteNav.classList.toggle("menu-open", isOpen);
      mobileToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Smooth anchor navigation via Lenis
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();
      closeMobileMenu();

      if (lenis) {
        lenis.scrollTo(target, { offset: href === "#top" ? 0 : -64 });
      } else {
        target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    });
  });

  // =========================================================================
  // 3. GSAP EDITORIAL REVEALS & PORTRAIT PARALLAX
  // =========================================================================
  if (hasGSAP && !prefersReducedMotion) {
    const { gsap } = window;

    // Hero entrance choreography
    const heroTl = gsap.timeline({ defaults: { ease: "power4.out" } });
    heroTl
      .from(".hero-topbar .mono-meta", { y: -12, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.05)
      .from(".hero-title .title-line", { yPercent: 108, duration: 1.15, stagger: 0.12 }, 0.1)
      .from(".hero-statement", { y: 18, opacity: 0, duration: 0.9 }, 0.42)
      .from(".hero-index", { y: 20, opacity: 0, duration: 0.9 }, 0.48);

    // Subtle portrait depth on scroll (desktop)
    if (hasScrollTrigger && window.innerWidth > 768) {
      gsap.to(".hero-img", {
        yPercent: 10,
        scale: 1.09,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Editorial section block reveals
      gsap.utils.toArray(".reveal-block").forEach((block) => {
        gsap.from(block, {
          y: 28,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: block,
            start: "top 86%",
            once: true,
          },
        });
      });
    }
  }

  // =========================================================================
  // 4. GENERATIVE ATMOSPHERE CANVAS (Hero subtle organic harmonic waves)
  // =========================================================================
  const atmoCanvas = document.getElementById("atmosphere-canvas");
  if (atmoCanvas && !prefersReducedMotion) {
    const ctx = atmoCanvas.getContext("2d");
    let width = 0;
    let height = 0;
    let rafId = null;
    let isHeroVisible = true;
    let t = 0;

    const resizeAtmo = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = atmoCanvas.clientWidth;
      height = atmoCanvas.clientHeight;
      atmoCanvas.width = Math.floor(width * dpr);
      atmoCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeAtmo();
    window.addEventListener("resize", resizeAtmo, { passive: true });

    const drawAtmo = () => {
      if (!isHeroVisible) {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, width, height);
      t += 0.0045;

      const lines = 7;
      for (let i = 0; i < lines; i++) {
        ctx.beginPath();
        const baseY = height * (0.28 + i * 0.085);
        const amp = 14 + i * 4.5;
        const freq = 0.0022 + i * 0.00035;
        ctx.strokeStyle =
          i === 3
            ? "rgba(201, 168, 76, 0.22)"
            : `rgba(242, 238, 230, ${0.045 + (i % 3) * 0.015})`;
        ctx.lineWidth = i === 3 ? 1 : 0.75;

        for (let x = 0; x <= width; x += 18) {
          const y =
            baseY +
            Math.sin(x * freq + t + i * 0.7) * amp +
            Math.cos(x * freq * 0.45 - t * 0.7) * (amp * 0.45);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      rafId = requestAnimationFrame(drawAtmo);
    };

    const heroObserver = new IntersectionObserver(
      (entries) => {
        isHeroVisible = entries[0].isIntersecting;
        if (isHeroVisible && !rafId) {
          rafId = requestAnimationFrame(drawAtmo);
        }
      },
      { threshold: 0.02 }
    );
    heroObserver.observe(atmoCanvas);
  }

  // =========================================================================
  // 5. GENERATIVE HARMONIC FREQUENCY RING (Bio section acoustic art)
  // =========================================================================
  const freqCanvas = document.getElementById("frequency-canvas");
  if (freqCanvas) {
    const fCtx = freqCanvas.getContext("2d");
    let fRafId = null;
    let isFreqVisible = false;
    let phase = 0;
    let pointerInfluence = 0;

    freqCanvas.addEventListener(
      "mousemove",
      (e) => {
        const rect = freqCanvas.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        pointerInfluence = nx * 1.4;
      },
      { passive: true }
    );
    freqCanvas.addEventListener("mouseleave", () => {
      pointerInfluence = 0;
    });

    const renderFrequency = () => {
      const size = freqCanvas.width;
      const cx = size / 2;
      const cy = size / 2;
      fCtx.clearRect(0, 0, size, size);

      // Subtle crosshair axes
      fCtx.strokeStyle = "rgba(242, 238, 230, 0.06)";
      fCtx.lineWidth = 1;
      fCtx.beginPath();
      fCtx.moveTo(cx, 24);
      fCtx.lineTo(cx, size - 24);
      fCtx.moveTo(24, cy);
      fCtx.lineTo(size - 24, cy);
      fCtx.stroke();

      // Concentric harmonic interference rings
      const rings = 9;
      for (let r = 0; r < rings; r++) {
        const baseRadius = 46 + r * 20;
        const isGold = r === 4 || r === 7;
        fCtx.beginPath();
        fCtx.strokeStyle = isGold
          ? "rgba(201, 168, 76, 0.55)"
          : `rgba(242, 238, 230, ${0.12 + r * 0.022})`;
        fCtx.lineWidth = isGold ? 1.25 : 0.85;

        const steps = 160;
        for (let s = 0; s <= steps; s++) {
          const angle = (s / steps) * Math.PI * 2;
          const harmonic =
            Math.sin(angle * (3 + (r % 3)) + phase * (0.8 + r * 0.08) + pointerInfluence) *
              (6 + r * 1.1) +
            Math.cos(angle * 5 - phase * 0.55) * 3.5;
          const rad = baseRadius + harmonic;
          const x = cx + Math.cos(angle) * rad;
          const y = cy + Math.sin(angle) * rad;
          if (s === 0) fCtx.moveTo(x, y);
          else fCtx.lineTo(x, y);
        }
        fCtx.closePath();
        fCtx.stroke();
      }

      if (!prefersReducedMotion && isFreqVisible) {
        phase += 0.011;
        fRafId = requestAnimationFrame(renderFrequency);
      } else {
        fRafId = null;
      }
    };

    // Draw initial frame immediately (important for prefers-reduced-motion)
    renderFrequency();

    if (!prefersReducedMotion) {
      const freqObserver = new IntersectionObserver(
        (entries) => {
          isFreqVisible = entries[0].isIntersecting;
          if (isFreqVisible && !fRafId) {
            fRafId = requestAnimationFrame(renderFrequency);
          }
        },
        { threshold: 0.05 }
      );
      freqObserver.observe(freqCanvas);
    }
  }

  // =========================================================================
  // 6. DISCOGRAPHY CAROUSEL
  // =========================================================================
  const slides = Array.from(document.querySelectorAll(".release-slide"));
  const dots = Array.from(document.querySelectorAll(".carousel-dot"));
  const prevBtn = document.getElementById("carousel-prev");
  const nextBtn = document.getElementById("carousel-next");
  const counterEl = document.getElementById("carousel-counter");
  const carouselEl = document.getElementById("release-carousel");
  let currentSlide = 0;

  const pad2 = (n) => String(n).padStart(2, "0");

  const showSlide = (index) => {
    if (index < 0 || index >= slides.length || index === currentSlide) return;
    const prevSlide = slides[currentSlide];
    const nextSlide = slides[index];

    prevSlide.classList.remove("active");
    nextSlide.classList.add("active");

    if (hasGSAP && !prefersReducedMotion) {
      window.gsap.fromTo(
        nextSlide,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" }
      );
    } else {
      nextSlide.style.opacity = "1";
    }

    dots.forEach((dot, i) => {
      const isActive = i === index;
      dot.classList.toggle("active", isActive);
      dot.setAttribute("aria-selected", String(isActive));
    });

    if (counterEl) {
      counterEl.textContent = `${pad2(index + 1)} / ${pad2(slides.length)}`;
    }
    currentSlide = index;
  };

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      showSlide(currentSlide === 0 ? slides.length - 1 : currentSlide - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      showSlide(currentSlide === slides.length - 1 ? 0 : currentSlide + 1);
    });
  }

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const idx = parseInt(dot.dataset.dot, 10);
      if (!Number.isNaN(idx)) showSlide(idx);
    });
  });

  // Touch swipe on mobile
  if (carouselEl && slides.length > 1) {
    let startX = 0;
    let startY = 0;
    carouselEl.addEventListener(
      "touchstart",
      (e) => {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      },
      { passive: true }
    );
    carouselEl.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) showSlide(currentSlide === slides.length - 1 ? 0 : currentSlide + 1);
          else showSlide(currentSlide === 0 ? slides.length - 1 : currentSlide - 1);
        }
      },
      { passive: true }
    );
  }

  // =========================================================================
  // 7. TR / EN LANGUAGE SWITCHER (with localStorage persistence)
  // =========================================================================
  const langBtns = document.querySelectorAll(".lang-switcher .lang-btn");
  const langTexts = document.querySelectorAll(".lang-text");

  function applyLanguage(selectedLang) {
    if (selectedLang !== "tr" && selectedLang !== "en") return;

    langBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === selectedLang);
    });

    langTexts.forEach((el) => {
      if (el.dataset[selectedLang]) {
        el.innerHTML = el.dataset[selectedLang];
      }
    });

    const phAttr = selectedLang === "tr" ? "data-tr-placeholder" : "data-en-placeholder";
    document.querySelectorAll(`[${phAttr}]`).forEach((input) => {
      input.placeholder = input.getAttribute(phAttr);
    });

    document.documentElement.lang = selectedLang;
    try {
      localStorage.setItem("hypatia-lang", selectedLang);
    } catch (_) {
      // Ignore storage errors
    }
  }

  langBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyLanguage(btn.dataset.lang);
    });
  });

  try {
    const savedLang = localStorage.getItem("hypatia-lang");
    if (savedLang === "tr" || savedLang === "en") {
      applyLanguage(savedLang);
    }
  } catch (_) {
    // Ignore storage errors
  }

  // =========================================================================
  // 8. SUBSCRIPTION MODAL (FormSubmit.co)
  // =========================================================================
  const notifyModal = document.getElementById("notify-modal");
  const btnOpen = document.getElementById("btn-notify-open");
  const btnClose = document.getElementById("notify-modal-close");
  const backdrop = document.getElementById("notify-modal-backdrop");
  const notifyForm = document.getElementById("notify-form");
  const notifyEmail = document.getElementById("notify-email");
  const notifySuccess = document.getElementById("notify-success");
  const notifyError = document.getElementById("notify-error");

  const getCurrentLang = () =>
    document.querySelector(".lang-switcher .lang-btn.active")?.dataset.lang || "en";

  function openModal() {
    if (!notifyModal) return;
    const lang = getCurrentLang();
    if (notifyForm) {
      notifyForm.style.display = "";
      const submitBtn = notifyForm.querySelector(".notify-submit");
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = lang === "tr" ? "Abone Ol" : "Subscribe";
      }
    }
    if (notifyEmail) {
      notifyEmail.value = "";
      const ph = notifyEmail.getAttribute(lang === "tr" ? "data-tr-placeholder" : "data-en-placeholder");
      if (ph) notifyEmail.placeholder = ph;
    }
    if (notifySuccess) notifySuccess.style.display = "none";
    if (notifyError) notifyError.style.display = "none";

    notifyModal.classList.add("active");
    notifyModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (lenis) lenis.stop();
    setTimeout(() => notifyEmail && notifyEmail.focus(), 250);
  }

  function closeModal() {
    if (!notifyModal) return;
    notifyModal.classList.remove("active");
    notifyModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lenis) lenis.start();
  }

  if (btnOpen) btnOpen.addEventListener("click", openModal);
  if (btnClose) btnClose.addEventListener("click", closeModal);
  if (backdrop) backdrop.addEventListener("click", closeModal);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && notifyModal && notifyModal.classList.contains("active")) {
      closeModal();
    }
  });

  if (notifyForm) {
    notifyForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = notifyEmail.value.trim();
      if (!email) return;

      const submitBtn = notifyForm.querySelector(".notify-submit");
      submitBtn.disabled = true;
      submitBtn.textContent = "...";
      notifyError.style.display = "none";

      try {
        const response = await fetch("https://formsubmit.co/ajax/info@hypatiahertz.com", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email,
            _subject: "New Subscriber - Hypatia Hertz",
          }),
        });

        if (response.ok) {
          notifyForm.style.display = "none";
          notifySuccess.style.display = "flex";
          setTimeout(() => {
            if (notifyModal.classList.contains("active")) closeModal();
          }, 3000);
        } else {
          throw new Error("Submission failed");
        }
      } catch (_) {
        notifyError.style.display = "block";
        submitBtn.disabled = false;
        submitBtn.textContent = getCurrentLang() === "tr" ? "Abone Ol" : "Subscribe";
      }
    });
  }

  // =========================================================================
  // 9. DYNAMIC COPYRIGHT YEAR
  // =========================================================================
  const copyrightYear = document.getElementById("copyright-year");
  if (copyrightYear) {
    copyrightYear.textContent = String(new Date().getFullYear());
  }
});
