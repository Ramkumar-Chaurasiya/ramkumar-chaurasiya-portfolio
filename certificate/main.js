const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");

document.body.classList.add("js-ready");

const revealItems = [...document.querySelectorAll(
  ".status-shell, .credential-section, .meta-section, .google-section, .science-section, .powerbi-section, .learning-certificates, " +
  ".credential-heading > *, .credential-details-card, .meta-heading > *, .meta-credential, " +
  ".google-heading > *, .google-credential, .science-heading > *, .science-credential, " +
  ".learning-certificates-heading > *, .learning-certificate, .course-disclosure, .course-card"
)];
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  revealItems.forEach((item) => item.classList.add("is-visible"));
} else if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -28px 0px" });
  revealItems.forEach((item, index) => {
    item.style.setProperty("--reveal-delay", `${(index % 6) * 65}ms`);
    item.style.setProperty("--sweep-delay", `${(index % 5) * 1.2}s`);
    revealObserver.observe(item);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

document.querySelectorAll(".course-disclosure").forEach((disclosure) => {
  disclosure.addEventListener("toggle", () => {
    if (disclosure.open) {
      disclosure.querySelectorAll(".course-card").forEach((card, index) => {
        card.style.setProperty("--reveal-delay", `${index * 55}ms`);
        card.classList.add("is-visible");
      });
    }
  });
});

if (menuToggle && primaryNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    primaryNav.classList.toggle("is-open", !isOpen);
  });

  primaryNav.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a, button[data-hire-trigger]")) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
      primaryNav.classList.remove("is-open");
    }
  });
}

document.querySelectorAll("[data-open-courses]").forEach((link) => {
  link.addEventListener("click", () => {
    const disclosure = document.getElementById(link.getAttribute("data-open-courses"));
    if (disclosure instanceof HTMLDetailsElement) disclosure.open = true;
  });
});

const hireDialog = document.querySelector("#hire-dialog");
if (hireDialog instanceof HTMLDialogElement) {
  document.querySelectorAll("[data-hire-trigger]").forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      if (typeof hireDialog.showModal !== "function") return;
      event.preventDefault();
      hireDialog.showModal();
    });
  });

  const closeButton = hireDialog.querySelector(".hire-dialog-close");
  closeButton?.addEventListener("click", () => hireDialog.close());
  hireDialog.addEventListener("click", (event) => {
    if (event.target === hireDialog) hireDialog.close();
  });
}