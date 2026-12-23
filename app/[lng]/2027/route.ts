import { translation } from "@/i18n";
import { languages } from "@/i18n/settings";
import { render } from "@/components/2027/landing.mjs";

// Serve the same document as the offline preview without inheriting legacy
// Tailwind resets. The selected tab is present even before the browser runs JS.
export async function GET(request: Request, { params }: { params: Promise<{ lng: string }> }) {
  const { lng } = await params;
  if (!languages.includes(lng)) return new Response(null, { status: 404 });
  const { i18n } = await translation(lng, "kwdc27");
  const copy = i18n.getResourceBundle(lng, "kwdc27") ?? i18n.getResourceBundle("ko", "kwdc27");
  return new Response(render(lng, copy, new URL(request.url)), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
