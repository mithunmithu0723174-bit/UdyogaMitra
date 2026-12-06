import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://udyogamitra.vercel.app';
  const now = new Date();

  const routes = [
    { path: '', changeFrequency: 'daily' as const, priority: 1.0 },
    { path: '/find-jobs', changeFrequency: 'hourly' as const, priority: 0.9 },
    { path: '/find-workers', changeFrequency: 'daily' as const, priority: 0.8 },
    { path: '/how-it-works', changeFrequency: 'monthly' as const, priority: 0.7 },
    { path: '/about', changeFrequency: 'monthly' as const, priority: 0.7 },
    { path: '/contact', changeFrequency: 'monthly' as const, priority: 0.6 },
    { path: '/help', changeFrequency: 'monthly' as const, priority: 0.6 },
    { path: '/register', changeFrequency: 'monthly' as const, priority: 0.7 },
    { path: '/login', changeFrequency: 'monthly' as const, priority: 0.5 },
    { path: '/privacy', changeFrequency: 'yearly' as const, priority: 0.3 },
    { path: '/terms', changeFrequency: 'yearly' as const, priority: 0.3 },
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
