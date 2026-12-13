import { ImageResponse } from '@cloudflare/pages-plugin-vercel-og/api';

const THEMES = {
  christmas: {
    label: 'Christmas',
    vibe: "Season's Greetings",
    cardBg: '#FFFDF9',
    ogBgFrom: '#F7FAF7',
    borderColor: '#15803D',
    secondaryBorder: '#991B1B',
    accentColor: '#15803D',
    badgeBg: '#DCFCE7',
    badgeText: '#166534',
    defaultTitle: 'Merry Christmas',
    defaultMessage: 'Wishing you and your family warmth, peace, and joy this Christmas season.',
    closing: 'Warm festive wishes,',
    isRip: false
  },
  newyear: {
    label: 'New Year',
    vibe: 'Cheers to a Bright New Year',
    cardBg: '#FFFDF7',
    ogBgFrom: '#FFF9EC',
    borderColor: '#B45309',
    secondaryBorder: '#D97706',
    accentColor: '#B45309',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    defaultTitle: 'Happy New Year',
    defaultMessage: 'May the coming year bring good health, new blessings, and bright moments every day.',
    closing: 'Best wishes for the year ahead,',
    isRip: false
  },
  birthday: {
    label: 'Birthday',
    vibe: 'A Special Birthday Wish',
    cardBg: '#FFFDF8',
    ogBgFrom: '#FFF6ED',
    borderColor: '#C2410C',
    secondaryBorder: '#D97706',
    accentColor: '#C2410C',
    badgeBg: '#FFEDD5',
    badgeText: '#9A3412',
    defaultTitle: 'Happy Birthday',
    defaultMessage: 'Wishing you a wonderful year ahead filled with happiness, laughter, and good health.',
    closing: 'Warm birthday wishes,',
    isRip: false
  },
  anniversary: {
    label: 'Anniversary',
    vibe: 'Celebrating Love & Togetherness',
    cardBg: '#FFFBF9',
    ogBgFrom: '#FDF2F4',
    borderColor: '#881337',
    secondaryBorder: '#B45309',
    accentColor: '#881337',
    badgeBg: '#FFE4E6',
    badgeText: '#881337',
    defaultTitle: 'Happy Anniversary',
    defaultMessage: 'Celebrating your love and the beautiful journey you share together.',
    closing: 'With love and best wishes,',
    isRip: false
  },
  rip: {
    label: 'In Loving Memory',
    vibe: 'In Peaceful Remembrance',
    cardBg: '#FAF8F5',
    ogBgFrom: '#FAF8F5',
    borderColor: '#78716C',
    secondaryBorder: '#92400E',
    accentColor: '#57534E',
    badgeBg: '#E7E2DA',
    badgeText: '#44403C',
    defaultTitle: 'In Loving Memory',
    defaultMessage: 'With deepest sympathy and prayers. May their soul rest in eternal peace.',
    closing: 'With deepest sympathy,',
    isRip: true
  }
};

function h(type, style, children) {
  return {
    type,
    props: {
      style,
      children
    }
  };
}

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const id = String(params.id || '').trim();
  const queryTheme = (url.searchParams.get('t') || '').toLowerCase();

  const projectId = env.VITE_FIREBASE_PROJECT_ID || 'hornbill-greetings';
  let themeKey = THEMES[queryTheme] ? queryTheme : 'christmas';
  let title = '';
  let recipient = '';
  let sender = '';
  let message = '';
  let imageDataUrl = '';

  if (id) {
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
        if (THEMES[storedTheme]) {
          themeKey = storedTheme;
        }
        title = fields.title?.stringValue || '';
        recipient = fields.recipientName?.stringValue || fields.recipient?.stringValue || '';
        sender = fields.senderName?.stringValue || fields.sender?.stringValue || '';
        message = fields.message?.stringValue || '';
        const rawImg = fields.imageDataUrl?.stringValue || '';
        if (rawImg.startsWith('data:image/jpeg') || rawImg.startsWith('data:image/png')) {
          imageDataUrl = rawImg;
        }
      }
    } catch (_) {
      // Use theme defaults
    }
  }

  const theme = THEMES[themeKey] || THEMES.christmas;
  const displayTitle = (title || theme.defaultTitle).slice(0, 64);
  const displayRecipient = (recipient || (theme.isRip ? 'Beloved Soul' : 'Dear Friend')).slice(0, 48);
  const displayMessage = (message || theme.defaultMessage).slice(0, 175);
  const displaySender = (sender || 'Hornbill Digital Greetings').slice(0, 48);

  const recipientLine = theme.isRip
    ? `In Loving Memory Of ${displayRecipient}`
    : `For ${displayRecipient}`;

  try {
    const photoColumn = imageDataUrl
      ? [
          h(
            'div',
            {
              display: 'flex',
              width: '350px',
              height: '100%',
              borderRadius: '22px',
              overflow: 'hidden',
              border: `4px solid ${theme.borderColor}`,
              backgroundColor: '#FAF6F0',
              marginRight: '26px'
            },
            [
              {
                type: 'img',
                props: {
                  src: imageDataUrl,
                  width: 350,
                  height: 522,
                  style: {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }
                }
              }
            ]
          )
        ]
      : [];

    const cardTree = h(
      'div',
      {
        display: 'flex',
        width: '1200px',
        height: '630px',
        backgroundColor: '#FAF7F2',
        padding: '32px'
      },
      [
        h(
          'div',
          {
            display: 'flex',
            flexDirection: 'row',
            width: '100%',
            height: '100%',
            backgroundColor: theme.cardBg,
            borderRadius: '32px',
            border: `8px solid ${theme.borderColor}`,
            padding: '22px'
          },
          [
            ...photoColumn,
            h(
              'div',
              {
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flex: 1,
                height: '100%',
                borderRadius: '22px',
                border: `3px solid ${theme.secondaryBorder}`,
                backgroundColor: theme.ogBgFrom,
                padding: '34px 40px'
              },
              [
                h(
                  'div',
                  {
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%'
                  },
                  [
                    h(
                      'div',
                      {
                        display: 'flex',
                        backgroundColor: theme.badgeBg,
                        color: theme.badgeText,
                        fontSize: '22px',
                        fontWeight: 700,
                        padding: '10px 24px',
                        borderRadius: '999px'
                      },
                      theme.label
                    ),
                    h(
                      'div',
                      {
                        display: 'flex',
                        fontSize: '20px',
                        fontWeight: 700,
                        color: '#786B63'
                      },
                      theme.vibe
                    )
                  ]
                ),
                h(
                  'div',
                  {
                    display: 'flex',
                    flexDirection: 'column'
                  },
                  [
                    h(
                      'div',
                      {
                        display: 'flex',
                        fontSize: '28px',
                        fontWeight: 700,
                        color: theme.accentColor,
                        marginBottom: '12px'
                      },
                      recipientLine
                    ),
                    h(
                      'div',
                      {
                        display: 'flex',
                        fontSize: imageDataUrl ? '44px' : '54px',
                        fontWeight: 800,
                        color: '#1C1917',
                        lineHeight: 1.15,
                        marginBottom: '14px'
                      },
                      displayTitle
                    ),
                    h(
                      'div',
                      {
                        display: 'flex',
                        fontSize: '25px',
                        fontWeight: 500,
                        color: '#2C221E',
                        lineHeight: 1.4
                      },
                      displayMessage
                    )
                  ]
                ),
                h(
                  'div',
                  {
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                    width: '100%',
                    borderTop: `2px solid ${theme.borderColor}`,
                    paddingTop: '18px'
                  },
                  [
                    h(
                      'div',
                      {
                        display: 'flex',
                        flexDirection: 'column'
                      },
                      [
                        h(
                          'div',
                          {
                            display: 'flex',
                            fontSize: '18px',
                            fontWeight: 600,
                            color: '#786B63',
                            marginBottom: '4px'
                          },
                          theme.closing
                        ),
                        h(
                          'div',
                          {
                            display: 'flex',
                            fontSize: '26px',
                            fontWeight: 800,
                            color: '#1C1917'
                          },
                          displaySender
                        )
                      ]
                    ),
                    h(
                      'div',
                      {
                        display: 'flex',
                        fontSize: '20px',
                        fontWeight: 700,
                        color: theme.borderColor
                      },
                      'greet.hornbillaistudio.in'
                    )
                  ]
                )
              ]
            )
          ]
        )
      ]
    );

    return new ImageResponse(cardTree, {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=3600'
      }
    });
  } catch (_) {
    // Stream static 1200x630 theme PNG directly with 200 OK (no 302 redirect, which WhatsApp drops)
    const fallbackUrl = new URL(`/og/${themeKey}.png`, url.origin);
    const assetRes = await env.ASSETS.fetch(new Request(fallbackUrl));
    return new Response(assetRes.body, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600'
      }
    });
  }
}