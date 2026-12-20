interface Env {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_ADMIN_CHAT_ID?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
}

function escapeHtml(input: unknown): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const { request, env } = context;
  const botToken = env.TELEGRAM_BOT_TOKEN;
  const adminChatId = env.TELEGRAM_ADMIN_CHAT_ID;

  if (!botToken || !adminChatId) {
    return new Response(JSON.stringify({ ok: false, reason: 'not_configured' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;

    // Optional Telegram webhook secret validation for callback updates
    if (body.callback_query) {
      const secretHeader = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
      if (env.TELEGRAM_WEBHOOK_SECRET && secretHeader !== env.TELEGRAM_WEBHOOK_SECRET) {
        return new Response(JSON.stringify({ ok: false }), { status: 403 });
      }
      const cb = body.callback_query as { id?: string; data?: string };
      const data = String(cb.data || '');
      const statusMsg = data.startsWith('approve:')
        ? 'Approved — please verify in Admin panel.'
        : data.startsWith('reject:')
          ? 'Marked to reject — please confirm in Admin panel.'
          : 'Received.';

      if (cb.id) {
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: cb.id,
            text: statusMsg,
          }),
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // New business submission notification
    const bizId = escapeHtml(body.id);
    const name = escapeHtml(body.name);
    const city = escapeHtml(body.city);
    const category = escapeHtml(body.category);
    const description = escapeHtml(body.description);

    const text = [
      '<b>New Local Business Submission</b>',
      `<b>Name:</b> ${name}`,
      `<b>City:</b> ${city}`,
      `<b>Category:</b> ${category}`,
      `<b>About:</b> ${description}`,
      `<b>ID:</b> <code>${bizId}</code>`,
    ].join('\n');

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: adminChatId,
        text,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [
              { text: 'Approve', callback_data: `approve:${bizId}` },
              { text: 'Reject', callback_data: `reject:${bizId}` },
            ],
            [
              { text: 'Open Admin', url: 'https://greet.hornbillaistudio.in/local' },
            ],
          ],
        },
      }),
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
