export function preferredLanguage(saved, header) {
  if (saved === "en" || saved === "ko") return saved;
  const choices = (header || "").split(",").map(item => {
    const [tag, weight] = item.trim().toLowerCase().split(/\s*;\s*q\s*=\s*/);
    return { lang: tag.split("-")[0], q: weight === undefined ? 1 : Number(weight) };
  });
  return choices.filter(({lang,q}) => (lang === "ko" || lang === "en") && q > 0 && q <= 1)
    .sort((a,b) => b.q - a.q)[0]?.lang || "en";
}

// Return null for explicit year links and all legacy routes.
export function entry2027(pathname, defaultYear, saved, header) {
  if (defaultYear === "2027" && /^\/(ko|en)\/?$/.test(pathname)) {
    return pathname.replace(/\/?$/, "/2027/");
  }
  if (/^\/2027\/?$/.test(pathname) || (defaultYear === "2027" && pathname === "/")) {
    return "/" + preferredLanguage(saved, header) + "/2027/";
  }
  return null;
}
