// ══════════════════════════════════════════════
// SCROLL POSITION ON RELOAD
// ══════════════════════════════════════════════
// Saves scroll position for restoration on reload. The actual restore runs
// separately in the inline script at the end of index.html's <body> (before
// this deferred file even loads). Key/threshold must match that script.
const RELOAD_SCROLL_KEY = "reloadScrollY";

const saveScrollPosition = () => {
  try {
    sessionStorage.setItem(RELOAD_SCROLL_KEY, String(window.scrollY));
  } catch (err) {
    // locked-down/private-browsing context — restoration won't persist
  }
};

let scrollSaveTimer = null;
window.addEventListener(
  "scroll",
  () => {
    clearTimeout(scrollSaveTimer);
    scrollSaveTimer = setTimeout(saveScrollPosition, 150);
  },
  { passive: true }
);
window.addEventListener("pagehide", saveScrollPosition);

// ══════════════════════════════════════════════
// SMOOTH SCROLL (nav-link clicks only)
// ══════════════════════════════════════════════
// CSS scroll-behavior stays "auto" globally; smooth scroll is requested
// per-call here so it only applies to user-initiated nav clicks.
const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const smoothScrollTo = (target) => {
  if (!target) return;
  target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
};

// ══════════════════════════════════════════════
// DARK MODE TOGGLE
// ══════════════════════════════════════════════
(function initTheme() {
  const html = document.documentElement;
  const saved = localStorage.getItem("theme");
  // Default is always light unless explicitly saved as dark
  const theme = saved === "dark" ? "dark" : "light";

  html.dataset.theme = theme;

  const updateIcons = (t) => {
    document.querySelectorAll(".theme-icon").forEach(icon => {
      icon.classList.remove("fa-moon", "fa-sun");
      icon.classList.add(t === "dark" ? "fa-sun" : "fa-moon");
    });
  };

  updateIcons(theme);

  document.addEventListener("DOMContentLoaded", () => {
    updateIcons(html.dataset.theme);

    document.querySelectorAll(".theme-toggle").forEach(btn => {
      btn.addEventListener("click", () => {
        const next = html.dataset.theme === "dark" ? "light" : "dark";

        // Spin all icons, swap icon midway through spin
        document.querySelectorAll(".theme-icon").forEach(icon => {
          icon.classList.remove("is-spinning");
          // Force reflow to restart animation
          void icon.offsetWidth;
          icon.classList.add("is-spinning");

          // Swap icon class at midpoint (40% of 320ms ≈ 128ms)
          setTimeout(() => {
            icon.classList.remove("fa-moon", "fa-sun");
            icon.classList.add(next === "dark" ? "fa-sun" : "fa-moon");
          }, 128);

          icon.addEventListener("animationend", () => {
            icon.classList.remove("is-spinning");
          }, { once: true });
        });

        html.classList.add("theme-transitioning");
        html.dataset.theme = next;
        localStorage.setItem("theme", next);

        setTimeout(() => html.classList.remove("theme-transitioning"), 320);
      });
    });
  });
})();



// FULL-SCREEN MENU OVERLAY
// Scrolling is blocked by intercepting wheel/touch input, not by changing
// the page's layout (position:fixed) — that kept hiding the native
// scrollbar and causing a rendering glitch, and needed a compensation hack
// to avoid a layout jump. This way the scrollbar is never touched at all.
function preventScroll(e) {
  e.preventDefault();
}

function openMenuOverlay() {
  const overlay = document.getElementById("menu-overlay");
  const toggle = document.getElementById("menu-toggle");
  const label = toggle?.querySelector(".menu-toggle-label");
  if (!overlay || !toggle) return;

  document.addEventListener("wheel", preventScroll, { passive: false });
  document.addEventListener("touchmove", preventScroll, { passive: false });

  overlay.classList.add("open");
  overlay.setAttribute("aria-hidden", "false");
  toggle.setAttribute("aria-expanded", "true");
  if (label) label.textContent = "Close";

  overlay.querySelector(".menu-overlay-row")?.focus();
}

function closeMenuOverlay() {
  const overlay = document.getElementById("menu-overlay");
  const toggle = document.getElementById("menu-toggle");
  const label = toggle?.querySelector(".menu-toggle-label");
  if (!overlay || !toggle || !overlay.classList.contains("open")) return;

  overlay.classList.remove("open");
  overlay.setAttribute("aria-hidden", "true");
  toggle.setAttribute("aria-expanded", "false");
  if (label) label.textContent = "Menu";

  document.removeEventListener("wheel", preventScroll);
  document.removeEventListener("touchmove", preventScroll);
}

function toggleMenuOverlay() {
  const overlay = document.getElementById("menu-overlay");
  if (!overlay) return;
  overlay.classList.contains("open") ? closeMenuOverlay() : openMenuOverlay();
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("menu-toggle")?.addEventListener("click", toggleMenuOverlay);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenuOverlay();
  });
});

// VIEW FULL IMAGE (modal overlay) — with left/right navigation
function viewFullImage(button) {
  const projectImg = button
    .closest(".details-container")
    ?.querySelector(".project-img");

  if (!projectImg) return;

  // Pause the carousel this button belongs to
  const carouselInner = button.closest("[data-carousel]");
  if (carouselInner) carouselInner.dispatchEvent(new CustomEvent("modal:open"));

  // Collect all images in the same carousel
  const allImgs = carouselInner
    ? Array.from(carouselInner.querySelectorAll(".project-img"))
    : [projectImg];

  let currentIndex = allImgs.indexOf(projectImg);
  if (currentIndex === -1) currentIndex = 0;

  // Create overlay
  const overlay = document.createElement("div");
  overlay.classList.add("image-overlay");
  document.body.appendChild(overlay);

  // Prevent background scroll
  document.body.style.overflow = "hidden";

  // Create full image container
  const fullImageContainer = document.createElement("div");
  fullImageContainer.classList.add("full-image-container");
  overlay.appendChild(fullImageContainer);

  // Create full image
  const fullImage = document.createElement("img");
  fullImage.src = allImgs[currentIndex].getAttribute("data-full-image") || allImgs[currentIndex].src;
  fullImageContainer.appendChild(fullImage);

  // Create close button
  const closeButton = document.createElement("span");
  closeButton.classList.add("close-button");
  closeButton.innerHTML = "&times;";
  fullImageContainer.appendChild(closeButton);

  // Create nav arrows (only if multiple images)
  if (allImgs.length > 1) {
    const arrowLeft = document.createElement("button");
    arrowLeft.classList.add("modal-nav-arrow", "modal-nav-left");
    arrowLeft.innerHTML = "&#8249;";
    arrowLeft.setAttribute("aria-label", "Previous image");
    fullImageContainer.appendChild(arrowLeft);

    const arrowRight = document.createElement("button");
    arrowRight.classList.add("modal-nav-arrow", "modal-nav-right");
    arrowRight.innerHTML = "&#8250;";
    arrowRight.setAttribute("aria-label", "Next image");
    fullImageContainer.appendChild(arrowRight);

    // Image counter
    const counter = document.createElement("span");
    counter.classList.add("modal-img-counter");
    counter.textContent = `${currentIndex + 1} / ${allImgs.length}`;
    fullImageContainer.appendChild(counter);

    const updateImage = (index) => {
      currentIndex = ((index % allImgs.length) + allImgs.length) % allImgs.length;
      fullImage.style.opacity = "0";
      fullImage.style.transform = "scale(0.97)";
      setTimeout(() => {
        fullImage.src = allImgs[currentIndex].getAttribute("data-full-image") || allImgs[currentIndex].src;
        fullImage.style.opacity = "1";
        fullImage.style.transform = "scale(1)";
        counter.textContent = `${currentIndex + 1} / ${allImgs.length}`;
      }, 150);
    };

    fullImage.style.transition = "opacity 150ms ease, transform 150ms ease";

    arrowLeft.addEventListener("click", (e) => {
      e.stopPropagation();
      updateImage(currentIndex - 1);
    });

    arrowRight.addEventListener("click", (e) => {
      e.stopPropagation();
      updateImage(currentIndex + 1);
    });
  }

  // Close functionality
  const close = () => {
    overlay.style.animation = "overlayFadeOut 220ms ease forwards";
    fullImageContainer.style.animation = "imageHide 200ms cubic-bezier(0.4, 0, 1, 1) forwards";

    document.removeEventListener("keydown", keyHandler);
    setTimeout(() => {
      document.body.style.overflow = "";
      overlay.remove();
      if (carouselInner) carouselInner.dispatchEvent(new CustomEvent("modal:close"));
    }, 220);
  };

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay || event.target === closeButton) close();
  });

  const keyHandler = (e) => {
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft"  && allImgs.length > 1) document.querySelector(".modal-nav-left")?.click();
    if (e.key === "ArrowRight" && allImgs.length > 1) document.querySelector(".modal-nav-right")?.click();
  };
  document.addEventListener("keydown", keyHandler);
}

// Opens the certificate image in the same full-screen overlay modal
function openCertImage(src) {
  const overlay = document.createElement("div");
  overlay.classList.add("image-overlay");
  overlay.style.animation = "overlayFadeIn 220ms ease forwards";
  document.body.appendChild(overlay);
  document.body.style.overflow = "hidden";

  const fullImageContainer = document.createElement("div");
  fullImageContainer.classList.add("full-image-container");
  overlay.appendChild(fullImageContainer);

  const fullImage = document.createElement("img");
  fullImage.src = src;
  fullImage.style.animation = "imageReveal 300ms cubic-bezier(0.2, 0.8, 0.2, 1) 60ms both";
  fullImageContainer.appendChild(fullImage);

  const closeButton = document.createElement("span");
  closeButton.innerHTML = "&times;";
  closeButton.classList.add("close-modal-btn");
  overlay.appendChild(closeButton);

  function close() {
    overlay.style.animation = "overlayFadeIn 180ms ease reverse forwards";
    setTimeout(() => {
      document.body.removeChild(overlay);
      document.body.style.overflow = "";
    }, 180);
  }

  closeButton.addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); }, { once: true });
}
document.addEventListener("DOMContentLoaded", () => {
  // ScrollReveal
  if (typeof ScrollReveal !== "undefined") {
    const sr = ScrollReveal({
      origin: "bottom",
      distance: "60px",
      duration: 500,
      delay: 80,
      reset: false,
    });

    sr.reveal(".section__text__p1, .title", { interval: 100 });

    // About Me: photo slides in from the left; headline and intro paragraph
    // fade up from below, one after another. Slower duration + a gentle
    // ease-out curve than the site's other reveals, for a softer glide.
    const smoothEase = "cubic-bezier(0.25, 0.46, 0.45, 0.94)";
    sr.reveal(".about-photo-column", {
      origin: "left",
      distance: "60px",
      duration: 1000,
      easing: smoothEase,
    });
    sr.reveal(".about-headline, .about-details-container > .text-container", {
      distance: "30px",
      duration: 900,
      interval: 180,
      easing: smoothEase,
    });

    // About Me: reveal the callout as it scrolls in
    sr.reveal(".about-callout", { distance: "30px" });

    // Expertise / Education accordion rows — reveal each list's header once,
    // then stagger the rows in underneath it
    sr.reveal(".accordion-list-header", { distance: "20px" });
    sr.reveal(".accordion-row", {
      interval: 80,
      distance: "30px",
      easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      viewFactor: 0.15,
    });
  }

  // Education / Career Path — true letter-by-letter reveal, left to right,
  // in the same spirit as the Expertise accordion's left-to-right entrance
  // but at the character level. Plain IntersectionObserver + CSS, not
  // ScrollReveal, so it works even where the ScrollReveal CDN is blocked.
  //
  // Scoped to the SHORT text only (labels, badge, career-path items) —
  // the degree title and university subtitle are long prose lines that
  // used to account for ~85% of the letter count on their own, and letter-
  // by-letter doesn't read any better on a full sentence than a plain
  // fade does. Splitting only the short, punchy text keeps the effect
  // where it actually looks good while cutting ~171 simultaneously
  // animating elements down to ~76 (measured) — the single biggest lever
  // on the scroll-stutter this was causing. The title/subtitle instead get
  // a plain CSS fade-up, driven by the same .in-view trigger below.
  (function setupEduCareerLetterReveal() {
    const cols = document.querySelectorAll(".about-edu-career-col");
    if (!cols.length) return;

    // Splits each direct text node under el into per-letter spans, leaving
    // any existing child elements (e.g. the "01" number badge in a
    // career-path item) untouched. Real space characters are kept as plain
    // text nodes (not wrapped) so normal word-wrapping across lines still
    // works exactly as before. The original sentence is set as an
    // aria-label so screen readers hear the real text, not fragments —
    // each letter span is aria-hidden.
    const splitIntoLetters = (el, startIndex) => {
      let i = startIndex;
      if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", el.textContent);
      Array.from(el.childNodes).forEach((node) => {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        for (const ch of node.textContent) {
          if (ch === " ") {
            frag.appendChild(document.createTextNode(" "));
          } else {
            const span = document.createElement("span");
            span.className = "letter-reveal-char";
            span.setAttribute("aria-hidden", "true");
            span.style.setProperty("--i", i++);
            span.textContent = ch;
            frag.appendChild(span);
          }
        }
        el.replaceChild(frag, node);
      });
      return i;
    };

    cols.forEach((col) => {
      let i = 0;
      // Label + badge (Education column) or label + each career-path list
      // item (Career Path column) — whichever are present. Title/subtitle
      // are deliberately excluded — see comment above.
      const targets = col.querySelectorAll(
        ".about-edu-career-label, .about-edu-badge, .about-edu-career-list li"
      );
      targets.forEach((el) => { i = splitIntoLetters(el, i); });
    });

    const reveal = (col) => {
      // will-change is applied just before the transition starts (not left
      // on permanently, which would waste GPU memory on ~76 elements for
      // no reason once they've settled) and removed again as each letter
      // finishes transitioning.
      const chars = col.querySelectorAll(".letter-reveal-char");
      chars.forEach((el) => {
        el.style.willChange = "opacity, transform";
        el.addEventListener(
          "transitionend",
          () => { el.style.willChange = "auto"; },
          { once: true }
        );
      });
      col.classList.add("in-view");
    };

    if (!("IntersectionObserver" in window)) {
      cols.forEach(reveal);
      return;
    }

    const colObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    cols.forEach((col) => colObserver.observe(col));
  })();

  // Grid cell reveal: fades + slides each cell in left-to-right (row by
  // row, in DOM/reading order) once its grid scrolls into view. Kept as a
  // plain IntersectionObserver (not ScrollReveal) so no inline styles land
  // on the cells and conflict with their own hover lift — see the CSS
  // comment on .skill-cell / .principle-card for why. Shared by the Skills
  // grid and the Principles grid.
  //
  // perCard: true watches each cell individually instead of the wrapper,
  // so a multi-row grid reveals row by row as the user actually scrolls to
  // each row, rather than every cell triggering together the moment the
  // wrapper is barely 10% visible (which left later rows already "revealed"
  // — fully settled with no animation — long before they're ever seen).
  const revealGridCells = (wrapSelector, cellSelector, { perCard = false } = {}) => {
    const wrap = document.querySelector(wrapSelector);
    const cells = document.querySelectorAll(cellSelector);
    if (!wrap || !cells.length) return;

    cells.forEach((cell, i) => cell.style.setProperty("--i", i));

    if (!("IntersectionObserver" in window)) {
      wrap.classList.add("in-view");
      cells.forEach((cell) => cell.classList.add("in-view"));
      return;
    }

    if (perCard) {
      const cardObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15 }
      );
      cells.forEach((cell) => cardObserver.observe(cell));
      return;
    }

    const gridObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            wrap.classList.add("in-view");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    gridObserver.observe(wrap);
  };

  revealGridCells(".skills-grid-wrap", ".skill-cell");
  revealGridCells(".principles-grid-wrap", ".principle-card");
  revealGridCells(".projects-grid", ".project-card", { perCard: true });
  revealGridCells(".cert-cards-row", ".cert-card");

  // Mini-carousel for project cards with multiple screenshots (e.g. IoT Beacon)
  document.querySelectorAll("[data-mini-carousel]").forEach((carousel) => {
    const track = carousel.querySelector(".mini-carousel-track");
    const slides = Array.from(track?.children || []);
    const prevBtn = carousel.querySelector(".mini-carousel-prev");
    const nextBtn = carousel.querySelector(".mini-carousel-next");
    const dotsWrap = carousel.querySelector(".mini-carousel-dots");
    if (!track || slides.length < 2) return;

    let current = 0;

    track.style.width = `${slides.length * 100}%`;
    slides.forEach((slide) => { slide.style.width = `${100 / slides.length}%`; });

    slides.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.className = "mini-carousel-dot" + (i === 0 ? " active" : "");
      dot.setAttribute("aria-label", `Show screenshot ${i + 1}`);
      dot.addEventListener("click", () => goTo(i));
      dotsWrap?.appendChild(dot);
    });

    function goTo(index) {
      current = ((index % slides.length) + slides.length) % slides.length;
      track.style.transform = `translateX(-${current * (100 / slides.length)}%)`;
      dotsWrap?.querySelectorAll(".mini-carousel-dot").forEach((dot, i) => {
        dot.classList.toggle("active", i === current);
      });
    }

    prevBtn?.addEventListener("click", () => goTo(current - 1));
    nextBtn?.addEventListener("click", () => goTo(current + 1));
  });

  // "YOU ARE HERE" tracking on scroll, inside the menu overlay
  const sections = document.querySelectorAll("section");
  const menuLinks = document.querySelectorAll(".menu-overlay-row[data-menu-link]");
  const allMenuLinks = document.querySelectorAll("[data-menu-link]");

  let manualTargetId = null;

  const setActive = (id) => {
    menuLinks.forEach((link) => {
      link.classList.toggle("is-current", link.getAttribute("href") === `#${id}`);
    });
  };

  // Nav link click: smooth-scroll to section, update "you are here", close menu
  allMenuLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      manualTargetId = link.getAttribute("href").replace("#", "");
      const targetSection = document.getElementById(manualTargetId);
      if (targetSection) {
        e.preventDefault();
        closeMenuOverlay();
        smoothScrollTo(targetSection);
      }
      setActive(manualTargetId);
    });
  });

  // "Send a Message" in the menu footer: same mailto behavior as the email
  // link in the Contact section, not a scroll-to-section link — so it's
  // left out of allMenuLinks and just closes the overlay, letting the
  // mailto: href open the user's email client natively.
  const menuSendMessage = document.getElementById("menu-send-message");
  if (menuSendMessage) {
    menuSendMessage.addEventListener("click", () => {
      closeMenuOverlay();
    });
  }

  // Scroll-position based (more reliable than IntersectionObserver for tall sections)
  const sectionList = Array.from(sections);

  const updateActiveFromScroll = () => {
    if (manualTargetId) return;

    const navHeight = parseInt(getComputedStyle(document.documentElement)
      .getPropertyValue('--nav-height')) || 100;

    // Find the section whose top edge is closest to (but not below) the
    // trigger point — 30% down from the top of the viewport.
    const triggerY = window.scrollY + navHeight + window.innerHeight * 0.15;

    let active = sectionList[0];
    for (const section of sectionList) {
      if (section.offsetTop <= triggerY) {
        active = section;
      }
    }
    if (active) setActive(active.id);
  };

  window.addEventListener("scroll", updateActiveFromScroll, { passive: true });

  // Also keep a minimal IntersectionObserver to handle the manualTargetId
  // (nav click) case — clears the lock once we reach the clicked section
  const observer = new IntersectionObserver(
    (entries) => {
      if (!manualTargetId) return;
      const reachedTarget = entries.some(
        (e) => e.isIntersecting && e.target.id === manualTargetId
      );
      if (reachedTarget) {
        setActive(manualTargetId);
        manualTargetId = null;
      }
    },
    { threshold: 0, rootMargin: "-10% 0px -85% 0px" }
  );

  sections.forEach((section) => observer.observe(section));

  // Run once on load to set correct initial state
  updateActiveFromScroll();

  // Trust the URL hash only on a fresh arrival (e.g. yoursite.com/#projects),
  // not on a reload where a saved position was already restored above —
  // otherwise a stale hash would override the correct "you are here" state.
  const currentHash = window.location.hash.replace("#", "");
  if (currentHash && !window.__scrollWasRestored) {
    setActive(currentHash);
  }
});

// ══════════════════════════════════════════════
// CAROUSEL — auto-play + arrows + dots
// ══════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
  const SLIDE_INTERVAL = 3500;
  const GAP_PX        = 24;   // matches CSS gap: 1.5rem at 16px base

  document.querySelectorAll("[data-carousel]").forEach((carousel) => {
    const viewport    = carousel.querySelector(".carousel-viewport");
    const track       = carousel.querySelector(".carousel-track");
    const dotsWrap    = carousel.querySelector(".carousel-dots");
    const btnLeft     = carousel.querySelector(".carousel-arrow-left");
    const btnRight    = carousel.querySelector(".carousel-arrow-right");
    if (!viewport || !track) return;

    // Per-carousel interval override via data-interval attribute
    const slideInterval = parseInt(carousel.dataset.interval) || SLIDE_INTERVAL;

    const slides = Array.from(track.querySelectorAll(".carousel-slide"));
    const total  = slides.length;
    let current  = 0;
    let timer    = null;

    // How many slides fit in the viewport at this breakpoint
    function visibleCount() {
      const w = window.innerWidth;
      if (w <= 600)  return 1;
      if (w <= 1200) return 2;
      return 3;
    }

    // Compute exact pixel width for one slide based on viewport width
    function computeSlideWidth() {
      const vis       = visibleCount();
      const vpWidth   = viewport.offsetWidth;
      const totalGaps = GAP_PX * (vis - 1);
      return (vpWidth - totalGaps) / vis;
    }

    // Apply slide width to every slide via inline style
    function applySlideWidths() {
      const sw = computeSlideWidth();
      slides.forEach(s => { s.style.width = sw + "px"; s.style.flex = "0 0 " + sw + "px"; });
      return sw;
    }

    // Build dots based on reachable positions (total - visibleCount + 1)
    // Called on init and on resize so dot count stays correct
    function buildDots() {
      dotsWrap.innerHTML = "";
      const maxStep = Math.max(0, total - visibleCount());
      const dotCount = maxStep + 1;
      for (let i = 0; i < dotCount; i++) {
        const dot = document.createElement("button");
        dot.className = "carousel-dot" + (i === current ? " active" : "");
        dot.setAttribute("aria-label", "Slide " + (i + 1));
        dot.addEventListener("click", () => { goTo(i); resetTimer(); });
        dotsWrap.appendChild(dot);
      }
    }
    // Show/hide arrows — only when more slides exist than visible
    function updateArrows() {
      const show = total > visibleCount();
      if (btnLeft)  btnLeft.style.display  = show ? "flex" : "none";
      if (btnRight) btnRight.style.display = show ? "flex" : "none";
    }

    // View / Description buttons stay visually in place while the images slide.
    // Each button box is shifted by the opposite amount of the track, with the
    // same duration and easing, so on screen it does not move. When the slide
    // settles, the shift is cleared and every button is bound to its new card.
    const btnBoxes = Array.from(track.querySelectorAll(".btn-container"));
    const BTN_EASE = "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)";
    let settledOffset = 0;
    let settleTimer = null;

    function snapButtons(offset) {
      clearTimeout(settleTimer);
      settledOffset = offset;
      carousel.classList.remove("is-sliding");
      btnBoxes.forEach((b) => { b.style.transition = "none"; b.style.transform = ""; });
      void track.offsetWidth;                       // flush, then restore CSS transition
      btnBoxes.forEach((b) => { b.style.transition = ""; });
    }

    function holdButtons(offset) {
      clearTimeout(settleTimer);
      carousel.classList.add("is-sliding");         // blocks clicks mid-slide
      const shift = offset - settledOffset;
      btnBoxes.forEach((b) => {
        b.style.transition = BTN_EASE;
        b.style.transform = "translateX(" + shift + "px)";
      });
      settleTimer = setTimeout(() => snapButtons(offset), 650);
    }

    function goTo(index, instant) {
      const vis     = visibleCount();
      const maxStep = Math.max(0, total - vis);

      // Clamp index and wrap
      current = Math.min(Math.max(((index % total) + total) % total, 0), maxStep);

      const sw     = applySlideWidths();
      const offset = current * (sw + GAP_PX);
      if (instant) snapButtons(offset); else holdButtons(offset);
      track.style.transform = "translateX(-" + offset + "px)";

      // Update active dot — re-query live since buildDots may have rebuilt them
      Array.from(dotsWrap.querySelectorAll(".carousel-dot"))
        .forEach((d, i) => d.classList.toggle("active", i === current));
      updateArrows();
    }

    function next() {
      const maxStep = Math.max(0, total - visibleCount());
      goTo(current >= maxStep ? 0 : current + 1);
    }

    function prev() {
      const maxStep = Math.max(0, total - visibleCount());
      goTo(current <= 0 ? maxStep : current - 1);
    }

    const reduceMotion = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function startTimer() {
      clearInterval(timer);           // never stack intervals
      if (reduceMotion) return;       // respect reduced-motion preference
      timer = setInterval(next, slideInterval);
    }
    function stopTimer()  { clearInterval(timer); timer = null; }
    function resetTimer() { stopTimer(); startTimer(); }

    // Arrow clicks
    if (btnLeft)  btnLeft.addEventListener("click",  () => { prev(); resetTimer(); });
    if (btnRight) btnRight.addEventListener("click", () => { next(); resetTimer(); });

    // Pause on hover — but not if a modal has paused us
    let modalPaused = false;

    carousel.addEventListener("mouseenter", () => { if (!modalPaused) stopTimer(); });
    carousel.addEventListener("mouseleave", () => { if (!modalPaused) startTimer(); });

    // Pause when an image or description modal opens from this carousel
    carousel.addEventListener("modal:open",  () => { modalPaused = true;  stopTimer(); });
    carousel.addEventListener("modal:close", () => { modalPaused = false; startTimer(); });

    // Init — set widths first, build correct dots, then reveal slides
    applySlideWidths();
    buildDots();
    slides.forEach(s => { s.style.visibility = "visible"; });
    goTo(0, true);
    startTimer();

    // Recalculate after all assets load (fonts/images can shift layout)
    window.addEventListener("load", () => goTo(current, true));

    // Recalculate on window resize (debounced) — rebuild dots too
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        buildDots();
        goTo(current, true);
      }, 120);
    });
  });
});

// ══════════════════════════════════════════════
// SECTION BACKGROUND — interactive particle network
// ══════════════════════════════════════════════
function initNetworkBackground(hero, canvas, density = 1) {
  if (!hero || !canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const NODE_RGB = "147, 197, 253";
  const LINE_RGB = "96, 165, 250";

  let w = 0, h = 0;
  let linkDist = 130;
  let mouseDist = 170;
  const nodes = [];
  const mouse = { x: 0, y: 0, active: false };

  let running = false;
  let inView = true;
  let rafId = 0;
  let last = 0;

  const rand = (a, b) => a + Math.random() * (b - a);

  function makeNode() {
    const angle = Math.random() * Math.PI * 2;
    const speed = rand(0.12, 0.35);   // px per frame at 60fps
    return {
      x: rand(0, w),
      y: rand(0, h),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: rand(1, 2),
    };
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width));
    h = Math.max(1, Math.round(rect.height));

    const dpr = Math.min(window.devicePixelRatio || 1, 2);   // cap for cost
    canvas.width  = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const small = w < 768;
    linkDist  = small ? 100 : 130;
    mouseDist = small ? 130 : 170;

    // Fewer dots on phones and tablets
    const target = Math.round(
      Math.min(small ? 45 : 90, Math.max(28, (w * h) / (small ? 22000 : 16000))) * density
    );
    while (nodes.length > target) nodes.pop();
    while (nodes.length < target) nodes.push(makeNode());

    // Keep existing dots inside the new bounds
    nodes.forEach((n) => {
      if (n.x > w) n.x = rand(0, w);
      if (n.y > h) n.y = rand(0, h);
    });

    if (reduceMotion) draw();
  }

  function step(dt) {
    const push = 110;   // cursor push radius
    for (const n of nodes) {
      if (mouse.active) {
        const dx = n.x - mouse.x;
        const dy = n.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < push * push && d2 > 1) {
          const d = Math.sqrt(d2);
          const f = (1 - d / push) * 0.6 * dt;
          n.x += (dx / d) * f;
          n.y += (dy / d) * f;
        }
      }

      n.x += n.vx * dt;
      n.y += n.vy * dt;

      if (n.x < -10) n.x = w + 10; else if (n.x > w + 10) n.x = -10;
      if (n.y < -10) n.y = h + 10; else if (n.y > h + 10) n.y = -10;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;

    // Lines between nearby dots
    const ld2 = linkDist * linkDist;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < ld2) {
          const alpha = (1 - Math.sqrt(d2) / linkDist) * 0.35;
          ctx.strokeStyle = "rgba(" + LINE_RGB + "," + alpha.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // Lines from the cursor to nearby dots
    if (mouse.active) {
      const md2 = mouseDist * mouseDist;
      for (const n of nodes) {
        const dx = n.x - mouse.x;
        const dy = n.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < md2) {
          const alpha = (1 - Math.sqrt(d2) / mouseDist) * 0.55;
          ctx.strokeStyle = "rgba(" + NODE_RGB + "," + alpha.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }

    // Dots, drawn as one batched path
    ctx.fillStyle = "rgba(" + NODE_RGB + ", 0.85)";
    ctx.beginPath();
    for (const n of nodes) {
      ctx.moveTo(n.x + n.r, n.y);
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(2.5, (now - last) / 16.667 || 1);
    last = now;
    step(dt);
    draw();
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduceMotion) return;
    running = true;
    last = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  function update() {
    if (inView && !document.hidden) start(); else stop();
  }

  // Cursor glow + mouse position (skipped for reduced motion)
  if (!reduceMotion) {
    let glowQueued = false;
    const updateGlow = () => {
      glowQueued = false;
      hero.style.setProperty("--gx", mouse.x + "px");
      hero.style.setProperty("--gy", mouse.y + "px");
      hero.classList.add("is-hovering");
    };

    hero.addEventListener("pointermove", (e) => {
      const rect = hero.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
      if (!glowQueued) {
        glowQueued = true;
        requestAnimationFrame(updateGlow);
      }
    }, { passive: true });

    const leave = () => {
      mouse.active = false;
      hero.classList.remove("is-hovering");
    };
    hero.addEventListener("pointerleave", leave);
    hero.addEventListener("pointercancel", leave);
  }

  // Pause when the hero is off-screen or the tab is hidden
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      update();
    }).observe(hero);
  }
  document.addEventListener("visibilitychange", update);

  // Keep the canvas sized to the hero
  if ("ResizeObserver" in window) {
    let resizeTimer;
    new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 100);
    }).observe(hero);
  } else {
    window.addEventListener("resize", resize);
  }

  resize();
  draw();
  update();
}

document.addEventListener("DOMContentLoaded", () => {
  initNetworkBackground(
    document.getElementById("profile"),
    document.getElementById("hero-canvas"),
    1
  );
  initNetworkBackground(
    document.getElementById("contact"),
    document.getElementById("contact-canvas"),
    0.7
  );
});
// ══════════════════════════════════════════════
// EXPERTISE / EDUCATION — ACCORDION ROWS
// Hover-to-expand on devices with a mouse, tap-to-toggle on touch.
// Only one row stays open at a time within each list. Height is measured
// in JS (rather than relying on a CSS-only grid/fr trick) so the expand/
// collapse transition animates smoothly and consistently across browsers.
// ══════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
  const supportsHover = window.matchMedia
    ? window.matchMedia("(hover: hover) and (pointer: fine)").matches
    : true;

  document.querySelectorAll("[data-accordion]").forEach((list) => {
    const rows = Array.from(list.querySelectorAll("[data-accordion-row]"));
    let closeTimer = null;

    const setHeight = (row, open) => {
      const wrap = row.querySelector(".accordion-panel-wrap");
      const panel = row.querySelector(".accordion-panel");
      if (!wrap || !panel) return;
      wrap.style.maxHeight = open ? panel.scrollHeight + "px" : "0px";
    };

    const closeOthers = (except) => {
      rows.forEach((row) => {
        if (row !== except && row.classList.contains("is-open")) {
          row.classList.remove("is-open");
          setHeight(row, false);
        }
      });
    };

    const openRow = (row) => {
      clearTimeout(closeTimer);
      closeOthers(row);
      row.classList.add("is-open");
      setHeight(row, true);
    };

    const closeRow = (row) => {
      row.classList.remove("is-open");
      setHeight(row, false);
    };

    rows.forEach((row) => {
      if (supportsHover) {
        // Small grace delay before collapsing so quickly moving the
        // cursor across row boundaries doesn't cause a flicker.
        row.addEventListener("mouseenter", () => {
          clearTimeout(closeTimer);
          openRow(row);
        });
        row.addEventListener("mouseleave", () => {
          closeTimer = setTimeout(() => closeRow(row), 120);
        });
        row.addEventListener("focus", () => openRow(row));
        row.addEventListener("blur", () => closeRow(row));
      } else {
        row.addEventListener("click", () => {
          if (row.classList.contains("is-open")) {
            closeRow(row);
          } else {
            openRow(row);
          }
        });
      }

      // Keyboard support (Enter / Space) regardless of pointer type
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (row.classList.contains("is-open")) {
            closeRow(row);
          } else {
            openRow(row);
          }
        }
      });
    });

    // Keep the open row's measured height correct if the viewport is
    // resized (text can reflow to more/fewer lines at different widths).
    window.addEventListener("resize", () => {
      const openRowEl = rows.find((r) => r.classList.contains("is-open"));
      if (openRowEl) setHeight(openRowEl, true);
    });
  });
});

// ══════════════════════════════════════════════
// HERO — WHOLE-LINE RISE + BUTTON/SOCIALS FADE-IN
// Each full line ("Hello, I'm" / name / "Web Developer") rises as one
// block along a diagonal, one line after another, as soon as the page
// loads. The hero buttons fade in (no movement) once the text settles,
// then the LinkedIn/GitHub icons fade in right after the buttons.
// ══════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
  const lines = document.querySelectorAll("#profile .hero-line");
  const heroBtnContainer = document.querySelector("#profile .btn-container");
  const heroSocials = document.querySelector("#profile #socials-container");
  if (lines.length === 0) return;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReducedMotion) {
    // Skip the animation entirely — just make sure everything is visible.
    lines.forEach((line) => line.classList.add("in-view"));
    if (heroBtnContainer) heroBtnContainer.classList.add("in-view");
    if (heroSocials) heroSocials.classList.add("in-view");
    return;
  }

  const LINE_STAGGER_MS = 150; // gap between each line's start
  const LINE_ANIM_MS = 380; // matches the heroLineReveal keyframe duration
  const BTN_GAP_MS = 100; // pause after the last line before buttons fade in
  const SOCIALS_GAP_MS = 150; // pause after the buttons before socials fade in

  lines.forEach((line, index) => {
    line.style.setProperty("--line-delay", `${index * LINE_STAGGER_MS}ms`);
  });

  const textEnd = (lines.length - 1) * LINE_STAGGER_MS + LINE_ANIM_MS;

  if (heroBtnContainer) {
    heroBtnContainer.style.setProperty(
      "--hero-btn-delay",
      `${textEnd + BTN_GAP_MS}ms`
    );
  }
  if (heroSocials) {
    heroSocials.style.setProperty(
      "--hero-socials-delay",
      `${textEnd + BTN_GAP_MS + SOCIALS_GAP_MS}ms`
    );
  }

  // Trigger on the next frame so the browser registers the starting
  // (opacity: 0 / translate) state before switching to "in-view".
  requestAnimationFrame(() => {
    lines.forEach((line) => line.classList.add("in-view"));
    if (heroBtnContainer) heroBtnContainer.classList.add("in-view");
    if (heroSocials) heroSocials.classList.add("in-view");
  });
});

// ══════════════════════════════════════════════
// TITLE LETTER-WAVE REVEAL
// Splits each title into per-letter spans, then reveals them in a
// left-to-right rising wave the first time its row scrolls into view
// (each row triggers independently, once). Shared by the Expertise /
// Education accordion rows and the Process rows.
// ══════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
  const setUpLetterWave = (titleSelector, rowSelector) => {
    const titles = document.querySelectorAll(titleSelector);

    titles.forEach((title) => {
      const text = title.textContent;
      title.textContent = "";
      title.setAttribute("aria-label", text);

      let letterIndex = 0;
      Array.from(text).forEach((char) => {
        if (char === " ") {
          title.appendChild(document.createTextNode(" "));
          return;
        }
        const span = document.createElement("span");
        span.className = "letter";
        span.style.setProperty("--i", letterIndex);
        span.textContent = char;
        span.setAttribute("aria-hidden", "true");
        title.appendChild(span);
        letterIndex += 1;
      });
    });

    const rows = document.querySelectorAll(rowSelector);

    if ("IntersectionObserver" in window) {
      const rowObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.2, rootMargin: "0px 0px -10% 0px" }
      );

      rows.forEach((row) => rowObserver.observe(row));
    } else {
      // No IntersectionObserver support — just show the titles as-is.
      rows.forEach((row) => row.classList.add("in-view"));
    }
  };

  setUpLetterWave(".accordion-title", ".accordion-row");
  setUpLetterWave(".process-title", ".process-row");
});

// Copy-email fallback: mailto: links do nothing if the visitor's browser/OS
// has no default mail app registered, so give them a way to just copy the
// address instead.
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".copy-email-btn").forEach((btn) => {
    const email = btn.dataset.email;
    if (!email) return;

    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(email);
      } catch (err) {
        // Clipboard API unavailable/blocked — fall back to a manual copy.
        const textarea = document.createElement("textarea");
        textarea.value = email;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        try { document.execCommand("copy"); } catch (_) { /* no-op */ }
        document.body.removeChild(textarea);
      }

      const icon = btn.querySelector("i");
      const prevClass = icon ? icon.className : null;
      btn.classList.add("is-copied");
      btn.setAttribute("title", "Copied!");
      if (icon) icon.className = "fa-solid fa-check";

      setTimeout(() => {
        btn.classList.remove("is-copied");
        btn.setAttribute("title", "Copy email address");
        if (icon && prevClass) icon.className = prevClass;
      }, 1500);
    });
  });
});