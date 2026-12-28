import { CLEARSLIP_CONFIG } from "./config.js";
import {
  CURRENCIES,
  PAYMENT_PRESETS,
  addDaysISO,
  calculate,
  formatDate,
  formatMoney,
  isConfiguredProductId,
  maskLicense,
  todayISO,
} from "./calc.js";
import {
  DEFAULT_BRAND_SWATCHES,
  blankItem,
  createBlankDraft,
  createId,
  createSampleDraft,
} from "./sample.js";

const STORAGE = {
  draft: "clearslip_draft",
  pro: "clearslip_pro",
  license: "clearslip_license",
  clients: "clearslip_clients",
  presets: "clearslip_presets",
  logo: "clearslip_logo",
  qr: "clearslip_qr",
};

const FREE_TEMPLATE = "agency";
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

const els = {};
let state = {
  draft: createSampleDraft(),
  pro: false,
  license: "",
  clients: [],
  presets: [],
  logo: "",
  qr: "",
  view: "edit",
  saveTimer: null,
};

function $(id) {
  return document.getElementById(id);
}

function cacheEls() {
  [
    "save-status",
    "template-select",
    "currency-select",
    "paper-select",
    "mode-invoice",
    "mode-quote",
    "btn-new-blank",
    "btn-export-json",
    "import-json",
    "btn-print",
    "btn-upgrade",
    "pro-badge",
    "tab-edit",
    "tab-preview",
    "quote-convert-banner",
    "btn-convert",
    "label-number",
    "label-due",
    "field-number",
    "field-issue-date",
    "field-due-date",
    "from-name",
    "from-email",
    "from-phone",
    "from-address",
    "from-tax-id",
    "client-name",
    "client-email",
    "client-address",
    "client-tax-id",
    "client-select",
    "btn-save-client",
    "btn-delete-client",
    "preset-select",
    "btn-insert-preset",
    "btn-save-preset",
    "btn-delete-preset",
    "items-editor",
    "btn-add-item",
    "discount-enabled",
    "discount-type",
    "discount-value",
    "discount-fields",
    "tax-enabled",
    "tax-label",
    "tax-rate",
    "tax-fields",
    "ewt-enabled",
    "ewt-rate",
    "ewt-fields",
    "deposit-enabled",
    "deposit-percent",
    "deposit-fields",
    "totals-live",
    "payment-chips",
    "pay-name",
    "pay-account",
    "pay-account-label",
    "pay-notes",
    "btn-qr-upload",
    "btn-qr-remove",
    "qr-file",
    "qr-thumb",
    "btn-logo-upload",
    "btn-logo-remove",
    "logo-file",
    "logo-row",
    "logo-thumb",
    "brand-swatches",
    "brand-color",
    "field-notes",
    "field-terms",
    "preview-meta",
    "paper-a4",
    "paper-letter",
    "sheet",
    "sheet-frame",
    "sheet-scaler",
    "preview-stage",
    "upgrade-modal",
    "upgrade-close",
    "gumroad-link",
    "license-input",
    "btn-activate",
    "license-msg",
    "license-modal",
    "license-close",
    "license-masked",
    "btn-deactivate",
    "license-done",
    "toast",
    "print-page-style",
    "editor-form",
  ].forEach((id) => {
    els[id] = $(id);
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeImage(src) {
  return typeof src === "string" && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(src)
    ? src
    : "";
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function isPro() {
  return Boolean(state.pro);
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => els.toast.classList.add("hidden"), 2600);
}

function setSaveStatus(text) {
  els["save-status"].textContent = text;
}

function persistDraft() {
  setSaveStatus("Saving…");
  writeJSON(STORAGE.draft, state.draft);
  if (state.logo) localStorage.setItem(STORAGE.logo, state.logo);
  else localStorage.removeItem(STORAGE.logo);
  if (state.qr) localStorage.setItem(STORAGE.qr, state.qr);
  else localStorage.removeItem(STORAGE.qr);
  setSaveStatus("Saved");
}

function scheduleSave() {
  setSaveStatus("Saving…");
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(persistDraft, 350);
}

function loadState() {
  const saved = readJSON(STORAGE.draft, null);
  state.draft = saved ? normalizeDraft(saved) : createSampleDraft();
  state.pro = localStorage.getItem(STORAGE.pro) === "1";
  state.license = localStorage.getItem(STORAGE.license) || "";
  state.clients = readJSON(STORAGE.clients, []);
  state.presets = readJSON(STORAGE.presets, []);
  state.logo = safeImage(localStorage.getItem(STORAGE.logo) || "");
  state.qr = safeImage(localStorage.getItem(STORAGE.qr) || "");
  if (!isPro() && state.draft.template !== FREE_TEMPLATE) {
    state.draft.template = FREE_TEMPLATE;
  }
}

function normalizeDraft(input) {
  const base = createBlankDraft();
  const draft = { ...base, ...input };
  draft.from = { ...base.from, ...(input.from || {}) };
  draft.client = { ...base.client, ...(input.client || {}) };
  draft.payment = { ...base.payment, ...(input.payment || {}) };
  draft.items = Array.isArray(input.items) && input.items.length
    ? input.items.map((item) => ({
        id: item.id || createId("item"),
        description: item.description || "",
        note: item.note || "",
        qty: item.qty ?? 1,
        rate: item.rate ?? 0,
      }))
    : [blankItem()];
  if (!CURRENCIES[draft.currency]) draft.currency = "PHP";
  if (!["invoice", "quote"].includes(draft.mode)) draft.mode = "invoice";
  if (!["agency", "minimal", "executive"].includes(draft.template)) draft.template = "agency";
  if (!["a4", "letter"].includes(draft.paper)) draft.paper = "a4";
  if (!PAYMENT_PRESETS[draft.payment.method]) draft.payment.method = "gcash";
  return draft;
}

function validateImportedDraft(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("This file is not a ClearSlip draft.");
  }
  const payload = data.draft && typeof data.draft === "object" ? data.draft : data;
  if (!Array.isArray(payload.items)) {
    throw new Error("The draft is missing line items.");
  }
  if (payload.mode && !["invoice", "quote"].includes(payload.mode)) {
    throw new Error("The draft has an unknown document mode.");
  }
  if (payload.currency && !CURRENCIES[payload.currency]) {
    throw new Error("The draft uses an unsupported currency.");
  }
  return normalizeDraft(payload);
}

function requirePro() {
  if (isPro()) return true;
  openUpgrade();
  return false;
}

function openUpgrade() {
  els["upgrade-modal"].classList.remove("hidden");
  els["license-msg"].textContent = "";
  els["license-msg"].className = "license-msg";
}

function closeUpgrade() {
  els["upgrade-modal"].classList.add("hidden");
}

function openLicense() {
  els["license-masked"].textContent = maskLicense(state.license) || "Active";
  els["license-modal"].classList.remove("hidden");
}

function closeLicense() {
  els["license-modal"].classList.add("hidden");
}

function applyProChrome() {
  els["btn-upgrade"].classList.toggle("hidden", isPro());
  els["pro-badge"].classList.toggle("hidden", !isPro());
  els["btn-qr-remove"].classList.toggle("hidden", !state.qr);
  els["qr-thumb"].classList.toggle("hidden", !state.qr);
  if (state.qr) els["qr-thumb"].src = state.qr;
  const showLogo = Boolean(state.logo) && isPro();
  els["logo-row"].classList.toggle("hidden", !showLogo);
  if (showLogo) els["logo-thumb"].src = state.logo;
}

function money(amount) {
  return formatMoney(amount, state.draft.currency);
}

function docLabels() {
  const quote = state.draft.mode === "quote";
  return {
    title: quote ? "Quote" : "Invoice",
    number: quote ? "Quote number" : "Invoice number",
    due: quote ? "Valid until" : "Due date",
    total: quote ? "Quoted total" : "Amount due",
  };
}

function setPrintPageSize() {
  const size = state.draft.paper === "letter" ? "letter" : "A4";
  els["print-page-style"].textContent = `@page { size: ${size}; margin: 10mm; }`;
}

function fitSheet() {
  const stage = els["preview-stage"];
  const sheet = els.sheet;
  const scaler = els["sheet-scaler"];
  const frame = els["sheet-frame"];
  if (!stage || !sheet || !scaler || !frame) return;
  if (stage.clientWidth < 40) return;
  scaler.style.transform = "none";
  frame.style.width = "";
  frame.style.height = "";
  const available = Math.max(200, stage.clientWidth - 16);
  const width = sheet.offsetWidth;
  const height = sheet.offsetHeight;
  if (!width || !height) return;
  const scale = Math.min(1, available / width);
  scaler.style.transformOrigin = "top left";
  scaler.style.transform = `scale(${scale})`;
  frame.style.width = `${Math.ceil(width * scale)}px`;
  frame.style.height = `${Math.ceil(height * scale)}px`;
}

function renderPaymentChips() {
  els["payment-chips"].innerHTML = Object.values(PAYMENT_PRESETS)
    .map(
      (preset) =>
        `<button type="button" class="chip${
          state.draft.payment.method === preset.id ? " is-active" : ""
        }" data-method="${preset.id}">${escapeHtml(preset.label)}</button>`
    )
    .join("");
}

function renderSwatches() {
  els["brand-swatches"].innerHTML = DEFAULT_BRAND_SWATCHES.map(
    (color) =>
      `<button type="button" class="swatch${
        state.draft.brandColor === color ? " is-active" : ""
      }" data-color="${color}" style="background:${color}" aria-label="Accent ${color}"></button>`
  ).join("");
}

function renderClientOptions() {
  const current = els["client-select"].value;
  els["client-select"].innerHTML =
    `<option value="">Select a saved client</option>` +
    state.clients
      .map(
        (client) =>
          `<option value="${escapeHtml(client.id)}">${escapeHtml(client.name || "Untitled client")}</option>`
      )
      .join("");
  if (current) els["client-select"].value = current;
}

function renderPresetOptions() {
  const current = els["preset-select"].value;
  els["preset-select"].innerHTML =
    `<option value="">Select a saved preset</option>` +
    state.presets
      .map(
        (preset) =>
          `<option value="${escapeHtml(preset.id)}">${escapeHtml(preset.description || "Untitled preset")}</option>`
      )
      .join("");
  if (current) els["preset-select"].value = current;
}

function renderItemsEditor() {
  const totals = calculate(state.draft);
  els["items-editor"].innerHTML = state.draft.items
    .map((item, index) => {
      const amount = totals.lines[index]?.amount || 0;
      return `<article class="item-card" data-id="${escapeHtml(item.id)}">
        <div class="item-card-head">
          <span>Item ${index + 1}</span>
          <span class="item-amount">${escapeHtml(money(amount))}</span>
        </div>
        <div class="grid-2">
          <label class="field span-2">
            <span>Description</span>
            <input type="text" data-field="description" value="${escapeHtml(item.description)}" />
          </label>
          <label class="field span-2">
            <span>Sub-note (optional)</span>
            <input type="text" data-field="note" value="${escapeHtml(item.note)}" />
          </label>
          <label class="field">
            <span>Quantity</span>
            <input type="number" min="0" step="0.01" data-field="qty" value="${escapeHtml(item.qty)}" />
          </label>
          <label class="field">
            <span>Unit rate</span>
            <input type="number" min="0" step="0.01" data-field="rate" value="${escapeHtml(item.rate)}" />
          </label>
        </div>
        <button type="button" class="text-btn" data-remove="${escapeHtml(item.id)}">Remove item</button>
      </article>`;
    })
    .join("");
}

function renderLiveTotals() {
  const t = calculate(state.draft);
  const labels = docLabels();
  const rows = [
    ["Subtotal", money(t.subtotal)],
  ];
  if (state.draft.discountEnabled) {
    rows.push(["Discount", `− ${money(t.discountAmount)}`]);
  }
  if (state.draft.taxEnabled) {
    rows.push([`${state.draft.taxLabel || "VAT"} (${t.taxRate}%)`, money(t.taxAmount)]);
  }
  if (state.draft.ewtEnabled) {
    rows.push([`Less: Withholding Tax (EWT) ${t.ewtRate}%`, `− ${money(t.ewtAmount)}`]);
  }
  rows.push([labels.total, money(t.grandTotal), true]);
  if (state.draft.depositEnabled) {
    rows.push([`${t.depositPercent}% Due Now`, money(t.depositDue)]);
    rows.push([`${roundBalancePercent(t.depositPercent)}% Balance on Completion`, money(t.balanceDue)]);
  }
  els["totals-live"].innerHTML = rows
    .map(
      ([label, value, grand]) =>
        `<div class="${grand ? "grand" : ""}"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(
          value
        )}</dd></div>`
    )
    .join("");
}

function roundBalancePercent(depositPercent) {
  return Math.round((100 - Number(depositPercent || 0)) * 100) / 100;
}

function fillForm() {
  const d = state.draft;
  const labels = docLabels();
  els["label-number"].textContent = labels.number;
  els["label-due"].textContent = labels.due;
  els["field-number"].value = d.number;
  els["field-issue-date"].value = d.issueDate;
  els["field-due-date"].value = d.dueDate;
  els["paper-select"].value = d.paper;
  els["currency-select"].value = d.currency;
  els["template-select"].value = d.template;
  els["from-name"].value = d.from.name;
  els["from-email"].value = d.from.email;
  els["from-phone"].value = d.from.phone;
  els["from-address"].value = d.from.address;
  els["from-tax-id"].value = d.from.taxId;
  els["client-name"].value = d.client.name;
  els["client-email"].value = d.client.email;
  els["client-address"].value = d.client.address;
  els["client-tax-id"].value = d.client.taxId;
  els["discount-enabled"].checked = d.discountEnabled;
  els["discount-type"].value = d.discountType;
  els["discount-value"].value = d.discountValue;
  els["tax-enabled"].checked = d.taxEnabled;
  els["tax-label"].value = d.taxLabel;
  els["tax-rate"].value = d.taxRate;
  els["ewt-enabled"].checked = d.ewtEnabled;
  els["ewt-rate"].value = d.ewtRate;
  els["deposit-enabled"].checked = d.depositEnabled;
  els["deposit-percent"].value = d.depositPercent;
  els["pay-name"].value = d.payment.accountName;
  els["pay-account"].value = d.payment.accountNumber;
  els["pay-notes"].value = d.payment.notes;
  els["field-notes"].value = d.notes;
  els["field-terms"].value = d.terms;
  els["brand-color"].value = d.brandColor || "#1f4a42";
  els["mode-invoice"].classList.toggle("is-active", d.mode === "invoice");
  els["mode-quote"].classList.toggle("is-active", d.mode === "quote");
  els["paper-a4"].classList.toggle("is-active", d.paper === "a4");
  els["paper-letter"].classList.toggle("is-active", d.paper === "letter");
  els["quote-convert-banner"].classList.toggle("is-visible", d.mode === "quote");
  els["discount-fields"].classList.toggle("hidden", !d.discountEnabled);
  els["tax-fields"].classList.toggle("hidden", !d.taxEnabled);
  els["ewt-fields"].classList.toggle("hidden", !d.ewtEnabled);
  els["deposit-fields"].classList.toggle("hidden", !d.depositEnabled);
  const preset = PAYMENT_PRESETS[d.payment.method] || PAYMENT_PRESETS.gcash;
  els["pay-account-label"].textContent = preset.accountLabel;
  els["pay-account"].placeholder = preset.placeholder;
  els["preview-meta"].textContent = `${d.paper === "letter" ? "Letter" : "A4"} · ${labels.title}`;
}

function partyBlock(title, party) {
  return `<div>
    <p class="doc-kicker">${escapeHtml(title)}</p>
    <p><strong>${escapeHtml(party.name || "—")}</strong></p>
    ${party.address ? `<p class="muted pre">${escapeHtml(party.address)}</p>` : ""}
    ${party.email ? `<p class="muted">${escapeHtml(party.email)}</p>` : ""}
    ${party.phone ? `<p class="muted">${escapeHtml(party.phone)}</p>` : ""}
    ${party.taxId ? `<p class="muted">${escapeHtml(party.taxId)}</p>` : ""}
  </div>`;
}

function totalsHtml(t, labels) {
  const d = state.draft;
  return `<div class="totals-box">
    <div><span>Subtotal</span><span>${escapeHtml(money(t.subtotal))}</span></div>
    ${
      d.discountEnabled
        ? `<div><span>Discount${d.discountType === "percent" ? ` (${d.discountValue}%)` : ""}</span><span>− ${escapeHtml(
            money(t.discountAmount)
          )}</span></div>`
        : ""
    }
    ${
      d.taxEnabled
        ? `<div><span>${escapeHtml(d.taxLabel || "VAT")} (${t.taxRate}%)</span><span>${escapeHtml(
            money(t.taxAmount)
          )}</span></div>`
        : ""
    }
    ${
      d.ewtEnabled
        ? `<div><span>Less: Withholding Tax (EWT) ${t.ewtRate}%</span><span>− ${escapeHtml(
            money(t.ewtAmount)
          )}</span></div>`
        : ""
    }
    <div class="grand"><span>${escapeHtml(labels.total)}</span><span>${escapeHtml(money(t.grandTotal))}</span></div>
  </div>`;
}

function scheduleHtml(t) {
  if (!state.draft.depositEnabled) return "";
  const rest = roundBalancePercent(t.depositPercent);
  return `<section class="schedule-box">
    <h3>Payment schedule</h3>
    <div class="schedule-split">
      <div>
        <strong>${escapeHtml(String(t.depositPercent))}% Due Now</strong>
        <p>${escapeHtml(money(t.depositDue))}</p>
      </div>
      <div>
        <strong>${escapeHtml(String(rest))}% Balance on Completion</strong>
        <p>${escapeHtml(money(t.balanceDue))}</p>
      </div>
    </div>
  </section>`;
}

function paymentHtml() {
  const d = state.draft;
  const preset = PAYMENT_PRESETS[d.payment.method] || PAYMENT_PRESETS.custom;
  const qr = isPro() ? safeImage(state.qr) : "";
  if (!d.payment.accountName && !d.payment.accountNumber && !d.payment.notes && !qr) return "";
  return `<section class="pay-box">
    <h3>Payment details</h3>
    <p><strong>${escapeHtml(preset.label)}</strong></p>
    ${d.payment.accountName ? `<p>${escapeHtml(d.payment.accountName)}</p>` : ""}
    ${d.payment.accountNumber ? `<p>${escapeHtml(d.payment.accountNumber)}</p>` : ""}
    ${d.payment.notes ? `<p class="muted">${escapeHtml(d.payment.notes)}</p>` : ""}
    ${qr ? `<img class="qr-print" src="${qr}" alt="Payment QR code" />` : ""}
  </section>`;
}

function notesHtml() {
  const d = state.draft;
  if (!d.notes && !d.terms) return "";
  return `<section class="notes-box">
    ${d.notes ? `<h3>Notes</h3><p>${escapeHtml(d.notes)}</p>` : ""}
    ${d.terms ? `<h3>Terms</h3><p>${escapeHtml(d.terms)}</p>` : ""}
  </section>`;
}

function footerHtml() {
  const watermark = isPro() ? "" : `<span>Made with ClearSlip</span>`;
  return `<footer class="doc-footer">
    <span>${escapeHtml(state.draft.from.name || "ClearSlip")}</span>
    ${watermark}
  </footer>`;
}

function logoHtml() {
  const logo = isPro() ? safeImage(state.logo) : "";
  return logo ? `<img class="doc-logo" src="${logo}" alt="" />` : "";
}

function itemsTable(t, numbered) {
  return `<table>
    <thead>
      <tr>
        ${numbered ? "<th>#</th>" : ""}
        <th>Description</th>
        <th class="num">Qty</th>
        <th class="num">Rate</th>
        <th class="num">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${t.lines
        .map(
          (line, index) => `<tr>
            ${numbered ? `<td>${index + 1}</td>` : ""}
            <td>
              ${escapeHtml(line.description || "Untitled item")}
              ${line.note ? `<span class="item-note">${escapeHtml(line.note)}</span>` : ""}
            </td>
            <td class="num">${escapeHtml(line.qty)}</td>
            <td class="num">${escapeHtml(money(line.rate))}</td>
            <td class="num">${escapeHtml(money(line.amount))}</td>
          </tr>`
        )
        .join("")}
    </tbody>
  </table>`;
}

function renderAgency(t, labels) {
  const d = state.draft;
  return `<header class="agency-head">
      <div class="brand-block">
        ${logoHtml()}
        <div>
          <p class="doc-kicker">From</p>
          <h2>${escapeHtml(d.from.name || "Your business")}</h2>
          ${d.from.address ? `<p class="muted pre">${escapeHtml(d.from.address)}</p>` : ""}
          <p class="muted">${escapeHtml([d.from.email, d.from.phone].filter(Boolean).join(" · "))}</p>
          ${d.from.taxId ? `<p class="muted">${escapeHtml(d.from.taxId)}</p>` : ""}
        </div>
      </div>
      <div>
        <p class="doc-kicker">${escapeHtml(labels.title)}</p>
        <h1 class="doc-title">${escapeHtml(d.number || "—")}</h1>
        <p class="muted">Issued ${escapeHtml(formatDate(d.issueDate, d.currency))}</p>
        <p class="muted">${escapeHtml(labels.due)} ${escapeHtml(formatDate(d.dueDate, d.currency))}</p>
      </div>
    </header>
    <div class="meta-grid">
      ${partyBlock("Bill to", d.client)}
      <div>
        <p class="doc-kicker">Summary</p>
        <p>${escapeHtml(CURRENCIES[d.currency].label)}</p>
        <p class="muted">${t.lines.length} line item${t.lines.length === 1 ? "" : "s"}</p>
      </div>
    </div>
    ${itemsTable(t, false)}
    <div class="sheet-bottom">
      <div>
        ${scheduleHtml(t)}
        ${paymentHtml()}
        ${notesHtml()}
      </div>
      ${totalsHtml(t, labels)}
    </div>
    ${footerHtml()}`;
}

function renderMinimal(t, labels) {
  const d = state.draft;
  return `<header class="min-head">
      <div>
        <p class="doc-kicker">${escapeHtml(d.from.name || "Freelance")}</p>
        <h1 class="doc-title">${escapeHtml(labels.title)}</h1>
      </div>
      <div>
        ${logoHtml()}
        <p>${escapeHtml(d.number || "—")}</p>
        <p class="muted">${escapeHtml(formatDate(d.issueDate, d.currency))}</p>
      </div>
    </header>
    <div class="min-rule"></div>
    <div class="meta-grid">
      ${partyBlock("From", d.from)}
      ${partyBlock("For", d.client)}
    </div>
    <p class="muted">${escapeHtml(labels.due)} ${escapeHtml(formatDate(d.dueDate, d.currency))}</p>
    <div class="min-items">
      ${t.lines
        .map(
          (line) => `<div class="min-item">
            <div>
              <strong>${escapeHtml(line.description || "Untitled item")}</strong>
              ${line.note ? `<span class="item-note">${escapeHtml(line.note)}</span>` : ""}
              <p class="muted">${escapeHtml(line.qty)} × ${escapeHtml(money(line.rate))}</p>
            </div>
            <div>${escapeHtml(money(line.amount))}</div>
          </div>`
        )
        .join("")}
    </div>
    ${totalsHtml(t, labels)}
    ${scheduleHtml(t)}
    ${paymentHtml()}
    ${notesHtml()}
    ${footerHtml()}`;
}

function renderExecutive(t, labels) {
  const d = state.draft;
  return `<header class="exec-banner">
      <div class="brand-block">
        ${logoHtml()}
        <div>
          <p class="doc-kicker">Prepared by</p>
          <h2>${escapeHtml(d.from.name || "Your business")}</h2>
          <p class="muted">${escapeHtml([d.from.email, d.from.phone].filter(Boolean).join(" · "))}</p>
        </div>
      </div>
      <div>
        <p class="doc-kicker">${escapeHtml(labels.title)}</p>
        <h1 class="doc-title">${escapeHtml(d.number || "—")}</h1>
        <p class="muted">Issued ${escapeHtml(formatDate(d.issueDate, d.currency))}</p>
        <p class="muted">${escapeHtml(labels.due)} ${escapeHtml(formatDate(d.dueDate, d.currency))}</p>
      </div>
    </header>
    <div class="exec-body">
      <div class="meta-grid">
        ${partyBlock("Client", d.client)}
        <div>
          <p class="doc-kicker">Account</p>
          ${d.from.address ? `<p class="muted pre">${escapeHtml(d.from.address)}</p>` : ""}
          ${d.from.taxId ? `<p class="muted">${escapeHtml(d.from.taxId)}</p>` : ""}
          <p>${escapeHtml(CURRENCIES[d.currency].label)}</p>
        </div>
      </div>
      ${itemsTable(t, true)}
      <div class="sheet-bottom">
        <div>
          ${scheduleHtml(t)}
          ${paymentHtml()}
          ${notesHtml()}
        </div>
        <div>
          ${totalsHtml(t, labels)}
          <div class="amount-due">
            <span class="doc-kicker">${escapeHtml(labels.total)}</span>
            <strong>${escapeHtml(money(t.grandTotal))}</strong>
          </div>
        </div>
      </div>
      ${footerHtml()}
    </div>`;
}

function renderSheet() {
  const t = calculate(state.draft);
  const labels = docLabels();
  const template = isPro() ? state.draft.template : FREE_TEMPLATE;
  const paperClass = state.draft.paper === "letter" ? "paper-letter" : "paper-a4";
  els.sheet.className = `sheet ${paperClass} tpl-${template}`;
  els.sheet.style.setProperty("--doc-accent", state.draft.brandColor || "#1f4a42");
  if (template === "minimal") els.sheet.innerHTML = renderMinimal(t, labels);
  else if (template === "executive") els.sheet.innerHTML = renderExecutive(t, labels);
  else els.sheet.innerHTML = renderAgency(t, labels);
  setPrintPageSize();
  requestAnimationFrame(() => {
    fitSheet();
    requestAnimationFrame(fitSheet);
  });
}

function updateItemAmounts() {
  const totals = calculate(state.draft);
  state.draft.items.forEach((item, index) => {
    const card = els["items-editor"].querySelector(`[data-id="${item.id}"] .item-amount`);
    if (card) card.textContent = money(totals.lines[index]?.amount || 0);
  });
}

function renderAll({ refill = true, rebuildItems = true } = {}) {
  if (refill) fillForm();
  renderPaymentChips();
  renderSwatches();
  renderClientOptions();
  renderPresetOptions();
  if (rebuildItems) renderItemsEditor();
  else updateItemAmounts();
  renderLiveTotals();
  applyProChrome();
  renderSheet();
}

function updateDraft(mutator, { refill = false, rebuildItems = true } = {}) {
  mutator(state.draft);
  renderAll({ refill, rebuildItems });
  scheduleSave();
}

function setMode(mode) {
  updateDraft((draft) => {
    const wasQuote = draft.mode === "quote";
    draft.mode = mode;
    if (mode === "quote" && draft.number.startsWith("INV-")) {
      draft.number = `Q-${draft.number.slice(4)}`;
    }
    if (mode === "invoice" && draft.number.startsWith("Q-")) {
      draft.number = `INV-${draft.number.slice(2)}`;
    }
    if (mode === "quote" && !wasQuote) {
      draft.dueDate = addDaysISO(draft.issueDate || todayISO(), 30);
    }
    if (mode === "invoice" && wasQuote) {
      draft.dueDate = addDaysISO(draft.issueDate || todayISO(), 14);
    }
  }, { refill: true });
}

function convertQuoteToInvoice() {
  if (!requirePro()) return;
  const issueDate = todayISO();
  updateDraft((draft) => {
    draft.mode = "invoice";
    if (draft.number.startsWith("Q-")) draft.number = `INV-${draft.number.slice(2)}`;
    else if (!draft.number.startsWith("INV-")) draft.number = `INV-${draft.number}`;
    draft.issueDate = issueDate;
    draft.dueDate = addDaysISO(issueDate, 14);
  }, { refill: true });
  toast("Quote converted to invoice.");
}

function setPaper(paper) {
  updateDraft((draft) => {
    draft.paper = paper;
  }, { refill: true });
}

function setTemplate(template) {
  if (template !== FREE_TEMPLATE && !requirePro()) {
    els["template-select"].value = state.draft.template;
    return;
  }
  updateDraft((draft) => {
    draft.template = template;
  }, { refill: true });
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file selected."));
      return;
    }
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      reject(new Error("Please upload a PNG, JPEG, or WebP image."));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error("Please use an image smaller than 1.5 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("The image could not be read."));
    reader.readAsDataURL(file);
  });
}

async function handleLogoFile(file) {
  if (!requirePro()) return;
  try {
    state.logo = await readFileAsDataURL(file);
    renderAll({ refill: false });
    scheduleSave();
    toast("Logo added.");
  } catch (error) {
    toast(error.message);
  }
}

async function handleQrFile(file) {
  if (!requirePro()) return;
  try {
    state.qr = await readFileAsDataURL(file);
    renderAll({ refill: false });
    scheduleSave();
    toast("Payment QR added.");
  } catch (error) {
    toast(error.message);
  }
}

function exportJSON() {
  const payload = {
    app: "ClearSlip",
    version: 1,
    exportedAt: new Date().toISOString(),
    draft: state.draft,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = state.draft.number || "draft";
  link.href = url;
  link.download = `${stamp.replace(/[^\w.-]+/g, "_")}.json`;
  link.click();
  URL.revokeObjectURL(url);
  toast("Draft exported.");
}

async function importJSON(file) {
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    state.draft = validateImportedDraft(data);
    if (!isPro() && state.draft.template !== FREE_TEMPLATE) {
      state.draft.template = FREE_TEMPLATE;
    }
    renderAll({ refill: true });
    persistDraft();
    toast("Draft imported.");
  } catch (error) {
    toast(error.message || "The JSON file could not be imported.");
  }
}

function newBlank() {
  state.draft = createBlankDraft();
  renderAll({ refill: true });
  persistDraft();
  toast("Started a blank document.");
}

function saveClient() {
  if (!requirePro()) return;
  const name = state.draft.client.name.trim();
  if (!name) {
    toast("Add a client name before saving.");
    return;
  }
  const existing = state.clients.find((client) => client.name === name);
  const record = {
    id: existing?.id || createId("client"),
    ...state.draft.client,
  };
  state.clients = existing
    ? state.clients.map((client) => (client.id === existing.id ? record : client))
    : [...state.clients, record];
  writeJSON(STORAGE.clients, state.clients);
  renderClientOptions();
  toast("Client saved.");
}

function loadClient(id) {
  if (!id) return;
  if (!requirePro()) {
    els["client-select"].value = "";
    return;
  }
  const client = state.clients.find((entry) => entry.id === id);
  if (!client) return;
  updateDraft((draft) => {
    draft.client = {
      name: client.name || "",
      email: client.email || "",
      address: client.address || "",
      taxId: client.taxId || "",
    };
  }, { refill: true });
}

function deleteClient() {
  if (!requirePro()) return;
  const id = els["client-select"].value;
  if (!id) {
    toast("Select a saved client to delete.");
    return;
  }
  state.clients = state.clients.filter((client) => client.id !== id);
  writeJSON(STORAGE.clients, state.clients);
  renderClientOptions();
  toast("Client deleted.");
}

function savePreset() {
  if (!requirePro()) return;
  const source = state.draft.items.find((item) => item.description.trim()) || state.draft.items[0];
  if (!source || !source.description.trim()) {
    toast("Add a line-item description before saving a preset.");
    return;
  }
  const record = {
    id: createId("preset"),
    description: source.description,
    note: source.note,
    qty: source.qty,
    rate: source.rate,
  };
  state.presets = [...state.presets, record];
  writeJSON(STORAGE.presets, state.presets);
  renderPresetOptions();
  toast("Line-item preset saved.");
}

function insertPreset() {
  if (!requirePro()) return;
  const id = els["preset-select"].value;
  const preset = state.presets.find((entry) => entry.id === id);
  if (!preset) {
    toast("Select a preset to insert.");
    return;
  }
  updateDraft((draft) => {
    draft.items.push({
      id: createId("item"),
      description: preset.description,
      note: preset.note,
      qty: preset.qty,
      rate: preset.rate,
    });
  });
  toast("Preset inserted.");
}

function deletePreset() {
  if (!requirePro()) return;
  const id = els["preset-select"].value;
  if (!id) {
    toast("Select a preset to delete.");
    return;
  }
  state.presets = state.presets.filter((preset) => preset.id !== id);
  writeJSON(STORAGE.presets, state.presets);
  renderPresetOptions();
  toast("Preset deleted.");
}

async function activateLicense() {
  const key = els["license-input"].value.trim();
  const msg = els["license-msg"];
  msg.className = "license-msg";
  if (!key) {
    msg.textContent = "Enter the license key from your Gumroad receipt.";
    msg.classList.add("is-error");
    return;
  }
  if (!isConfiguredProductId(CLEARSLIP_CONFIG.GUMROAD_PRODUCT_ID)) {
    msg.textContent = `License verification is not configured yet. Add your Gumroad product ID in src/config.js, or email ${CLEARSLIP_CONFIG.SUPPORT_EMAIL}.`;
    msg.classList.add("is-error");
    return;
  }
  msg.textContent = "Verifying license…";
  try {
    const body = new URLSearchParams({
      product_id: CLEARSLIP_CONFIG.GUMROAD_PRODUCT_ID,
      license_key: key,
      increment_uses_count: "false",
    });
    const response = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = await response.json().catch(() => ({}));
    const purchase = data.purchase || {};
    if (data.success && !purchase.refunded && !purchase.chargebacked && !purchase.disputed) {
      state.pro = true;
      state.license = key;
      localStorage.setItem(STORAGE.pro, "1");
      localStorage.setItem(STORAGE.license, key);
      applyProChrome();
      renderSheet();
      msg.textContent = "Pro is active on this device.";
      msg.classList.add("is-ok");
      toast("ClearSlip Pro unlocked.");
      closeUpgrade();
      return;
    }
    msg.textContent = data.message || "This license key could not be verified.";
    msg.classList.add("is-error");
  } catch {
    msg.textContent = `Could not reach Gumroad. Check your connection, or email ${CLEARSLIP_CONFIG.SUPPORT_EMAIL}.`;
    msg.classList.add("is-error");
  }
}

function deactivateLicense() {
  state.pro = false;
  state.license = "";
  localStorage.removeItem(STORAGE.pro);
  localStorage.removeItem(STORAGE.license);
  if (state.draft.template !== FREE_TEMPLATE) state.draft.template = FREE_TEMPLATE;
  closeLicense();
  renderAll({ refill: true });
  persistDraft();
  toast("Pro deactivated on this device.");
}

function setView(view) {
  state.view = view;
  document.body.dataset.view = view;
  els["tab-edit"].classList.toggle("is-active", view === "edit");
  els["tab-preview"].classList.toggle("is-active", view === "preview");
  requestAnimationFrame(() => {
    fitSheet();
    requestAnimationFrame(fitSheet);
  });
}

function bindForm() {
  const map = [
    ["field-number", (d, v) => (d.number = v)],
    ["field-issue-date", (d, v) => (d.issueDate = v)],
    ["field-due-date", (d, v) => (d.dueDate = v)],
    ["from-name", (d, v) => (d.from.name = v)],
    ["from-email", (d, v) => (d.from.email = v)],
    ["from-phone", (d, v) => (d.from.phone = v)],
    ["from-address", (d, v) => (d.from.address = v)],
    ["from-tax-id", (d, v) => (d.from.taxId = v)],
    ["client-name", (d, v) => (d.client.name = v)],
    ["client-email", (d, v) => (d.client.email = v)],
    ["client-address", (d, v) => (d.client.address = v)],
    ["client-tax-id", (d, v) => (d.client.taxId = v)],
    ["discount-value", (d, v) => (d.discountValue = v)],
    ["tax-label", (d, v) => (d.taxLabel = v)],
    ["tax-rate", (d, v) => (d.taxRate = v)],
    ["ewt-rate", (d, v) => (d.ewtRate = v)],
    ["deposit-percent", (d, v) => (d.depositPercent = v)],
    ["pay-name", (d, v) => (d.payment.accountName = v)],
    ["pay-account", (d, v) => (d.payment.accountNumber = v)],
    ["pay-notes", (d, v) => (d.payment.notes = v)],
    ["field-notes", (d, v) => (d.notes = v)],
    ["field-terms", (d, v) => (d.terms = v)],
  ];

  map.forEach(([id, apply]) => {
    els[id].addEventListener("input", (event) => {
      updateDraft((draft) => apply(draft, event.target.value), { rebuildItems: false });
    });
  });

  els["discount-enabled"].addEventListener("change", (event) => {
    updateDraft((draft) => {
      draft.discountEnabled = event.target.checked;
    }, { refill: true });
  });
  els["discount-type"].addEventListener("change", (event) => {
    updateDraft((draft) => {
      draft.discountType = event.target.value;
    }, { rebuildItems: false });
  });
  els["tax-enabled"].addEventListener("change", (event) => {
    updateDraft((draft) => {
      draft.taxEnabled = event.target.checked;
    }, { refill: true });
  });
  els["ewt-enabled"].addEventListener("change", (event) => {
    updateDraft((draft) => {
      draft.ewtEnabled = event.target.checked;
    }, { refill: true });
  });
  els["deposit-enabled"].addEventListener("change", (event) => {
    updateDraft((draft) => {
      draft.depositEnabled = event.target.checked;
    }, { refill: true });
  });
  els["currency-select"].addEventListener("change", (event) => {
    updateDraft((draft) => {
      draft.currency = event.target.value;
    }, { refill: true });
  });
  els["paper-select"].addEventListener("change", (event) => setPaper(event.target.value));
  els["template-select"].addEventListener("change", (event) => setTemplate(event.target.value));
  els["brand-color"].addEventListener("input", (event) => {
    if (!requirePro()) {
      event.target.value = state.draft.brandColor;
      return;
    }
    updateDraft((draft) => {
      draft.brandColor = event.target.value;
    }, { refill: true });
  });
}

function bindEvents() {
  els["mode-invoice"].addEventListener("click", () => setMode("invoice"));
  els["mode-quote"].addEventListener("click", () => setMode("quote"));
  els["btn-convert"].addEventListener("click", convertQuoteToInvoice);
  els["btn-new-blank"].addEventListener("click", newBlank);
  els["btn-export-json"].addEventListener("click", exportJSON);
  els["import-json"].addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) importJSON(file);
    event.target.value = "";
  });
  els["btn-print"].addEventListener("click", () => {
    setView("preview");
    window.print();
  });
  els["btn-upgrade"].addEventListener("click", openUpgrade);
  els["pro-badge"].addEventListener("click", openLicense);
  els["upgrade-close"].addEventListener("click", closeUpgrade);
  els["upgrade-modal"].addEventListener("click", (event) => {
    if (event.target === els["upgrade-modal"]) closeUpgrade();
  });
  els["license-close"].addEventListener("click", closeLicense);
  els["license-done"].addEventListener("click", closeLicense);
  els["license-modal"].addEventListener("click", (event) => {
    if (event.target === els["license-modal"]) closeLicense();
  });
  els["btn-activate"].addEventListener("click", activateLicense);
  els["btn-deactivate"].addEventListener("click", deactivateLicense);
  els["tab-edit"].addEventListener("click", () => setView("edit"));
  els["tab-preview"].addEventListener("click", () => setView("preview"));
  els["paper-a4"].addEventListener("click", () => setPaper("a4"));
  els["paper-letter"].addEventListener("click", () => setPaper("letter"));
  els["btn-add-item"].addEventListener("click", () => {
    updateDraft((draft) => {
      draft.items.push(blankItem());
    });
  });
  els["items-editor"].addEventListener("input", (event) => {
    const card = event.target.closest(".item-card");
    if (!card) return;
    const field = event.target.dataset.field;
    if (!field) return;
    updateDraft((draft) => {
      const item = draft.items.find((entry) => entry.id === card.dataset.id);
      if (item) item[field] = event.target.value;
    }, { rebuildItems: false });
  });
  els["items-editor"].addEventListener("click", (event) => {
    const id = event.target.dataset.remove;
    if (!id) return;
    updateDraft((draft) => {
      draft.items = draft.items.filter((item) => item.id !== id);
      if (!draft.items.length) draft.items.push(blankItem());
    });
  });
  els["payment-chips"].addEventListener("click", (event) => {
    const method = event.target.dataset.method;
    if (!method) return;
    updateDraft((draft) => {
      draft.payment.method = method;
    }, { refill: true });
  });
  els["brand-swatches"].addEventListener("click", (event) => {
    const color = event.target.dataset.color;
    if (!color) return;
    if (!requirePro()) return;
    updateDraft((draft) => {
      draft.brandColor = color;
    }, { refill: true });
  });
  els["btn-logo-upload"].addEventListener("click", () => {
    if (!requirePro()) return;
    els["logo-file"].click();
  });
  els["logo-file"].addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) handleLogoFile(file);
    event.target.value = "";
  });
  els["btn-logo-remove"].addEventListener("click", () => {
    state.logo = "";
    renderAll({ refill: false });
    scheduleSave();
  });
  els["btn-qr-upload"].addEventListener("click", () => {
    if (!requirePro()) return;
    els["qr-file"].click();
  });
  els["qr-file"].addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) handleQrFile(file);
    event.target.value = "";
  });
  els["btn-qr-remove"].addEventListener("click", () => {
    state.qr = "";
    renderAll({ refill: false });
    scheduleSave();
  });
  els["btn-save-client"].addEventListener("click", saveClient);
  els["btn-delete-client"].addEventListener("click", deleteClient);
  els["client-select"].addEventListener("change", (event) => loadClient(event.target.value));
  els["btn-save-preset"].addEventListener("click", savePreset);
  els["btn-insert-preset"].addEventListener("click", insertPreset);
  els["btn-delete-preset"].addEventListener("click", deletePreset);
  window.addEventListener("resize", fitSheet);
  window.addEventListener("beforeprint", () => {
    els["sheet-scaler"].style.transform = "none";
    els["sheet-frame"].style.width = "";
    els["sheet-frame"].style.height = "";
  });
  window.addEventListener("afterprint", fitSheet);
}

function applyConfig() {
  els["gumroad-link"].href = CLEARSLIP_CONFIG.GUMROAD_PRODUCT_URL;
  document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
    link.href = `mailto:${CLEARSLIP_CONFIG.SUPPORT_EMAIL}`;
    link.textContent = CLEARSLIP_CONFIG.SUPPORT_EMAIL;
  });
}

function init() {
  cacheEls();
  loadState();
  applyConfig();
  bindForm();
  bindEvents();
  setView("edit");
  renderAll({ refill: true });
  persistDraft();
}

init();

window.ClearSlip = {
  getState: () => state,
  calculate: () => calculate(state.draft),
  formatMoney,
};
