function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function onRequestGet(context) {
  const { env, params } = context;
  const url = new URL(context.request.url);
  const id = String(params.id || '').trim();

  // Fetch '/' (never '/index.html') so Cloudflare Pretty URLs never returns a 308 redirect
  const rootUrl = new URL('/', url.origin);
  const assetResponse = await env.ASSETS.fetch(new Request(rootUrl));
  const contentType = assetResponse.headers.get('content-type') || '';

  const ogSiteName = 'Hornbillaistudio';
  const ogTitle = 'Hornbillaistudio';
  const ogDescription = '3D Christmas Experience • Tree, Birth of Jesus & Live Wishes';
  const ogUrl = `${url.origin}/xmas/${encodeURIComponent(id)}`;
  const ogImageUrl = 'https://greet.hornbillaistudio.in/og/hornbill-og-wide-v3.jpg';

  const metaTags = `
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeAttr(ogSiteName)}" />
    <meta property="og:url" content="${escapeAttr(ogUrl)}" />
    <meta property="og:title" content="${escapeAttr(ogTitle)}" />
    <meta property="og:description" content="${escapeAttr(ogDescription)}" />
    <meta property="og:image" content="${escapeAttr(ogImageUrl)}" />
    <meta property="og:image:secure_url" content="${escapeAttr(ogImageUrl)}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttr(ogTitle)}" />
    <meta name="twitter:description" content="${escapeAttr(ogDescription)}" />
    <meta name="twitter:image" content="${escapeAttr(ogImageUrl)}" />
  `;

  if (!assetResponse.ok || !contentType.includes('text/html')) {
    return new Response(
      `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>${escapeAttr(
        ogTitle
      )}</title>${metaTags}</head><body></body></html>`,
      {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300'
        }
      }
    );
  }

  return new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(ogTitle);
      }
    })
    .on('meta[property^="og:"], meta[name^="twitter:"]', {
      element(el) {
        el.remove();
      }
    })
    .on('head', {
      element(el) {
        el.prepend(metaTags, { html: true });
      }
    })
    .transform(assetResponse);
}
