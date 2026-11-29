import type { NextRequest } from "next/server";

const MAX_BYTES = 20 * 1024 * 1024;

/** Hosts we refuse to fetch so the proxy can't be pointed at the local network. */
function isPrivateHost(host: string) {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    h === "localhost" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h === "::1" ||
    h.startsWith("fc") ||
    h.startsWith("fd") ||
    h.startsWith("fe80") ||
    /^127\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    h === "0.0.0.0"
  );
}

/**
 * Fetches a remote image server-side so pasted image URLs work even when the
 * host doesn't send CORS headers. Images only, size-capped.
 */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url");
  let url: URL;
  try {
    url = new URL(raw ?? "");
  } catch {
    return new Response("Invalid URL", { status: 400 });
  }
  if (!/^https?:$/.test(url.protocol) || isPrivateHost(url.hostname)) {
    return new Response("URL not allowed", { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      headers: { "user-agent": "MoodBoard/0.1 (image fetch)", accept: "image/*" },
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return new Response("Could not reach that URL", { status: 502 });
  }
  const type = upstream.headers.get("content-type") ?? "";
  if (!upstream.ok || !type.startsWith("image/")) {
    return new Response("That URL is not an image", { status: 415 });
  }
  const buf = await upstream.arrayBuffer();
  if (buf.byteLength > MAX_BYTES) return new Response("Image is too large", { status: 413 });
  return new Response(buf, { headers: { "content-type": type, "cache-control": "no-store" } });
}
