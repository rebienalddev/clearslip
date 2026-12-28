# ClearSlip

ClearSlip is a commercial invoice and quote generator for freelancers and small studios. Build a polished A4 or Letter document in the browser, add Philippine and global payment details, and print a clean PDF — with no signup and no backend.

The app is a static site. GitHub Pages can serve it directly from `main` at `/ (root)` with zero build step.

**Live app:** [https://rebienalddev.github.io/clearslip/](https://rebienalddev.github.io/clearslip/)

## Features

- Live split-screen builder with a real-time printable sheet preview
- Quote and Invoice modes, including Valid Until vs Due Date labels
- PHP, USD, EUR, GBP, SGD, and AUD with locale-aware formatting
- Line items, discounts, VAT / tax, PH withholding tax (EWT), and deposit splits
- Payment presets for GCash, Maya, BPI, BDO, UnionBank, Wise, PayPal, and custom accounts
- Clean Agency template on Free; Minimal Freelance and Executive Corporate on Pro
- Print-to-PDF, JSON draft export / import, and local auto-save
- Pro unlocks logo upload, brand accent color, payment QR upload, saved clients, line-item presets, watermark removal, and 1-click Quote to Invoice conversion

## Run locally

Open `index.html` in a browser, or serve the repository root:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

All asset paths are relative, so the same files work on GitHub Pages.

## Gumroad configuration

Pro licenses are verified in the browser against Gumroad. Edit [`src/config.js`](./src/config.js) before launch:

```js
export const CLEARSLIP_CONFIG = {
  GUMROAD_PRODUCT_URL: "https://rebienaldev.gumroad.com/l/clearslip",
  GUMROAD_PRODUCT_ID: "YOUR_GUMROAD_PRODUCT_ID",
  SUPPORT_EMAIL: "rebienaldev@gmail.com",
  PRICE_USD: "$15",
  PRICE_PHP: "₱799",
  PRICE_LABEL: "$15 / ₱799 One-Time",
};
```

1. Create a Gumroad product with license keys enabled.
2. Set `GUMROAD_PRODUCT_URL` to the public checkout link.
3. Set `GUMROAD_PRODUCT_ID` to the product ID used by Gumroad’s license verify API.
4. Leave `SUPPORT_EMAIL` as `rebienaldev@gmail.com`.

Until the product ID is replaced, activation fails gracefully and points the buyer to support. After a successful verify call to `https://api.gumroad.com/v2/licenses/verify`, Pro status and a masked license key stay in `localStorage` on that device.

Pricing shown in the product: **$15 / ₱799 One-Time**.

## Support

Email [rebienaldev@gmail.com](mailto:rebienaldev@gmail.com) for licensing, billing, or product questions.
