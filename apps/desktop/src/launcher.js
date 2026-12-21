// Trang khởi động (chạy trong app): lưu địa chỉ máy chủ rồi chuyển sang app web KOTES.
const KEY = "kotes.server";

// Chữ theo ngôn ngữ của máy (navigator.language), mặc định tiếng Việt.
const TEXT = {
  vi: {
    intro: "Nhập địa chỉ máy chủ KOTES của bạn (vd https://lich.example.com). Lần sau app tự mở.",
    label: "Địa chỉ máy chủ",
    open: "Mở KOTES",
    invalid: "Địa chỉ không hợp lệ.",
    unreachable: "Không kết nối được máy chủ này.",
  },
  en: {
    intro:
      "Enter your KOTES server address (e.g. https://lich.example.com). Next time the app opens it directly.",
    label: "Server address",
    open: "Open KOTES",
    invalid: "That address isn't valid.",
    unreachable: "Couldn't reach this server.",
  },
  zh: {
    intro: "输入你的 KOTES 服务器地址（例如 https://lich.example.com）。下次 App 会自动打开。",
    label: "服务器地址",
    open: "打开 KOTES",
    invalid: "地址无效。",
    unreachable: "无法连接这个服务器。",
  },
  ja: {
    intro:
      "KOTES サーバーのアドレスを入力してください（例：https://lich.example.com）。次回からは自動で開きます。",
    label: "サーバーのアドレス",
    open: "KOTES を開く",
    invalid: "アドレスが正しくありません。",
    unreachable: "このサーバーに接続できません。",
  },
  ko: {
    intro:
      "KOTES 서버 주소를 입력하세요(예: https://lich.example.com). 다음부터는 앱이 바로 엽니다.",
    label: "서버 주소",
    open: "KOTES 열기",
    invalid: "주소가 올바르지 않습니다.",
    unreachable: "이 서버에 연결할 수 없습니다.",
  },
};
const lang = (navigator.language || "vi").slice(0, 2).toLowerCase();
const tx = TEXT[lang] ?? TEXT.en;
document.documentElement.lang = TEXT[lang] ? lang : "en";
document.getElementById("intro").textContent = tx.intro;
document.getElementById("url").setAttribute("aria-label", tx.label);
document.getElementById("open").textContent = tx.open;
const saved = localStorage.getItem(KEY);
const reset = new URLSearchParams(location.search).has("reset");
if (saved && !reset) location.replace(`${saved}/dashboard`);

const input = document.getElementById("url");
input.value = saved ?? "";
document.getElementById("f").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = document.getElementById("err");
  err.textContent = "";
  let url;
  try {
    url = new URL(input.value.trim());
    if (!["https:", "http:"].includes(url.protocol)) throw new Error();
  } catch {
    err.textContent = tx.invalid;
    return;
  }
  const base = url.origin;
  try {
    // no-cors: chỉ cần biết máy chủ có phản hồi (trang khởi động khác origin nên không đọc được nội dung).
    await fetch(`${base}/api/health`, { cache: "no-store", mode: "no-cors" });
  } catch {
    err.textContent = tx.unreachable;
    return;
  }
  localStorage.setItem(KEY, base);
  location.replace(`${base}/dashboard`);
});
