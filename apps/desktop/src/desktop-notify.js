// Nạp vào mọi trang của cửa sổ KOTES (initialization script).
// Khi đang ở trang web KOTES và đã đăng nhập: mỗi 10 phút đọc lịch hôm nay, sau 7 giờ sáng
// hiện thông báo máy tính cho sự kiện riêng và ngày nghỉ lễ của hôm nay (mỗi thứ một lần mỗi ngày).
(() => {
  if (window.top !== window) return;
  if (!/^https?:$/.test(location.protocol) || location.hostname === "tauri.localhost") return;
  const n = window.__TAURI__ && window.__TAURI__.notification;
  if (!n) return;
  const SENT = "kotes.desktop.notified";
  // Theo ngôn ngữ trang web KOTES đang hiển thị (thẻ <html lang>).
  const TEXT = {
    vi: { today: "Hôm nay", fallback: "KOTES nhắc bạn" },
    en: { today: "Today", fallback: "A reminder from KOTES" },
    zh: { today: "今天", fallback: "KOTES 提醒你" },
    ja: { today: "今日", fallback: "KOTES からのお知らせ" },
    ko: { today: "오늘", fallback: "KOTES 알림" },
  };
  const lang = () => {
    const l = (document.documentElement.lang || "vi").slice(0, 2).toLowerCase();
    return TEXT[l] ? l : "vi";
  };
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
      const res = await fetch(`/api/agenda?days=1&lang=${lang()}`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) return; // chưa đăng nhập
      data = await res.json();
    } catch {
      return;
    }
    const today =
      data.from &&
      `${data.from.year}-${String(data.from.month).padStart(2, "0")}-${String(data.from.day).padStart(2, "0")}`;
    const sent = read();
    for (const k of Object.keys(sent)) if (!k.startsWith(today)) delete sent[k];
    const items = (data.items || []).filter((i) => i.source === "event" || i.category === "public");
    let granted = await n.isPermissionGranted();
    if (!granted && items.length) granted = (await n.requestPermission()) === "granted";
    if (!granted) return;
    const tx = TEXT[lang()];
    for (const i of items) {
      const key = `${today}|${i.source}|${i.ref}`;
      if (sent[key]) continue;
      n.sendNotification({ title: `${tx.today}: ${i.title}`, body: i.label || tx.fallback });
      sent[key] = 1;
    }
    localStorage.setItem(SENT, JSON.stringify(sent));
  }
  setTimeout(tick, 5000);
  setInterval(tick, 10 * 60 * 1000);
})();
