// Đăng ký webhook cho bot: node --env-file=.env scripts/telegram-webhook.mjs
const { TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, AUTH_URL } = process.env;
if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_WEBHOOK_SECRET || !AUTH_URL) {
  console.error("Cần TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET và AUTH_URL (https) trong .env");
  process.exit(1);
}
const url = new URL("/api/telegram/webhook", AUTH_URL).toString();
const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    url,
    secret_token: TELEGRAM_WEBHOOK_SECRET,
    allowed_updates: ["message"],
    drop_pending_updates: true,
  }),
});
console.log(url, await res.json());
