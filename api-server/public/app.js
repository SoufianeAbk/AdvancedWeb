// Front-end van de bibliotheek: spreekt alle API's van de gateway aan met fetch.

const state = {
  token: localStorage.getItem("token"),
  user: JSON.parse(localStorage.getItem("user") ?? "null"),
  books: [],
  reviews: [],
  mails: [],
  keys: [],
};

const $ = (selector) => document.querySelector(selector);

// ---------- Hulpfuncties ----------

// Voorkomt dat data uit de API als HTML wordt uitgevoerd.
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString("nl-BE") : "-";
}

function stars(rating) {
  return "★".repeat(rating) + "☆".repeat(5 - rating);
}

// Toont de velden van één item in het detailvenster.
function showDetail(title, fields) {
  $("#detail-title").textContent = title;
  $("#detail-fields").innerHTML = Object.entries(fields)
    .map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(value)}</dd>`)
    .join("");
  $("#detail").showModal();
}

function readForm(form) {
  return Object.fromEntries(new FormData(form));
}

// Lege velden worden undefined zodat de API een duidelijke validatiefout teruggeeft.
function toNumber(value) {
  return value === "" || value === undefined ? undefined : Number(value);
}

function notify(message, type = "success") {
  const toast = $("#toast");
  toast.textContent = message;
  toast.className = type;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.add("hidden"), 5000);
}

function showResponse(method, path, status, data) {
  $("#response-line").textContent = `${method} /api${path} → ${status || "geen verbinding"}`;
  $("#response-body").textContent = data === null ? "(geen inhoud)" : JSON.stringify(data, null, 2);
}

// Bouwt een leesbare foutmelding op, inclusief de validatiedetails van de API.
function errorMessage(status, data) {
  const message = data?.error ?? `Onverwachte fout (status ${status})`;
  const details = Array.isArray(data?.details)
    ? data.details.map((detail) => `${detail.field}: ${detail.message}`).join(" · ")
    : "";
  return details ? `${message} – ${details}` : message;
}

// Doet een call naar de API Gateway, toont het resultaat en gooit een fout bij een foutstatus.
async function api(method, path, body) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (state.token) headers.Authorization = `Bearer ${state.token}`;

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    showResponse(method, path, 0, { error: "De server is niet bereikbaar" });
    throw new Error("De server is niet bereikbaar");
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  showResponse(method, path, response.status, data);

  // Een 401 met een token betekent dat de token verlopen of ongeldig is.
  if (response.status === 401 && state.token) setSession(null);
  if (!response.ok) throw new Error(errorMessage(response.status, data));
  return data;
}

// Voert een actie uit en toont het resultaat of de fout als melding.
async function run(action, successMessage) {
  try {
    await action();
    if (successMessage) notify(successMessage);
  } catch (error) {
    notify(error.message, "error");
  }
}

// Zet een formulier in de modus "nieuw" (zonder waarden) of "wijzigen" (met waarden).
function setEditing(form, values) {
  form.reset();
  form.elements.id.value = values?.id ?? "";
  for (const [key, value] of Object.entries(values ?? {})) {
    if (form.elements[key]) form.elements[key].value = value;
  }
  form.querySelector(".mode").textContent = values ? "wijzigen" : form.dataset.newLabel;
}

async function fillBookSelects() {
  const books = await api("GET", "/books");
  document.querySelectorAll(".book-select").forEach((select) => {
    const selected = select.value;
    select.innerHTML = books.map((book) => `<option value="${book.id}">${escapeHtml(book.title)}</option>`).join("");
    if (selected) select.value = selected;
  });
}

// ---------- Sessie ----------

function setSession(session) {
  state.token = session?.token ?? null;
  state.user = session?.user ?? null;
  if (session) {
    localStorage.setItem("token", session.token);
    localStorage.setItem("user", JSON.stringify(session.user));
  } else {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }
  renderSession();
}

function renderSession() {
  const { user } = state;
  document.body.classList.toggle("logged-in", Boolean(user));
  document.body.classList.toggle("is-admin", user?.role === "ADMIN");
  $("#session").textContent = user ? `Ingelogd als ${user.name} (${user.role})` : "Niet ingelogd";
}

// ---------- Tabs ----------

const loaders = {
  books: loadBooks,
  reviews: loadReviewsTab,
  mails: loadMailsTab,
  status: loadStatus,
  keys: loadKeys,
  docs: loadDocs,
  account: loadProfile,
};

function showTab(name) {
  document.querySelectorAll("#tabs button").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === name);
  });
  document.querySelectorAll(".tab").forEach((section) => {
    section.classList.toggle("active", section.id === `tab-${name}`);
  });
  run(loaders[name]);
}

$("#tabs").addEventListener("click", (event) => {
  if (event.target.dataset.tab) showTab(event.target.dataset.tab);
});

document.querySelectorAll("[data-reset]").forEach((button) => {
  button.addEventListener("click", () => setEditing($(`#${button.dataset.reset}`), null));
});

// ---------- Boeken ----------

async function loadBooks() {
  const search = $("#search-form").elements.search.value.trim();
  state.books = await api("GET", `/books${search ? `?search=${encodeURIComponent(search)}` : ""}`);
  renderBooks();
}

function renderBooks() {
  const rows = state.books.map((book) => `
    <tr>
      <td><strong>${escapeHtml(book.title)}</strong><br><span class="hint">${escapeHtml(book.description)}</span></td>
      <td>${escapeHtml(book.author)}</td>
      <td>${escapeHtml(book.year)}</td>
      <td>${escapeHtml(book.isbn)}</td>
      <td class="actions">
        <button class="small secondary" data-show-book="${book.id}">Details</button>
        <span class="admin-only">
          <button class="small secondary" data-edit-book="${book.id}">Bewerken</button>
          <button class="small danger" data-delete-book="${book.id}">Verwijderen</button>
        </span>
      </td>
    </tr>`);
  $("#book-list").innerHTML = rows.join("") || `<tr><td colspan="5" class="hint">Geen boeken gevonden.</td></tr>`;
}

$("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  run(loadBooks);
});

// Haalt één boek opnieuw op, zodat het detailvenster de actuele gegevens toont.
async function openBook(id) {
  const book = await api("GET", `/books/${id}`);
  showDetail(book.title, {
    Auteur: book.author,
    Jaar: book.year,
    ISBN: book.isbn,
    Beschrijving: book.description || "-",
  });
}

$("#book-list").addEventListener("click", (event) => {
  const { showBook, editBook, deleteBook } = event.target.dataset;
  if (showBook) run(() => openBook(showBook));
  if (editBook) {
    setEditing($("#book-form"), state.books.find((book) => book.id === Number(editBook)));
  }
  if (deleteBook && confirm("Wil je dit boek verwijderen?")) {
    run(async () => {
      await api("DELETE", `/books/${deleteBook}`);
      state.books = state.books.filter((book) => book.id !== Number(deleteBook));
      renderBooks();
    }, "Boek verwijderd");
  }
});

$("#book-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const { id, ...fields } = readForm(form);
  const book = { ...fields, year: toNumber(fields.year) };
  run(async () => {
    if (id) {
      const updated = await api("PUT", `/books/${id}`, book);
      state.books = state.books.map((item) => (item.id === updated.id ? updated : item));
    } else {
      state.books.push(await api("POST", "/books", book));
    }
    setEditing(form, null);
    renderBooks();
  }, id ? "Boek gewijzigd" : "Boek toegevoegd");
});

// ---------- Recensies (proxy naar de reviews-microservice) ----------

async function loadReviewsTab() {
  await fillBookSelects();
  await loadReviews();
}

async function loadReviews() {
  const bookId = $("#review-book").value;
  state.reviews = bookId ? await api("GET", `/reviews?bookId=${bookId}`) : [];
  renderReviews();
}

function canModify(review) {
  return state.user && (state.user.id === review.userId || state.user.role === "ADMIN");
}

function renderReviews() {
  const items = state.reviews.map((review) => `
    <li>
      <strong>${stars(review.rating)}</strong>
      door ${escapeHtml(review.userName)} <span class="hint">${formatDate(review.createdAt)}</span>
      <p>${escapeHtml(review.comment)}</p>
      <button class="small secondary" data-show-review="${review.id}">Details</button>
      ${canModify(review) ? `
        <button class="small secondary" data-edit-review="${review.id}">Bewerken</button>
        <button class="small danger" data-delete-review="${review.id}">Verwijderen</button>` : ""}
    </li>`);
  $("#review-list").innerHTML = items.join("") || `<li class="hint">Nog geen recensies voor dit boek.</li>`;
}

$("#review-book").addEventListener("change", () => run(loadReviews));

// Haalt één recensie op via de proxy en toont ze in het detailvenster.
async function openReview(id) {
  const review = await api("GET", `/reviews/${id}`);
  showDetail(`Recensie van ${review.userName}`, {
    Score: stars(review.rating),
    Geplaatst: formatDate(review.createdAt),
    Commentaar: review.comment,
  });
}

$("#review-list").addEventListener("click", (event) => {
  const { showReview, editReview, deleteReview } = event.target.dataset;
  if (showReview) run(() => openReview(showReview));
  if (editReview) {
    setEditing($("#review-form"), state.reviews.find((review) => review.id === Number(editReview)));
  }
  if (deleteReview && confirm("Wil je deze recensie verwijderen?")) {
    run(async () => {
      await api("DELETE", `/reviews/${deleteReview}`);
      state.reviews = state.reviews.filter((review) => review.id !== Number(deleteReview));
      renderReviews();
    }, "Recensie verwijderd");
  }
});

$("#review-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const { id, rating, comment } = readForm(form);
  const content = { rating: toNumber(rating), comment };
  run(async () => {
    if (id) {
      const updated = await api("PUT", `/reviews/${id}`, content);
      state.reviews = state.reviews.map((review) => (review.id === updated.id ? updated : review));
    } else {
      const bookId = toNumber($("#review-book").value);
      state.reviews.unshift(await api("POST", "/reviews", { ...content, bookId }));
    }
    setEditing(form, null);
    renderReviews();
  }, id ? "Recensie gewijzigd" : "Recensie geplaatst");
});

// ---------- Mails (externe mail-service, lange taak) ----------

async function loadMailsTab() {
  await fillBookSelects();
  if (!state.user) return;
  state.mails = await api("GET", "/mails");
  renderMails();
}

function renderMails() {
  const rows = state.mails.map((mail) => `
    <tr>
      <td>${mail.id}</td>
      <td>${escapeHtml(mail.to)}</td>
      <td>${escapeHtml(mail.subject)}</td>
      <td><span class="badge ${mail.status}">${mail.status}</span></td>
      <td>${formatDate(mail.sentAt)}</td>
    </tr>`);
  $("#mail-list").innerHTML = rows.join("") || `<tr><td colspan="5" class="hint">Nog geen mails verstuurd.</td></tr>`;
}

// Vraagt de status van een mail op tot de mail-service klaar is met versturen.
async function pollMail(id) {
  const mail = await api("GET", `/mails/${id}`);
  state.mails = state.mails.map((item) => (item.id === id ? mail : item));
  renderMails();
  if (mail.status === "QUEUED") {
    setTimeout(() => run(() => pollMail(id)), 1000);
  } else if (mail.status === "SENT") {
    notify(`De mail naar ${mail.to} is verstuurd`);
  } else {
    notify(`De mail naar ${mail.to} kon niet verstuurd worden`, "error");
  }
}

$("#mail-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const { bookId, to, message } = readForm(form);
  run(async () => {
    const mail = await api("POST", "/mails", { bookId: toNumber(bookId), to, message });
    state.mails.unshift(mail);
    renderMails();
    form.elements.to.value = "";
    form.elements.message.value = "";
    setTimeout(() => run(() => pollMail(mail.id)), 1000);
  }, "Mail staat in de wachtrij");
});

// ---------- Status (health checks en RabbitMQ-events) ----------

const serviceLabels = { reviewsService: "Reviews-service", mailService: "Mail-service", rabbitmq: "RabbitMQ" };

const counterLabels = {
  "review.created": "Recensies geschreven",
  "review.updated": "Recensies gewijzigd",
  "review.deleted": "Recensies verwijderd",
  "mail.sent": "Mails verstuurd",
  "mail.failed": "Mails mislukt",
};

async function loadStatus() {
  const status = await api("GET", "/status");
  $("#status-services").innerHTML = Object.entries(status.services).map(([name, value]) => `
    <div class="stat">${serviceLabels[name] ?? escapeHtml(name)}<strong><span class="badge ${value}">${value}</span></strong></div>`).join("");
  $("#status-counters").innerHTML = Object.entries(counterLabels).map(([type, label]) => `
    <div class="stat">${label}<strong>${status.events[type] ?? 0}</strong></div>`).join("");
  const rows = status.recentEvents.map((event) => `
    <tr><td>${escapeHtml(event.type)}</td><td>${escapeHtml(event.source)}</td><td>${formatDate(event.receivedAt)}</td></tr>`);
  $("#event-list").innerHTML = rows.join("") || `<tr><td colspan="3" class="hint">Nog geen events ontvangen.</td></tr>`;
}

$("#status-refresh").addEventListener("click", () => run(loadStatus));

// ---------- API-keys (beheer, enkel voor beheerders) ----------

async function loadKeys() {
  if (state.user?.role !== "ADMIN") return;
  state.keys = await api("GET", "/keys");
  renderKeys();
}

function renderKeys() {
  $("#key-list").innerHTML = state.keys.map((key) => `
    <tr>
      <td>${key.id}</td>
      <td>${escapeHtml(key.name)}</td>
      <td><code>${escapeHtml(key.prefix)}…</code></td>
      <td>${key.isAdmin ? "admin" : "gewoon"}</td>
      <td><span class="badge ${key.revoked ? "offline" : "online"}">${key.revoked ? "ingetrokken" : "actief"}</span></td>
      <td class="actions">${key.revoked || key.isAdmin ? "" : `<button class="small danger" data-revoke-key="${key.id}">Intrekken</button>`}</td>
    </tr>`).join("");
}

$("#key-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  run(async () => {
    const key = await api("POST", "/keys", readForm(form));
    state.keys.push(key);
    renderKeys();
    form.reset();
    $("#new-key").innerHTML = `Bewaar deze key nu, hij wordt maar één keer getoond:<br><code>${escapeHtml(key.key)}</code>`;
    $("#new-key").classList.remove("hidden");
  }, "API-key aangemaakt");
});

$("#key-list").addEventListener("click", (event) => {
  const id = Number(event.target.dataset.revokeKey);
  if (id && confirm("Wil je deze API-key intrekken?")) {
    run(async () => {
      await api("DELETE", `/keys/${id}`);
      state.keys = state.keys.map((key) => (key.id === id ? { ...key, revoked: true } : key));
      renderKeys();
    }, "API-key ingetrokken");
  }
});

// ---------- Documentatie ----------

function renderRouteDoc(route) {
  const responses = Object.entries(route.responses)
    .map(([code, text]) => `<div><strong>${escapeHtml(code)}</strong> ${escapeHtml(text)}</div>`)
    .join("");
  const body = route.body ? `<pre class="docs-body">${escapeHtml(JSON.stringify(route.body, null, 2))}</pre>` : "";
  return `
    <tr>
      <td><span class="badge ${escapeHtml(route.method)}">${escapeHtml(route.method)}</span></td>
      <td><code>${escapeHtml(route.path)}</code><br><span class="hint">${escapeHtml(route.access)}</span></td>
      <td>${escapeHtml(route.description)}${body}</td>
      <td>${responses}</td>
    </tr>`;
}

function renderServiceDocs(service) {
  const content = service.error
    ? `<p><span class="badge offline">${escapeHtml(service.error)}</span></p>`
    : `<table>
        <thead><tr><th>Methode</th><th>Route en toegang</th><th>Beschrijving</th><th>Antwoorden</th></tr></thead>
        <tbody>${service.routes.map(renderRouteDoc).join("")}</tbody>
      </table>`;
  return `<h2>${escapeHtml(service.name)} <span class="hint">${escapeHtml(service.baseUrl)}</span></h2>${content}`;
}

async function loadDocs() {
  const services = await api("GET", "/docs");
  $("#docs").innerHTML = services.map(renderServiceDocs).join("");
}

// ---------- Account ----------

async function loadProfile() {
  if (!state.user) return;
  const profile = await api("GET", "/auth/me");
  $("#profile").innerHTML = `
    <dt>Naam</dt><dd>${escapeHtml(profile.name)}</dd>
    <dt>E-mailadres</dt><dd>${escapeHtml(profile.email)}</dd>
    <dt>Rol</dt><dd>${escapeHtml(profile.role)}</dd>`;
}

function handleAuthForm(formId, path, welcome) {
  $(formId).addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    run(async () => {
      setSession(await api("POST", path, readForm(form)));
      form.reset();
      await loadProfile();
    }, welcome);
  });
}

handleAuthForm("#login-form", "/auth/login", "Je bent ingelogd");
handleAuthForm("#register-form", "/auth/register", "Je account is aangemaakt");

$("#logout").addEventListener("click", () => {
  setSession(null);
  notify("Je bent uitgelogd");
});

// ---------- Opstarten ----------

renderSession();
showTab("books");
