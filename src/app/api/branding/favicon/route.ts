import { NextResponse } from "next/server";
import { getPublicBranding } from "@/lib/store-queries";

const DEFAULT_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="16" fill="#4f46e5"/>
  <path d="M32 14L49 23.5V40.5L32 50L15 40.5V23.5L32 14Z" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M15 23.5L32 33L49 23.5M32 33V50" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export async function GET() {
  try {
    const branding = await getPublicBranding();
    const raw = branding.appFaviconUrl;

    if (raw && raw.startsWith("data:")) {
      const base64Match = /^data:([^;]+);base64,(.+)$/.exec(raw);
      if (base64Match) {
        const mime = base64Match[1];
        const buffer = Buffer.from(base64Match[2], "base64");
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": mime,
            "Cache-Control": "no-store, max-age=0",
          },
        });
      }

      const utf8Match = /^data:([^,;]+)(?:;charset=[^,;]+)?,(.+)$/.exec(raw);
      if (utf8Match) {
        const mime = utf8Match[1];
        const decoded = decodeURIComponent(utf8Match[2]);
        return new NextResponse(decoded, {
          status: 200,
          headers: {
            "Content-Type": mime,
            "Cache-Control": "no-store, max-age=0",
          },
        });
      }
    }
  } catch {
    // Fallback to default icon
  }

  return new NextResponse(DEFAULT_FAVICON_SVG, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
