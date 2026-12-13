const VALID_THEMES = ['christmas', 'newyear', 'birthday', 'anniversary', 'rip'];

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const id = String(params.id || '').trim();
  const queryTheme = (url.searchParams.get('t') || '').toLowerCase();

  // Fetch '/' (NOT '/index.html') so Cloudflare Pretty URLs never returns a 308 redirect
  const rootUrl = new URL('/', url.origin);
  const assetResponse = await env.ASSETS.fetch(new Request(rootUrl));
  const contentType = assetResponse.headers.get('content-type') || '';

  const projectId = env.VITE_FIREBASE_PROJECT_ID || 'hornbill-greetings';
  let themeKey = VALID_THEMES.includes(queryTheme) ? queryTheme : 'christmas';
  let hasUploadedImage = false;

  if (id) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);
    try {
      const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/(default)/documents/greetings/${encodeURIComponent(id)}`;
      const fsRes = await fetch(docUrl, { signal: controller.signal });
      if (fsRes.ok) {
        const doc = await fsRes.json();
        const fields = doc.fields || {};
        const storedTheme = (
          fields.theme?.stringValue ||
          fields.themeId?.stringValue ||
          themeKey
        ).toLowerCase();
        if (VALID_THEMES.includes(storedTheme)) {
          themeKey = storedTheme;
        }
        const rawImg = fields.imageDataUrl?.stringValue || '';
        hasUploadedImage = /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(rawImg);
      }
    } catch (_) {
      // 1500ms timeout or fetch error: gracefully fall back to ?t= theme defaults
    } finally {
      clearTimeout(timeoutId);
    }
  }

  const ogSiteName = 'Hornbillaistudio';
  const ogTitle = 'Hornbillaistudio';
  const ogDescription = 'Digital Greetings';
  const ogImageUrl = hasUploadedImage
    ? `${url.origin}/og/${encodeURIComponent(id)}.jpg?t=${encodeURIComponent(themeKey)}`
    : `${url.origin}/og/${encodeURIComponent(themeKey)}.jpg`;

  const metaTags = `
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeAttr(ogSiteName)}" />
    <meta property="og:url" content="${escapeAttr(url.href)}" />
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
