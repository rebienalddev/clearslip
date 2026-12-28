import { addDaysISO, todayISO } from "./calc.js";

export function createId(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function blankItem() {
  return {
    id: createId("item"),
    description: "",
    note: "",
    qty: 1,
    rate: 0,
  };
}

export function createBlankDraft() {
  const issueDate = todayISO();
  return {
    version: 1,
    mode: "invoice",
    template: "agency",
    paper: "a4",
    currency: "PHP",
    number: `INV-${issueDate.slice(0, 4)}-0001`,
    issueDate,
    dueDate: addDaysISO(issueDate, 14),
    from: {
      name: "",
      email: "",
      phone: "",
      address: "",
      taxId: "",
    },
    client: {
      name: "",
      email: "",
      address: "",
      taxId: "",
    },
    items: [blankItem()],
    discountEnabled: false,
    discountType: "percent",
    discountValue: 0,
    taxEnabled: false,
    taxRate: 12,
    taxLabel: "VAT",
    ewtEnabled: false,
    ewtRate: 5,
    depositEnabled: false,
    depositPercent: 50,
    payment: {
      method: "gcash",
      accountName: "",
      accountNumber: "",
      notes: "",
    },
    notes: "",
    terms: "",
    brandColor: "#1f4a42",
  };
}

export function createSampleDraft() {
  const issueDate = todayISO();
  const year = issueDate.slice(0, 4);
  return {
    version: 1,
    mode: "invoice",
    template: "agency",
    paper: "a4",
    currency: "PHP",
    number: `INV-${year}-0148`,
    issueDate,
    dueDate: addDaysISO(issueDate, 14),
    from: {
      name: "Northline Studio",
      email: "hello@northline.studio",
      phone: "+63 917 555 0148",
      address: "Unit 8B, 128 Salcedo Street\nLegazpi Village, Makati City",
      taxId: "TIN 412-889-203-000",
    },
    client: {
      name: "Harbor & Pine Retail",
      email: "accounts@harborandpine.ph",
      address: "3/F Atrium Building, 24th Street\nBonifacio Global City, Taguig",
      taxId: "TIN 298-441-076-000",
    },
    items: [
      {
        id: createId("item"),
        description: "Discovery & information architecture",
        note: "Stakeholder interviews, sitemap, and content inventory",
        qty: 1,
        rate: 18000,
      },
      {
        id: createId("item"),
        description: "UI design — marketing website",
        note: "Eight page templates, desktop and mobile",
        qty: 1,
        rate: 42000,
      },
      {
        id: createId("item"),
        description: "Front-end development",
        note: "Responsive build, CMS templates, and performance pass",
        qty: 1,
        rate: 65000,
      },
      {
        id: createId("item"),
        description: "CMS setup & content migration",
        note: "Product catalog, journal, and store locator",
        qty: 1,
        rate: 12000,
      },
      {
        id: createId("item"),
        description: "Launch support",
        note: "Two weeks of post-launch fixes and monitoring",
        qty: 1,
        rate: 8000,
      },
    ],
    discountEnabled: true,
    discountType: "percent",
    discountValue: 5,
    taxEnabled: true,
    taxRate: 12,
    taxLabel: "VAT",
    ewtEnabled: true,
    ewtRate: 5,
    depositEnabled: true,
    depositPercent: 50,
    payment: {
      method: "gcash",
      accountName: "Northline Studio",
      accountNumber: "0917 555 0148",
      notes: "Please send the deposit to confirm the project schedule. Include the invoice number in the transfer note.",
    },
    notes:
      "Thank you for choosing Northline Studio. Work begins once the deposit is received.",
    terms:
      "Balance is due on completion, before final files and credentials are released. This invoice is valid with the payment schedule shown.",
    brandColor: "#1f4a42",
  };
}

export const DEFAULT_BRAND_SWATCHES = [
  "#1f4a42",
  "#1c3d5a",
  "#3f3a34",
  "#7a3e2e",
  "#1f3a2e",
  "#243044",
];
