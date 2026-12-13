const VALID_THEMES = ['christmas', 'newyear', 'birthday', 'anniversary', 'rip'];

function decodeBase64ToUint8Array(base64) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const id = String(params.id || '')
    .replace(/\.jpe?g$/i, '')
    .trim();
  const queryTheme = (url.searchParams.get('t') || '').toLowerCase();

  const projectId = env.VITE_FIREBASE_PROJECT_ID || 'hornbill-greetings';
  let themeKey = VALID_THEMES.includes(queryTheme) ? queryTheme : 'christmas';
  let imageDataUrl = '';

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
        imageDataUrl = fields.imageDataUrl?.stringValue || '';
      }
    } catch (_) {
      // Fall back to static theme JPEG
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // If an uploaded JPEG/PNG card exists, decode base64 directly and return 200 OK
  if (imageDataUrl) {
    const match = imageDataUrl.match(/^data:(image\/(?:jpeg|jpg|png));base64,(.+)$/i);
    if (match) {
      try {
        const contentType =
          match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
        const bytes = decodeBase64ToUint8Array(match[2]);
        return new Response(bytes, {
          status: 200,
          headers: {
            'Content-Type': contentType,
            'Content-Length': String(bytes.byteLength),
            'Cache-Control': 'public, max-age=3600, s-maxage=3600'
          }
        });
      } catch (_) {
        // Fall through to static 1200x630 theme JPEG
      }
    }
  }

  // Stream real 1200x630 static JPEG directly with 200 OK (never a 302 redirect)
  const fallbackUrl = new URL(`/og/${themeKey}.jpg`, url.origin);
  const assetRes = await env.ASSETS.fetch(new Request(fallbackUrl));
  const jpgBuffer = await assetRes.arrayBuffer();
  return new Response(jpgBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(jpgBuffer.byteLength),
      'Cache-Control': 'public, max-age=3600, s-maxage=3600'
    }
  });
}
