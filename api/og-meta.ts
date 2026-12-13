interface ApiRequest {
  query: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => ApiResponse;
  send: (body: string) => void;
}

type ThemeKey = 'christmas' | 'newyear' | 'birthday' | 'anniversary' | 'rip';

interface ThemeOgMeta {
  title: string;
  description: string;
  image: string;
  isMemorial?: boolean;
}

const THEME_META: Record<ThemeKey, ThemeOgMeta> = {
  christmas: {
    title: 'Merry Christmas',
    description: 'Open your personalized Christmas digital greeting card.',
    image: '/og/christmas.png',
  },
  newyear: {
    title: 'Happy New Year',
    description: 'Open your personalized New Year digital greeting card.',
    image: '/og/newyear.png',
  },
  birthday: {
    title: 'Happy Birthday',
    description: 'Open your personalized Birthday digital greeting card.',
    image: '/og/birthday.png',
  },
  anniversary: {
    title: 'Happy Anniversary',
    description: 'Open your personalized Anniversary digital greeting card.',
    image: '/og/anniversary.png',
  },
  rip: {
    title: 'In Loving Memory',
    description: 'Open this memorial tribute card.',
    image: '/og/rip.png',
    isMemorial: true,
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getQueryString(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] || '';
  return param || '';
}

function normalizeTheme(raw: string): ThemeKey {
  if (raw in THEME_META) {
    return raw as ThemeKey;
  }
  return 'newyear';
}

interface FirestoreField {
  stringValue?: string;
}

interface FirestoreRestDoc {
  fields?: {
    themeId?: FirestoreField;
    title?: FirestoreField;
    recipientName?: FirestoreField;
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const id = getQueryString(req.query.id).replace(/[^A-Za-z0-9]/g, '');
  let themeKey = normalizeTheme(getQueryString(req.query.t));

  const hostHeader = getQueryString(req.headers['x-forwarded-host'] || req.headers.host);
  const protoHeader = getQueryString(req.headers['x-forwarded-proto']) || 'https';
  const origin = hostHeader
    ? `${protoHeader}://${hostHeader}`
    : 'https://greet.hornbillaistudio.in';

  let ogTitle = `${THEME_META[themeKey].title} - Hornbill Digital Greetings`;
  let ogDescription = THEME_META[themeKey].description;

  const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
  if (projectId && id) {
    try {
      const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/(default)/documents/greetings/${encodeURIComponent(id)}`;
      const response = await fetch(firestoreUrl, { method: 'GET' });
      if (response.ok) {
        const doc = (await response.json()) as FirestoreRestDoc;
        const docTheme = doc.fields?.themeId?.stringValue;
        const docTitle = doc.fields?.title?.stringValue;
        const docRecipient = doc.fields?.recipientName?.stringValue;

        if (docTheme) {
          themeKey = normalizeTheme(docTheme);
        }
        const meta = THEME_META[themeKey];
        const cleanTitle = docTitle || meta.title;
        ogTitle = docRecipient
          ? meta.isMemorial
            ? `${cleanTitle} - ${docRecipient}`
            : `${cleanTitle} - For ${docRecipient}`
          : `${cleanTitle} - Hornbill Digital Greetings`;
        ogDescription = meta.description;
      }
    } catch {
      // Gracefully fall back to ?t= theme defaults
    }
  }

  const imageUrl = `${origin}${THEME_META[themeKey].image}`;
  const pageUrl = `${origin}/g/${id}${req.query.t ? `?t=${themeKey}` : ''}`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(ogTitle)}</title>
    <meta name="description" content="${escapeHtml(ogDescription)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Hornbill Digital Greetings" />
    <meta property="og:url" content="${escapeHtml(pageUrl)}" />
    <meta property="og:title" content="${escapeHtml(ogTitle)}" />
    <meta property="og:description" content="${escapeHtml(ogDescription)}" />
    <meta property="og:image" content="${escapeHtml(imageUrl)}" />
    <meta property="og:image:secure_url" content="${escapeHtml(imageUrl)}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(ogTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(ogDescription)}" />
    <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />
  </head>
  <body>
    <p>${escapeHtml(ogTitle)}</p>
  </body>
</html>`;

  res
    .status(200)
    .setHeader('Content-Type', 'text/html; charset=utf-8')
    .setHeader('Cache-Control', 'public, max-age=300')
    .send(html);
}
