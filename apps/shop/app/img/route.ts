import { cachedMedia, isCatalogueImage, productPhoto } from "@store/db/media";
import { allStaticMedia } from "@store/ui/media";

/**
 * Product photos served by the store itself. /img?sku=W-... is an imported product's main photo;
 * /img?u=<url> is a built-in catalogue photo or a product's photo URL. The first view downloads the photo
 * from the shop it came from and keeps a copy in the database. Other URLs are refused, so this is not an
 * open proxy.
 */
const STATIC = allStaticMedia();
const notFound = () => new Response("No photo", { status: 404, headers: { "Cache-Control": "public, max-age=600" } });

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const sku = params.get("sku");
  const u = params.get("u");
  let file = null;
  if (sku) file = await productPhoto(sku.slice(0, 40));
  else if (u && (STATIC.has(u) || (await isCatalogueImage(u)))) file = await cachedMedia(u);
  if (!file) return notFound();
  return new Response(new Uint8Array(file.bytes), {
    headers: { "Content-Type": file.contentType, "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400", "X-Content-Type-Options": "nosniff",
      // A photo is never a page: no scripts even if a shop serves an SVG with one inside.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
