/** Where the store lives, for product links and "buy in our store": STORE_URL, else the SHOP_URL from .env. */
export const storeUrl = () => (process.env.STORE_URL || process.env.SHOP_URL || "http://localhost:3000").replace(/\/$/, "");
export const productUrl = (slug: string) => `${storeUrl()}/p/${slug}`;
/** Adds every product in the design to the store's cart in one go. */
export const cartUrl = (items: { id: number; qty: number }[]) => `${storeUrl()}/cart/add?items=${items.map((i) => `${i.id}:${Math.ceil(i.qty)}`).join(",")}`;
