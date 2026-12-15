/** Server-only helpers: passwords, sessions, FBR, payments, camera links. Never import in client components. */
import { scrypt, randomBytes, timingSafeEqual, createHmac } from "node:crypto";
import { promisify } from "node:util";
import { SignJWT, jwtVerify } from "jose";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

// ---------- Passwords
export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(pw, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}
export async function verifyPassword(pw: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) return false;
  const [algo, saltHex, keyHex] = stored.split("$");
  if (algo !== "scrypt") return false;
  const key = await scryptAsync(pw, Buffer.from(saltHex, "hex"), 64);
  const expected = Buffer.from(keyHex, "hex");
  return expected.length === key.length && timingSafeEqual(expected, key);
}

// ---------- Sessions (signed cookie, 12 hours for staff, 30 days for customers)
const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET must be set to a long random string");
  return new TextEncoder().encode(s);
};
export interface SessionPayload { sub: string; kind: "staff" | "customer"; role?: string; name: string }
export async function signSession(p: SessionPayload, ttl: string): Promise<string> {
  return new SignJWT({ ...p }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(ttl).sign(secret());
}
export async function readSession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as SessionPayload;
  } catch { return null; }
}

// ---------- FBR POS integration (Tier-1 retailers)
export interface FbrItem { code: string; name: string; qty: number; saleValue: number; taxCharged: number; total: number; pctCode?: string }
export interface FbrInvoice {
  posId: string; usin: string; dateTime: Date; buyerName?: string; buyerCnic?: string; buyerPhone?: string;
  total: number; tax: number; discount: number; paymentMode: number; items: FbrItem[];
}
export interface FbrResult { ok: boolean; invoiceNumber?: string; error?: string }

/**
 * Sends one invoice to FBR. In "mock" mode a fake FBR number is generated so the full flow can be tested.
 * In "live" mode the payload follows FBR's POS integration format (PostData). Field names and the
 * endpoint must be checked against the technical guide FBR issues with your POS IDs before going live.
 */
export async function postToFbr(inv: FbrInvoice): Promise<FbrResult> {
  const mode = process.env.FBR_MODE ?? "mock";
  if (mode === "mock") {
    const n = `${inv.posId}${Date.now().toString().slice(-9)}${Math.floor(Math.random() * 90 + 10)}`;
    return { ok: true, invoiceNumber: n };
  }
  const url = process.env.FBR_API_URL, token = process.env.FBR_TOKEN;
  if (!url || !token) return { ok: false, error: "FBR_API_URL / FBR_TOKEN not configured" };
  const body = {
    InvoiceNumber: "", POSID: Number(inv.posId), USIN: inv.usin, DateTime: inv.dateTime.toISOString(),
    BuyerName: inv.buyerName ?? "", BuyerCNIC: inv.buyerCnic ?? "", BuyerPhoneNumber: inv.buyerPhone ?? "",
    TotalBillAmount: inv.total, TotalQuantity: inv.items.reduce((s, i) => s + i.qty, 0),
    TotalSaleValue: inv.total - inv.tax, TotalTaxCharged: inv.tax, Discount: inv.discount, FurtherTax: 0,
    PaymentMode: inv.paymentMode, RefUSIN: null, InvoiceType: 1,
    Items: inv.items.map((i) => ({
      ItemCode: i.code, ItemName: i.name, Quantity: i.qty, PCTCode: i.pctCode ?? "", TaxRate: 18,
      SaleValue: i.saleValue, TotalAmount: i.total, TaxCharged: i.taxCharged, Discount: 0, FurtherTax: 0, InvoiceType: 1, RefUSIN: null,
    })),
  };
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    const json = (await res.json().catch(() => ({}))) as { InvoiceNumber?: string; Code?: string; Response?: string };
    if (res.ok && json.InvoiceNumber && (json.Code === "100" || !json.Code)) return { ok: true, invoiceNumber: json.InvoiceNumber };
    return { ok: false, error: json.Response ?? `HTTP ${res.status}` };
  } catch (e) { return { ok: false, error: (e as Error).message }; }
}
/** FBR payment mode codes: 1 cash, 2 card, 3 gift voucher, 4 loyalty card, 5 mixed, 6 cheque. */
export const fbrPaymentMode = (m: string) => (m === "cash" ? 1 : m === "card" ? 2 : 5);

// ---------- Payments (PayFast in production, mock for testing)
export type PayMethod = "cash" | "card" | "jazzcash" | "easypaisa" | "raast" | "bank_transfer";
export interface PaymentRequest { orderRef: string; amount: number; method: PayMethod; customerPhone?: string; description: string; returnUrl: string }
export type PaymentStart = { kind: "paid"; providerRef: string } | { kind: "redirect"; url: string } | { kind: "error"; message: string };

export async function startOnlinePayment(req: PaymentRequest): Promise<PaymentStart> {
  const provider = process.env.PAYMENT_PROVIDER ?? "mock";
  if (provider === "mock") return { kind: "paid", providerRef: `MOCK-${req.method.toUpperCase()}-${Date.now()}` };
  if (provider === "payfast") {
    // PayFast hosted checkout: request an access token with the merchant ID and secured key, then redirect.
    // Wire up once PayFast issues merchant credentials and its current API documentation.
    const { PAYFAST_MERCHANT_ID, PAYFAST_SECURED_KEY, PAYFAST_API_URL } = process.env;
    if (!PAYFAST_MERCHANT_ID || !PAYFAST_SECURED_KEY || !PAYFAST_API_URL) return { kind: "error", message: "PayFast is not configured yet" };
    return { kind: "error", message: "PayFast integration pending merchant onboarding" };
  }
  return { kind: "error", message: `Unknown payment provider ${provider}` };
}

// ---------- Camera links: short-lived signed URL to the relay (MediaMTX / go2rtc)
export function signedCameraUrl(streamKey: string, ttlSeconds = 300): string | null {
  const base = process.env.CAMERA_RELAY_URL;
  if (!base) return null;
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = createHmac("sha256", process.env.CAMERA_SIGNING_SECRET ?? "").update(`${streamKey}:${exp}`).digest("hex").slice(0, 32);
  return `${base.replace(/\/$/, "")}/${encodeURIComponent(streamKey)}/?exp=${exp}&sig=${sig}`;
}
