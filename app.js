const STORAGE_KEY = "qaytar-listings-v1";
const sampleListings = [
  {id:1,type:"lost",title:"Чёрный кошелёк",category:"Аксессуары",city:"Алматы, возле метро Байконур",date:"2026-11-28",description:"Небольшой чёрный кошелёк. Внутри были банковские карты на моё имя.",contact:"Напишите автору объявления",createdAt:1},
  {id:2,type:"found",title:"Связка ключей с брелоком",category:"Другое",city:"Алматы, парк 28 гвардейцев-панфиловцев",date:"2026-11-29",description:"Нашёл связку из трёх ключей на дорожке у входа в парк.",contact:"Напишите автору объявления",createdAt:2},
  {id:3,type:"lost",title:"Белые беспроводные наушники",category:"Электроника",city:"Астана, автобус №12",date:"2026-11-27",description:"Белые наушники в небольшом футляре. Возможно, оставил в автобусе.",contact:"Напишите автору объявления",createdAt:3}
];

const grid = document.querySelector("#listing-grid");
const emptyState = document.querySelector("#empty-state");
const formDialog = document.querySelector("#listing-dialog");
const detailDialog = document.querySelector("#detail-dialog");
const form = document.querySelector("#listing-form");
let selectedType = "all";
let listings = loadListings();

function loadListings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : sampleListings;
  } catch (error) {
    console.error("Не удалось загрузить объявления:", error);
    return sampleListings;
  }
}

function saveListings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(listings));
    return true;
  } catch (error) {
    console.error("Не удалось сохранить объявления:", error);
    return false;
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function formatDate(value) {
  if (!value) return "Дата не указана";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "Дата не указана" :
    new Intl.DateTimeFormat("ru-RU", {day:"numeric", month:"short"}).format(date);
}

function getFilteredListings() {
  const search = document.querySelector("#search").value.trim().toLowerCase();
  const category = document.querySelector("#category-filter").value;
  const city = document.querySelector("#city-filter").value.trim().toLowerCase();
  return listings.filter((item) => {
    const matchesType = selectedType === "all" || item.type === selectedType;
    const searchable = `${item.title} ${item.description} ${item.city}`.toLowerCase();
    return matchesType && searchable.includes(search) &&
      (!category || item.category === category) &&
      item.city.toLowerCase().includes(city);
  }).sort((a,b) => b.createdAt - a.createdAt);
}

function renderListings() {
  const filtered = getFilteredListings();
  document.querySelector("#total-count").textContent = listings.length;
  emptyState.hidden = filtered.length > 0;
  grid.innerHTML = filtered.map((item) => `
    <article class="listing-card">
      <div class="card-top">
        <span class="type-pill ${item.type === "found" ? "found" : ""}">${item.type === "lost" ? "ПОТЕРЯНО" : "НАЙДЕНО"}</span>
        <span class="category-label">${escapeHTML(item.category)}</span>
      </div>
      <h3>${escapeHTML(item.title)}</h3>
      <p class="description">${escapeHTML(item.description)}</p>
      <div class="card-meta"><span>📍 ${escapeHTML(item.city)}</span><span>${formatDate(item.date)}</span></div>
      <button class="card-link" data-details="${item.id}">Подробнее ↗</button>
    </article>`).join("");
}

function openForm() {
  form.reset();
  document.querySelector("#form-error").textContent = "";
  formDialog.showModal();
}
document.querySelector("#open-form").addEventListener("click", openForm);
document.querySelector("#hero-post").addEventListener("click", openForm);
document.querySelector("#close-form").addEventListener("click", () => formDialog.close());
document.querySelector("#detail-close").addEventListener("click", () => detailDialog.close());

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    selectedType = button.dataset.type;
    document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab === button));
    renderListings();
  });
});
["#search", "#category-filter", "#city-filter"].forEach((selector) => {
  document.querySelector(selector).addEventListener("input", renderListings);
});

grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-details]");
  if (!button) return;
  const item = listings.find((listing) => listing.id === Number(button.dataset.details));
  if (!item) return;
  document.querySelector("#detail-content").innerHTML = `
    <span class="type-pill ${item.type === "found" ? "found" : ""}">${item.type === "lost" ? "ПОТЕРЯНО" : "НАЙДЕНО"}</span>
    <h2>${escapeHTML(item.title)}</h2>
    <p>${escapeHTML(item.description)}</p>
    <p><strong>Категория:</strong> ${escapeHTML(item.category)}<br><strong>Место:</strong> ${escapeHTML(item.city)}<br><strong>Дата:</strong> ${formatDate(item.date)}</p>
    <p class="detail-contact"><strong>Контакт:</strong><br>${escapeHTML(item.contact)}</p>`;
  detailDialog.showModal();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const item = Object.fromEntries(data.entries());
  const error = document.querySelector("#form-error");
  if (!item.title.trim() || !item.category || !item.city.trim() || !item.date ||
      !item.description.trim() || !item.contact.trim()) {
    error.textContent = "Заполните все поля, чтобы опубликовать объявление.";
    return;
  }
  if (item.title.trim().length < 3 || item.description.trim().length < 10) {
    error.textContent = "Название должно быть не короче 3 символов, описание — 10 символов.";
    return;
  }
  item.id = Date.now();
  item.createdAt = Date.now();
  item.title = item.title.trim();
  item.city = item.city.trim();
  item.description = item.description.trim();
  item.contact = item.contact.trim();
  listings.push(item);
  if (!saveListings()) {
    listings.pop();
    error.textContent = "Не удалось сохранить объявление. Проверьте настройки браузера.";
    return;
  }
  formDialog.close();
  renderListings();
  document.querySelector("#listings").scrollIntoView({behavior:"smooth"});
});

renderListings();
