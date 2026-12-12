/* EMAIL — sends invites and reminders.
 *
 * Works with either free email service, chosen by which key is set in the host's environment:
 *   BREVO_API_KEY   Brevo (brevo.com): free plan 300 emails a day. Only needs your own email address verified as the sender.
 *   RESEND_API_KEY  Resend (resend.com): free plan 100 emails a day. Needs a domain you own verified first.
 *   MAIL_FROM       the sender address (must be the one verified with the service), e.g. academy@gmail.com
 *   MAIL_FROM_NAME  the sender name shown in inboxes. Default "Games for All Graders".
 * With no key set nothing is sent: the admin portal then shows each message with a button that opens it in the
 * admin's own email app, ready to send. */
"use strict";

function createMailer({ log = console.log } = {}) {
  const BREVO = process.env.BREVO_API_KEY || "";
  const RESEND = process.env.RESEND_API_KEY || "";
  const FROM = process.env.MAIL_FROM || "";
  const FROM_NAME = process.env.MAIL_FROM_NAME || "Games for All Graders";
  const provider = BREVO && FROM ? "brevo" : RESEND && FROM ? "resend" : "none";

  async function send({ to, name, subject, html, text }) {
    if (provider === "none") return { ok: false, provider, error: "Email sending is not set up (no BREVO_API_KEY or RESEND_API_KEY, or no MAIL_FROM)." };
    try {
      let r;
      if (provider === "brevo") {
        r = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST", headers: { "api-key": BREVO, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ sender: { email: FROM, name: FROM_NAME }, to: [{ email: to, name: name || undefined }], subject, htmlContent: html, textContent: text })
        });
      } else {
        r = await fetch("https://api.resend.com/emails", {
          method: "POST", headers: { Authorization: "Bearer " + RESEND, "Content-Type": "application/json" },
          body: JSON.stringify({ from: `${FROM_NAME} <${FROM}>`, to: [to], subject, html, text })
        });
      }
      if (!r.ok) throw new Error(r.status + " " + (await r.text()).slice(0, 200));
      return { ok: true, provider };
    } catch (e) {
      log("Email to " + to.replace(/^(.).*@/, "$1…@") + " failed:", e.message);
      return { ok: false, provider, error: e.message };
    }
  }
  return { send, provider, from: FROM };
}

module.exports = { createMailer };
