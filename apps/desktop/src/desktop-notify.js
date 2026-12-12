// Nạp vào mọi trang của cửa sổ KOTES (initialization script).
// Khi đang ở trang web KOTES và đã đăng nhập: mỗi 10 phút đọc lịch hôm nay, sau 7 giờ sáng
// hiện thông báo máy tính cho sự kiện riêng và ngày nghỉ lễ của hôm nay (mỗi thứ một lần mỗi ngày).
(() => {
  if (window.top !== window) return;
  if (!/^https?:$/.test(location.protocol) || location.hostname === "tauri.localhost") return;
  const n = window.__TAURI__ && window.__TAURI__.notification;
  if (!n) return;
  const SENT = "kotes.desktop.notified";
  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(SENT) || "{}");
    } catch {
      return {};
    }
  };
  async function tick() {
    if (new Date().getHours() < 7) return;
    let data;
    try {
      const res = await fetch("/api/agenda?days=1", { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) return; // chưa đăng nhập
      data = await res.json();
    } catch {
      return;
    }
    const today = data.from && `${data.from.year}-${String(data.from.month).padStart(2, "0")}-${String(data.from.day).padStart(2, "0")}`;
    const sent = read();
    for (const k of Object.keys(sent)) if (!k.startsWith(today)) delete sent[k];
    const items = (data.items || []).filter((i) => i.source === "event" || i.category === "public");
    let granted = await n.isPermissionGranted();
    if (!granted && items.length) granted = (await n.requestPermission()) === "granted";
    if (!granted) return;
    for (const i of items) {
      const key = `${today}|${i.source}|${i.ref}`;
      if (sent[key]) continue;
      n.sendNotification({ title: `Hôm nay: ${i.title}`, body: i.label || "KOTES nhắc bạn" });
      sent[key] = 1;
    }
    localStorage.setItem(SENT, JSON.stringify(sent));
  }
  setTimeout(tick, 5000);
  setInterval(tick, 10 * 60 * 1000);
})();
