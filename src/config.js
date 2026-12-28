/**
 * ClearSlip — top-level product configuration.
 *
 * Drop live Gumroad values in before launch:
 * 1. Set GUMROAD_PRODUCT_URL to your public checkout link.
 * 2. Set GUMROAD_PRODUCT_ID to the product ID from Gumroad
 *    (Product → Content / License keys, or the API product id).
 * 3. Keep SUPPORT_EMAIL as the customer contact address.
 *
 * Until GUMROAD_PRODUCT_ID is replaced, license verification
 * fails gracefully and points buyers to support.
 */
export const CLEARSLIP_CONFIG = {
  GUMROAD_PRODUCT_URL: "https://rebienaldev.gumroad.com/l/clearslip",
  GUMROAD_PRODUCT_ID: "YOUR_GUMROAD_PRODUCT_ID",
  SUPPORT_EMAIL: "rebienaldev@gmail.com",
  PRICE_USD: "$15",
  PRICE_PHP: "₱799",
  PRICE_LABEL: "$15 / ₱799 One-Time",
  PRODUCT_NAME: "ClearSlip Pro",
};
