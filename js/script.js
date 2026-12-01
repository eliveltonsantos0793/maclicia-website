import { WHATSAPP_NUMBER, services, galleryImages, reviews } from "./site-data.js";

const root = document.documentElement;
const themeToggle = document.querySelector(".theme-toggle");
const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");

const savedTheme = localStorage.getItem("maclicia-theme");
if (savedTheme === "dark") root.dataset.theme = "dark";
updateThemeButton();

themeToggle?.addEventListener("click", () => {
  const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
  if (nextTheme === "dark") root.dataset.theme = "dark";
  else delete root.dataset.theme;
  localStorage.setItem("maclicia-theme", nextTheme);
  updateThemeButton();
});

function updateThemeButton() {
  const dark = root.dataset.theme === "dark";
  themeToggle?.setAttribute("aria-label", dark ? "Ativar tema claro" : "Ativar tema escuro");
}

function closeMenu() {
  mainNav?.classList.remove("is-open");
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Abrir menu");
}
menuToggle?.addEventListener("click", () => {
  const open = mainNav.classList.toggle("is-open");
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
});
mainNav?.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
document.addEventListener("click", event => {
  if (mainNav?.classList.contains("is-open") && !mainNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && mainNav?.classList.contains("is-open")) {
    closeMenu();
    menuToggle?.focus();
  }
});

const navLinks = [...document.querySelectorAll(".main-nav a")];
const sections = [...document.querySelectorAll("main section[id]")];
if ("IntersectionObserver" in window) {
  const activeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => {
        const active = link.hash === "#" + entry.target.id;
        link.classList.toggle("is-active", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-32% 0px -58% 0px" });
  sections.forEach(section => activeObserver.observe(section));
}

document.querySelector("#current-year").textContent = new Date().getFullYear();

const filterHost = document.querySelector("#service-filters");
const serviceHost = document.querySelector("#service-list");
const selectionPanel = document.querySelector("#selection-panel");
const selected = new Map();
let activeCategory = "Todos";
const categories = ["Todos", ...new Set(services.map(service => service.category))];
const mobileSelectionBar = document.querySelector("#mobile-selection-bar");

function money(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function renderFilters() {
  filterHost.innerHTML = categories.map(category =>
    `<button class="filter-button ${category === activeCategory ? "is-active" : ""}" type="button" data-category="${category}" aria-pressed="${category === activeCategory}">${category}</button>`
  ).join("");
}
function renderServices() {
  const visible = services.filter(service => activeCategory === "Todos" || service.category === activeCategory);
  serviceHost.innerHTML = visible.map(service => `
    <article class="service-card">
      <div class="service-card-media">
        <img src="${service.image}" alt="Imagem ilustrativa de referência para ${service.name}" width="700" height="440" loading="lazy">
        <span>Imagem ilustrativa</span>
      </div>
      <label class="service-select">
        <input type="checkbox" data-service-id="${service.id}" ${selected.has(service.id) ? "checked" : ""}>
        <span class="checkmark" aria-hidden="true"></span><span class="sr-only">Selecionar ${service.name}</span>
      </label>
      <p class="service-category">${service.category}</p>
      <h3>${service.name}</h3>
      <p class="service-description">${service.description}</p>
      <div class="service-card-bottom"><strong>${money(service.price)}</strong><span>Selecionar serviço</span></div>
    </article>`
  ).join("");
  serviceHost.querySelectorAll("[data-service-id]").forEach(input => {
    input.addEventListener("change", () => {
      if (input.checked) selected.set(input.dataset.serviceId, 1);
      else selected.delete(input.dataset.serviceId);
      renderSelection();
    });
  });
}
function renderSelection() {
  const items = services.filter(service => selected.has(service.id));
  selectionPanel.hidden = items.length === 0;
  mobileSelectionBar.hidden = items.length === 0;
  document.body.classList.toggle("has-selection-bar", items.length > 0);
  if (!items.length) return;

  document.querySelector("#selection-items").innerHTML = items.map(service => {
    const quantity = selected.get(service.id);
    return `<div class="selection-item">
      <div class="selection-item-info"><span>${service.name}</span><small>${money(service.price)} cada</small></div>
      <div class="quantity-control">
        <button type="button" data-qty-action="minus" data-service-id="${service.id}" aria-label="Diminuir quantidade de ${service.name}">−</button>
        <span aria-live="polite">${quantity}</span>
        <button type="button" data-qty-action="plus" data-service-id="${service.id}" aria-label="Aumentar quantidade de ${service.name}">+</button>
        <strong>${money(service.price * quantity)}</strong>
      </div>
    </div>`;
  }).join("");

  document.querySelectorAll("[data-qty-action]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.serviceId;
      const quantity = selected.get(id) || 1;
      if (button.dataset.qtyAction === "plus") selected.set(id, quantity + 1);
      else if (quantity > 1) selected.set(id, quantity - 1);
      else selected.delete(id);
      renderServices();
      renderSelection();
    });
  });

  const total = items.reduce((sum, service) => sum + service.price * selected.get(service.id), 0);
  const count = items.reduce((sum, service) => sum + selected.get(service.id), 0);
  document.querySelector("#selection-total").textContent = money(total);
  document.querySelector("#mobile-selection-count").textContent = `${count} ${count === 1 ? "serviço" : "serviços"}`;
  document.querySelector("#mobile-selection-total").textContent = money(total);

  const date = document.querySelector("#booking-date").value;
  const period = document.querySelector("#booking-period").value;
  const notes = document.querySelector("#booking-notes").value.trim();
  const lines = [
    "Olá! Gostaria de consultar a disponibilidade para os seguintes serviços:",
    ...items.map(service => `• ${selected.get(service.id)}x ${service.name} — ${money(service.price)} cada (subtotal: ${money(service.price * selected.get(service.id))})`),
    `Total estimado: ${money(total)}`,
    date ? `Data desejada: ${date}` : "",
    period ? `Período preferido: ${period}` : "",
    notes ? `Observações: ${notes}` : "",
    "Vim pelo site Maclicia Nail Infinity Beauty."
  ].filter(Boolean);
  document.querySelector("#services-whatsapp").href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}
filterHost.addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderFilters();
  renderServices();
});
document.querySelector("#clear-selection").addEventListener("click", () => {
  selected.clear();
  renderServices();
  renderSelection();
});
["booking-date", "booking-period", "booking-notes"].forEach(id => {
  document.querySelector("#" + id).addEventListener("input", renderSelection);
});
document.querySelector("#show-selection").addEventListener("click", () => {
  selectionPanel.scrollIntoView({ behavior: "smooth", block: "start" });
});
renderFilters();
renderServices();
renderSelection();

const galleryTrack = document.querySelector("#gallery-track");
const galleryFilters = document.querySelector("#gallery-filters");
let activeGalleryCategory = "Todas";
const galleryCategories = ["Todas", ...new Set(galleryImages.map(item => item.category))];
galleryFilters.innerHTML = galleryCategories.map(category => `<button class="filter-button ${category === activeGalleryCategory ? "is-active" : ""}" type="button" data-gallery-category="${category}" aria-pressed="${category === activeGalleryCategory}">${category}</button>`).join("");
galleryFilters.addEventListener("click", event => {
  const button = event.target.closest("[data-gallery-category]");
  if (!button) return;
  activeGalleryCategory = button.dataset.galleryCategory;
  galleryFilters.querySelectorAll("button").forEach(item => {
    const active = item.dataset.galleryCategory === activeGalleryCategory;
    item.classList.toggle("is-active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  galleryTrack.querySelectorAll("[data-gallery-index]").forEach(card => {
    const item = galleryImages[Number(card.dataset.galleryIndex)];
    card.hidden = activeGalleryCategory !== "Todas" && item.category !== activeGalleryCategory;
  });
});
galleryTrack.innerHTML = galleryImages.map((item, index) => `
  <button class="gallery-card" type="button" data-gallery-index="${index}" aria-label="Ampliar imagem: ${item.caption}">
    <img src="${item.src}" alt="${item.alt}" loading="lazy" width="900" height="1000">
    <span>${item.caption}</span>
  </button>`
).join("");

document.querySelectorAll("[data-scroll]").forEach(button => {
  button.addEventListener("click", () => {
    const track = document.getElementById(button.dataset.scroll);
    track?.scrollBy({ left: Number(button.dataset.direction) * track.clientWidth * 0.82, behavior: "smooth" });
  });
});
if (reviews.length) {
  const reviewsTrack = document.querySelector("#reviews-track");
  reviewsTrack.innerHTML = reviews.map(review => `
    <article class="review-card"><p class="review-quote">“${review.text}”</p><strong>${review.author}</strong>${review.detail ? `<span>${review.detail}</span>` : ""}</article>
  `).join("");
} else {
  document.querySelector("#reviews-carousel .carousel-controls")?.remove();
}

const lightbox = document.querySelector("#image-lightbox");
galleryTrack.addEventListener("click", event => {
  const card = event.target.closest("[data-gallery-index]");
  if (!card) return;
  const item = galleryImages[Number(card.dataset.galleryIndex)];
  const image = lightbox.querySelector("img");
  image.src = item.src;
  image.alt = item.alt;
  lightbox.querySelector("p").textContent = item.caption;
  lightbox.showModal();
});
lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", event => {
  if (event.target === lightbox) lightbox.close();
});

const revealElements = document.querySelectorAll(".service-card, .about-image, .about-copy, .differentiator-card, .gallery-card, .contact-panel");
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  revealElements.forEach(element => element.classList.add("reveal"));
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealElements.forEach(element => revealObserver.observe(element));
}
