const THEME_DEFAULTS = {
  christmas: {
    label: 'Christmas',
    title: 'Merry Christmas',
    message: 'Wishing you and your family warmth, peace, and joy this Christmas season.'
  },
  newyear: {
    label: 'New Year',
    title: 'Happy New Year',
    message: 'May the coming year bring good health, new blessings, and bright moments every day.'
  },
  birthday: {
    label: 'Birthday',
    title: 'Happy Birthday',
    message: 'Wishing you a wonderful year ahead filled with happiness, laughter, and good health.'
  },
  anniversary: {
    label: 'Anniversary',
    title: 'Happy Anniversary',
    message: 'Celebrating your love and the beautiful journey you share together.'
  },
  rip: {
    label: 'In Loving Memory',
    title: 'In Loving Memory',
    message: 'With deepest sympathy and prayers. May their soul rest in eternal peace.'
  }
};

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

  // Fetch root index.html directly so Cloudflare _redirects never bypasses this function
  const indexUrl = new URL('/index.html', url.origin);
  const assetResponse = await env.ASSETS.fetch(new Request(indexUrl, request));
  const contentType = assetResponse.headers.get('content-type') || '';
  if (!contentType.includes('text/html') || !id) {
    return assetResponse;
  }

  const projectId = env.VITE_FIREBASE_PROJECT_ID || 'hornbill-greetings';
  let themeKey = THEME_DEFAULTS[queryTheme] ? queryTheme : 'christmas';
  let title = '';
  let recipient = '';
  let sender = '';
  let message = '';
  let hasUploadedImage = false;

  try {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents/greetings/${encodeURIComponent(id)}`;
    const fsRes = await fetch(docUrl);
    if (fsRes.ok) {
      const doc = await fsRes.json();
      const fields = doc.fields || {};
      const storedTheme = (
        fields.theme?.stringValue ||
        fields.themeId?.stringValue ||
        themeKey
      ).toLowerCase();
      if (THEME_DEFAULTS[storedTheme]) {
        themeKey = storedTheme;
      }
      title = fields.title?.stringValue || '';
      recipient = fields.recipientName?.stringValue || fields.recipient?.stringValue || '';
      sender = fields.senderName?.stringValue || fields.sender?.stringValue || '';
      message = fields.message?.stringValue || '';
      const rawImg = fields.imageDataUrl?.stringValue || '';
      hasUploadedImage = /^data:image\/(jpeg|jpg|png);base64,/i.test(rawImg);
    }
  } catch (_) {
    // Use theme defaults
  }

  const ogSiteName = 'Hornbillaistudio';
  const ogTitle = 'Hornbillaistudio';
  const ogDescription = 'Digital Greetings';
  const ogImageUrl = `${url.origin}/og/${encodeURIComponent(id)}?t=${encodeURIComponent(themeKey)}`;
  const dimensionMeta = hasUploadedImage
    ? ''
    : `
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />`;

  const metaTags = `
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeAttr(ogSiteName)}" />
    <meta property="og:url" content="${escapeAttr(url.href)}" />
    <meta property="og:title" content="${escapeAttr(ogTitle)}" />
    <meta property="og:description" content="${escapeAttr(ogDescription)}" />
    <meta property="og:image" content="${escapeAttr(ogImageUrl)}" />
    <meta property="og:image:secure_url" content="${escapeAttr(ogImageUrl)}" />${dimensionMeta}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttr(ogTitle)}" />
    <meta name="twitter:description" content="${escapeAttr(ogDescription)}" />
    <meta name="twitter:image" content="${escapeAttr(ogImageUrl)}" />
  `;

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
        el.append(metaTags, { html: true });
      }
    })
    .transform(assetResponse);
}