import { NextRequest, NextResponse } from "next/server";
import acceptLanguage from "accept-language";
import { fallbackLng, languages, cookieName } from "@/i18n/settings";
import { entry2027 } from "@/utils/locale2027.mjs";

acceptLanguage.languages(languages);

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|assets|favicon.ico|sw.js).*)"],
};

export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const { pathname } = url;
  const [, first] = pathname.split("/");
  if (pathname.startsWith("/_next") || pathname.includes("/api/") || /\.[^/]+$/.test(pathname)) return;
  const saved = req.cookies.get(cookieName)?.value;
  const header = req.headers.get("Accept-Language");
  const entry = entry2027(pathname, process.env.KWDC_DEFAULT_YEAR, saved, header);
  if (entry) {
    url.pathname = entry;
  } else {
    if (languages.includes(first)) return;
    const lng = saved && languages.includes(saved) ? saved : acceptLanguage.get(header) || fallbackLng;
    url.pathname = "/" + lng + pathname;
  }
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
