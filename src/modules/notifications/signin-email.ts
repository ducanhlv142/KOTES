// Email chứa link đăng nhập, theo ngôn ngữ người dùng (thay mẫu tiếng Anh mặc định của Auth.js).

import type { Locale } from "@/core/i18n";

interface SigninText {
  subject: (host: string) => string;
  intro: string;
  button: string;
  iphone: string;
  ignore: string;
}

const TEXT: Record<Locale, SigninText> = {
  vi: {
    subject: (host) => `Đăng nhập KOTES (${host})`,
    intro: "Bấm nút dưới đây để đăng nhập KOTES. Link dùng được một lần và hết hạn sau 24 giờ.",
    button: "Đăng nhập KOTES",
    iphone:
      "Dùng KOTES trên Màn hình chính iPhone? Giữ vào nút, chọn Sao chép liên kết rồi dán vào ô “Dán link đăng nhập” trong app.",
    ignore: "Nếu bạn không yêu cầu đăng nhập, cứ bỏ qua email này.",
  },
  en: {
    subject: (host) => `Sign in to KOTES (${host})`,
    intro: "Tap the button below to sign in to KOTES. The link works once and expires in 24 hours.",
    button: "Sign in to KOTES",
    iphone:
      "Using KOTES from the iPhone Home Screen? Press and hold the button, choose Copy Link and paste it into the “Paste the sign-in link” box in the app.",
    ignore: "If you didn't ask to sign in, you can ignore this email.",
  },
  zh: {
    subject: (host) => `登录 KOTES（${host}）`,
    intro: "点击下面的按钮登录 KOTES。链接只能使用一次，24小时后失效。",
    button: "登录 KOTES",
    iphone:
      "在 iPhone 主屏幕上使用 KOTES？长按按钮，选择“拷贝链接”，再粘贴到 App 里的“粘贴登录链接”框中。",
    ignore: "如果不是你本人申请登录，请忽略这封邮件。",
  },
  ja: {
    subject: (host) => `KOTES へのログイン（${host}）`,
    intro:
      "下のボタンをタップして KOTES にログインしてください。リンクは1回限り有効で、24時間で期限切れになります。",
    button: "KOTES にログイン",
    iphone:
      "iPhone のホーム画面から KOTES をお使いですか？ボタンを長押しして「リンクをコピー」を選び、アプリの「ログインリンクを貼り付け」欄に貼り付けてください。",
    ignore: "ログインを依頼していない場合は、このメールを無視してください。",
  },
  ko: {
    subject: (host) => `KOTES 로그인 (${host})`,
    intro: "아래 버튼을 눌러 KOTES에 로그인하세요. 링크는 한 번만 쓸 수 있고 24시간 뒤 만료됩니다.",
    button: "KOTES 로그인",
    iphone:
      "iPhone 홈 화면에서 KOTES를 쓰고 있나요? 버튼을 길게 눌러 ‘링크 복사’를 고른 뒤 앱의 ‘로그인 링크 붙여넣기’ 칸에 붙여 넣으세요.",
    ignore: "로그인을 요청하지 않았다면 이 메일은 무시하셔도 됩니다.",
  },
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function signinEmail(locale: Locale, url: string, host: string) {
  const t = TEXT[locale];
  const text = `${t.intro}\n\n${url}\n\n${t.iphone}\n\n${t.ignore}\n`;
  const html = `<!doctype html><html lang="${locale}"><body style="margin:0;background:#080b12;padding:32px 16px;font-family:system-ui,-apple-system,'Segoe UI',sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:480px;background:#0f131d;border:1px solid #232939;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td style="padding:28px">
<p style="margin:0 0 20px;color:#f3ecd8;font-size:16px;line-height:1.55">${esc(t.intro)}</p>
<p style="margin:0 0 24px"><a href="${esc(url)}" style="display:inline-block;background:#7357ff;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">${esc(t.button)}</a></p>
<p style="margin:0 0 12px;color:#9aa1b8;font-size:13px;line-height:1.5">${esc(t.iphone)}</p>
<p style="margin:0;color:#9aa1b8;font-size:13px;line-height:1.5">${esc(t.ignore)}</p>
</td></tr></table>
<p style="color:#646b80;font-size:12px;margin-top:16px">${esc(host)}</p>
</td></tr></table></body></html>`;
  return { subject: t.subject(host), text, html };
}
