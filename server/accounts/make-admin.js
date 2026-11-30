/* Make an existing email+password account an admin from the command line (Google admins use ADMIN_EMAILS instead).
 *   node server/accounts/make-admin.js someone@example.com
 * Uses the same settings as the server (UPSTASH_REDIS_REST_URL/TOKEN or DATA_FILE). On Render: Shell tab. */
"use strict";
const { openStore, createAccounts } = require("./store.js");
(async () => {
  const email = String(process.argv[2] || "").trim().toLowerCase();
  if (!email) { console.log("Usage: node server/accounts/make-admin.js someone@example.com"); process.exit(1); }
  const accounts = createAccounts(openStore());
  const u = await accounts.findByEmail(email);
  if (!u) { console.log("No account with that email yet. Ask them to sign in once first."); process.exit(1); }
  u.role = "admin";
  await accounts.saveUser(u);
  setTimeout(() => { console.log(`${u.email} is now an admin.`); process.exit(0); }, 400); // lets the file store finish writing
})().catch((e) => { console.error(e.message); process.exit(1); });
