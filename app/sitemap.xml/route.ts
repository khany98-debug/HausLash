const routes = ["/", "/services", "/about", "/contact", "/aftercare", "/reviews", "/book", "/policies", "/terms", "/privacy", "/cookies"]

export function GET() {
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    routes.map(path => `  <url><loc>https://hauslash.co.uk${path}</loc></url>`).join('\n') + '\n</urlset>'
  return new Response(sitemap, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } })
}
