import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const detail: any = Array.from({ length: 24 }).map((_, idx) => ({
    url: `https://kwdc.dev/2024/speaker/${idx + 1}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 1,
  }));
  const languages = { ko: "https://kwdc.dev/ko/2027/", en: "https://kwdc.dev/en/2027/" };
  const event = process.env.KWDC_DEFAULT_YEAR === "2027"
    ? Object.values(languages).map(url => ({ url, alternates: { languages }, priority: 1 }))
    : [];
  return [
    ...event,
    {
      url: "https://kwdc.dev/2025",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: "https://kwdc.dev/2024",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://kwdc.dev/2023",
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    ...detail,
  ];
}
