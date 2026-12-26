// TIFF, HEIC and other pictures the program cannot draw: Windows makes a PNG of them if it can show them itself.
import { nativeImage } from "electron";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";

const SITE_BYTES = 4 * 1024 * 1024, SITE_SIDE = 2560;
/** A screenshot for the site: as it is, or made smaller when it is too large or of a kind the site does not take. */
export async function forSite(bytes, kind) {
  if (["png", "jpg", "webp"].includes(kind) && bytes.byteLength <= SITE_BYTES) return bytes;
  let image = nativeImage.createFromBuffer(Buffer.from(bytes));
  if (image.isEmpty()) { const png = await toPng(bytes, `picture.${kind}`); if (!png) return null; image = nativeImage.createFromBuffer(png); }
  const { width, height } = image.getSize(), scale = SITE_SIDE / Math.max(width, height);
  if (scale < 1) image = image.resize({ width: Math.round(width * scale), height: Math.round(height * scale), quality: "best" });
  const jpg = image.toJPEG(88);
  return jpg.byteLength <= SITE_BYTES ? jpg : image.toJPEG(65);
}

export async function toPng(bytes, name) {
  const dir = await mkdtemp(join(tmpdir(), "dodatok-"));
  try {
    const file = join(dir, `picture${/^\.[a-z0-9]{2,5}$/i.exec(extname(name))?.[0] ?? ""}`);
    await writeFile(file, bytes);
    const image = await nativeImage.createThumbnailFromPath(file, { width: 1024, height: 1024 });
    return image.isEmpty() ? null : image.toPNG();
  } catch { return null; } finally { rm(dir, { recursive: true, force: true }).catch(() => {}); }
}
