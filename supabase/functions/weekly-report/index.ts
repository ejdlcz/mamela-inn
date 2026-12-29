// Supabase Edge Function: weekly-report
//
// Run it once a day. It sends only when due (Admin Settings: daily, weekly,
// every 2 weeks, monthly or off). Emails the stays since the last report to every recipient in the `settings` table
// (owner_email + recipient_emails) as an Excel attachment, via Resend.
//
// Included rows: status 'active' or 'completed' whose time_in is in that period. Reservations (scheduled) and cancelled bookings are left out — this
// is the same rule the in-app Reports tab uses.
//
// Deploy:    supabase functions deploy weekly-report
// Secrets:   supabase secrets set RESEND_API_KEY=re_xxx \
//              SENDER_EMAIL="Mamela's Inn <reports@yourdomain.com>"
//            optional: REPORT_TIMEZONE=Asia/Manila  CRON_SECRET=some-long-random-string
// Schedule:  Dashboard -> Edge Functions -> weekly-report -> Schedules
//            (or supabase/cron/weekly_report.sql.template)
//
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.
// If CRON_SECRET is set, callers must also send header  x-cron-secret: <value>.

import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as XLSX from 'npm:xlsx@0.18.5';
import { isDue, periodStart, type Frequency } from './schedule.ts';

interface Txn {
  ref: string;
  guest_name: string;
  room_ids: string[];
  hours: number;
  time_in: string;
  time_out: string;
  payment_method: string;
  total_amount: number;
  status: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

Deno.serve(async (req) => {
  try {
    const cronSecret = Deno.env.get('CRON_SECRET');
    if (!cronSecret || req.headers.get('x-cron-secret') !== cronSecret) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (!resendKey) return json({ error: 'RESEND_API_KEY secret is not set.' }, 500);
    const sender = Deno.env.get('SENDER_EMAIL') ?? "Mamela's Inn <onboarding@resend.dev>";
    const tz = Deno.env.get('REPORT_TIMEZONE') ?? 'Asia/Manila';

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const settingsRes = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
    if (settingsRes.error) throw settingsRes.error;
    const settings = settingsRes.data;

    const now = new Date();
    const frequency: Frequency = settings?.report_frequency ?? 'weekly';
    const lastSent = settings?.report_last_sent_at ? new Date(settings.report_last_sent_at) : null;
    if (!isDue(frequency, lastSent, now, tz)) {
      return json({ skipped: true, reason: 'Not due yet, or emailing is off.' });
    }
    const since = lastSent ?? periodStart(frequency, now);

    const recipients = [
      ...new Set([settings?.owner_email, ...(settings?.recipient_emails ?? [])].filter(Boolean)),
    ] as string[];
    if (recipients.length === 0) {
      return json({ skipped: true, reason: 'No recipient emails configured in Admin Settings.' });
    }

    // Supabase returns at most 1000 rows per request, so read in pages.
    const rows: Txn[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .in('status', ['active', 'completed'])
        .gte('time_in', since.toISOString())
        .lt('time_in', now.toISOString())
        .order('time_in', { ascending: false })
        .order('ref')
        .range(from, from + 999);
      if (error) throw error;
      rows.push(...((data ?? []) as Txn[]));
      if ((data?.length ?? 0) < 1000) break;
    }
    const fmt = (iso: string) => new Date(iso).toLocaleString('en-PH', { timeZone: tz });
    const sheetRows = rows.map((t) => ({
      'Reference #': t.ref,
      'Date & Time In': fmt(t.time_in),
      'Date & Time Out': fmt(t.time_out),
      'Guest Name': t.guest_name,
      'Room(s)': t.room_ids.join(', '),
      'Duration (hrs)': Number(t.hours),
      'Payment Method': t.payment_method,
      'Total Amount': Number(t.total_amount),
      Status: t.status === 'active' ? 'Active' : 'Completed',
    }));

    // Excel attachment (falls back to CSV if the spreadsheet library misbehaves).
    const stamp = new Date().toISOString().slice(0, 10);
    let attachment: { filename: string; content: string };
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheetRows), 'Report');
      attachment = {
        filename: `report-${stamp}.xlsx`,
        content: XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }),
      };
    } catch {
      const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(sheetRows));
      attachment = {
        filename: `report-${stamp}.csv`,
        content: btoa(unescape(encodeURIComponent(csv))),
      };
    }

    const revenue = rows.reduce((sum, t) => sum + (Number(t.total_amount) || 0), 0);
    const innName = escapeHtml(settings?.inn_name ?? "Mamela's Inn");

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: sender,
        to: recipients,
        subject: `${settings?.inn_name ?? "Mamela's Inn"} — Transaction Report`,
        html: `
          <p>Hi,</p>
          <p>Here is the ${innName} report from ${fmt(since.toISOString())} to ${fmt(now.toISOString())}.</p>
          <ul>
            <li><strong>Stays:</strong> ${rows.length}</li>
            <li><strong>Total revenue:</strong> ₱${revenue.toLocaleString('en-PH')}</li>
          </ul>
          <p>The full breakdown is attached as a spreadsheet.</p>`,
        attachments: [attachment],
      }),
    });

    if (!emailRes.ok) {
      throw new Error(`Resend API error (${emailRes.status}): ${await emailRes.text()}`);
    }
    const saved = await supabase
      .from('settings')
      .update({ report_last_sent_at: now.toISOString() })
      .eq('id', 1);
    if (saved.error) throw saved.error;
    return json({ sent: true, recipients, stays: rows.length });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
