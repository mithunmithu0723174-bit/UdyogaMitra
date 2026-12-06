import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://udyogamitra.vercel.app';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/find-jobs',
          '/find-workers',
          '/how-it-works',
          '/about',
          '/contact',
          '/help',
          '/privacy',
          '/terms',
        ],
        disallow: [
          '/api/',
          '/worker',
          '/employer',
          '/admin',
          '/settings',
          '/notifications',
          '/applications',
          '/saved-jobs',
          '/profile/',
          '/setup',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
