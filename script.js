// Prevent scrollbar flash on refresh (loading lock)
document.documentElement.classList.add("is-loading");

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

/** * UPDATED SCROLLBAR LOGIC:
 * We remove the loading lock when the page is fully loaded,
 * but we also add a 2.5-second failsafe for mobile users on slow networks.
 */
const removeLoadingLock = () => {
  document.documentElement.classList.remove("is-loading");
};

window.addEventListener("load", removeLoadingLock);
setTimeout(removeLoadingLock, 2500); // Failsafe: unlock scroll after 2.5s regardless of asset status


// HAMBURGER MENU (with close anim)
function toggleMenu() {
  const menu = document.querySelector(".menu-links");
  const icon = document.querySelector(".hamburger-icon");
  if (!menu || !icon) return;

  // If menu is opening
  if (!menu.classList.contains("open")) {
    menu.classList.remove("closing");
    menu.classList.add("open");
    icon.classList.add("open");
    return;
  }

  // If menu is closing (play animation)
  menu.classList.add("closing");
  menu.classList.remove("open");
  icon.classList.remove("open");

  // After animation ends, remove closing state
  setTimeout(() => {
    menu.classList.remove("closing");
  }, 260);
}

// Keyboard support for the hamburger button (Enter / Space)
document.addEventListener("DOMContentLoaded", () => {
  const hb = document.querySelector(".hamburger-icon");
  if (!hb) return;
  hb.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleMenu();
    }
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

    // Reveal the whole skills grid as one block so ScrollReveal's inline
    // styles never touch the individual cells' hover transitions
    sr.reveal(".skills-grid-wrap", {
      distance: "40px",
      easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      viewFactor: 0.1,
    });

    // Only reveal About Me cards — carousel project cards excluded
    // to prevent double-animation conflict with carousel transitions
    sr.reveal(".about-containers .details-container", { interval: 150 });
  }


  // Description Modal
  const descOverlay = document.getElementById("descOverlay");
  const descClose = document.getElementById("descClose");
  const descTitle = document.getElementById("descTitle");
  const descText = document.getElementById("descText");

  const openDesc = (title, text, sourceCarousel) => {
    if (!descOverlay || !descTitle || !descText) return;

    descTitle.textContent = title || "Project Description";
    descText.textContent = text || "No description provided.";

    descOverlay.classList.remove("is-closing");
    descOverlay.classList.add("is-open");
    document.body.style.overflow = "hidden";

    // Pause the originating carousel
    if (sourceCarousel) sourceCarousel.dispatchEvent(new CustomEvent("modal:open"));
    descOverlay._sourceCarousel = sourceCarousel || null;
  };

  const closeDesc = () => {
    if (!descOverlay) return;

    descOverlay.classList.remove("is-open");
    descOverlay.classList.add("is-closing");

    setTimeout(() => {
      descOverlay.classList.remove("is-closing");
      descOverlay.style.display = "none";
      // Reset display so is-open flex works next time
      descOverlay.style.display = "";
      document.body.style.overflow = "";

      // Resume the originating carousel
      if (descOverlay._sourceCarousel) {
        descOverlay._sourceCarousel.dispatchEvent(new CustomEvent("modal:close"));
        descOverlay._sourceCarousel = null;
      }
    }, 220);
  };

  window.viewDescription = (btn, text) => {
    const title =
      btn?.closest(".details-container")?.querySelector(".project-title")
        ?.textContent || "Project Description";
    const sourceCarousel = btn?.closest("[data-carousel]") || null;
    openDesc(title, text, sourceCarousel);
  };

  // New recommended way: <button class="project-desc-btn" data-title="" data-description="">
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".project-desc-btn");
    if (!btn) return;

    const title =
      btn.dataset.title ||
      btn.closest(".details-container")?.querySelector(".project-title")
        ?.textContent ||
      "Project Description";

    const text = btn.dataset.description || "";
    const sourceCarousel = btn.closest("[data-carousel]") || null;
    openDesc(title, text, sourceCarousel);
  });

  descClose?.addEventListener("click", closeDesc);
  descOverlay?.addEventListener("click", (e) => {
    if (e.target === descOverlay) closeDesc();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDesc();
  });

  // Active nav underline on scroll
  const sections = document.querySelectorAll("section");
  const navLinksDesktop = document.querySelectorAll(".nav-links a");
  const navLinksMobile = document.querySelectorAll(".menu-links a");
  const navLinks = [...navLinksDesktop, ...navLinksMobile];

  let manualTargetId = null;

  const setActive = (id) => {
    navLinksDesktop.forEach((link) => link.classList.remove("active"));
    navLinksDesktop.forEach((link) => {
      if (link.getAttribute("href") === `#${id}`) link.classList.add("active");
    });
  };

  // Hamburger close helpers
  const menu = document.querySelector(".menu-links");
  const icon = document.querySelector(".hamburger-icon");
  const hamburgerMenu = document.querySelector(".hamburger-menu");

  const closeMenu = () => {
    if (!menu || !icon) return;

    // play close anim if your CSS supports .closing
    if (menu.classList.contains("open")) {
      menu.classList.add("closing");
      menu.classList.remove("open");
      icon.classList.remove("open");

      setTimeout(() => {
        menu.classList.remove("closing");
      }, 260);
    }
  };

  // Click nav links: underline + close hamburger
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      manualTargetId = link.getAttribute("href").replace("#", "");
      setActive(manualTargetId);
      closeMenu();
    });
  });

  // Observe sections for underline update — scroll-position based
  // IntersectionObserver struggles with very tall sections (e.g. Projects)
  // when scrolling back up. Direct scroll position is more reliable.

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

  // Correct underline on hash refresh
  const currentHash = window.location.hash.replace("#", "");
  if (currentHash) setActive(currentHash);

  // Close hamburger when clicking outside
  document.addEventListener("click", (e) => {
    if (!menu || !icon || !hamburgerMenu) return;

    const clickedInside = hamburgerMenu.contains(e.target);

    if (menu.classList.contains("open") && !clickedInside) {
      closeMenu();
    }
  });
});

// ══════════════════════════════════════════════
// CAROUSEL — auto-play + arrows + dots
// Layout: carousel-nav = [arrow][viewport][arrow]
// Slide widths are derived from the viewport's
// actual rendered offsetWidth, so 100% always
// refers to the correct clipping container.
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
// Used by the Home (#profile) and Contact (#contact) sections.
// Dots drift slowly and link to nearby dots. Moving the mouse over
// the section links nearby dots to the cursor, nudges them away, and
// moves a soft glow. Paused when the section is off-screen or the tab
// is hidden; static when the visitor prefers reduced motion.
// `density` scales the dot count (1 = default).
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