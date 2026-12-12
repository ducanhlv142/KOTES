// Trang khởi động (chạy trong app): lưu địa chỉ máy chủ rồi chuyển sang app web KOTES.
const KEY = "kotes.server";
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
    err.textContent = "Địa chỉ không hợp lệ.";
    return;
  }
  const base = url.origin;
  try {
    // no-cors: chỉ cần biết máy chủ có phản hồi (trang khởi động khác origin nên không đọc được nội dung).
    await fetch(`${base}/api/health`, { cache: "no-store", mode: "no-cors" });
  } catch {
    err.textContent = "Không kết nối được máy chủ này.";
    return;
  }
  localStorage.setItem(KEY, base);
  location.replace(`${base}/dashboard`);
});
