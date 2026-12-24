// Email chứa mã và link đăng nhập, theo ngôn ngữ người dùng (thay mẫu tiếng Anh mặc định của Auth.js).

import type { Locale } from "@/core/i18n";

interface SigninText {
  subject: (code: string) => string;
  intro: string;
  link: string;
  button: string;
  ignore: string;
}

const TEXT: Record<Locale, SigninText> = {
  vi: {
    subject: (code) => `${code} là mã đăng nhập KOTES`,
    intro: "Gõ mã này vào trang đăng nhập KOTES. Mã có hạn 15 phút.",
    link: "Hoặc bấm nút dưới đây (link dùng một lần, hạn 24 giờ):",
    button: "Đăng nhập KOTES",
    ignore: "Nếu bạn không yêu cầu đăng nhập, cứ bỏ qua email này.",
  },
  en: {
    subject: (code) => `${code} is your KOTES sign-in code`,
    intro: "Type this code on the KOTES sign-in page. It expires in 15 minutes.",
    link: "Or use the button below (works once, expires in 24 hours):",
    button: "Sign in to KOTES",
    ignore: "If you didn't ask to sign in, you can ignore this email.",
  },
  zh: {
    subject: (code) => `${code} 是你的 KOTES 登录验证码`,
    intro: "在 KOTES 登录页面输入此验证码，15分钟内有效。",
    link: "或点击下面的按钮（只能使用一次，24小时后失效）：",
    button: "登录 KOTES",
    ignore: "如果不是你本人申请登录，请忽略这封邮件。",
  },
  ja: {
    subject: (code) => `${code} は KOTES のログインコードです`,
    intro: "KOTES のログインページにこのコードを入力してください。15分間有効です。",
    link: "または下のボタンをタップしてください（1回限り、24時間有効）：",
    button: "KOTES にログイン",
    ignore: "ログインを依頼していない場合は、このメールを無視してください。",
  },
  ko: {
    subject: (code) => `KOTES 로그인 코드: ${code}`,
    intro: "KOTES 로그인 페이지에 이 코드를 입력하세요. 15분 동안 유효합니다.",
    link: "또는 아래 버튼을 누르세요(한 번만 사용, 24시간 유효):",
    button: "KOTES 로그인",
    ignore: "로그인을 요청하지 않았다면 이 메일은 무시하셔도 됩니다.",
  },
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function signinEmail(locale: Locale, url: string, host: string, code: string) {
  const t = TEXT[locale];
  const text = `${code}\n\n${t.intro}\n\n${t.link}\n${url}\n\n${t.ignore}\n`;
  const html = `<!doctype html><html lang="${locale}"><body style="margin:0;background:#080b12;padding:32px 16px;font-family:system-ui,-apple-system,'Segoe UI',sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:480px;background:#0f131d;border:1px solid #232939;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td style="padding:28px">
<p style="margin:0 0 8px;color:#ffffff;font-size:34px;font-weight:800;letter-spacing:8px">${esc(code)}</p>
<p style="margin:0 0 24px;color:#f3ecd8;font-size:16px;line-height:1.55">${esc(t.intro)}</p>
<p style="margin:0 0 12px;color:#9aa1b8;font-size:14px;line-height:1.5">${esc(t.link)}</p>
<p style="margin:0 0 24px"><a href="${esc(url)}" style="display:inline-block;background:#7357ff;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">${esc(t.button)}</a></p>
<p style="margin:0;color:#9aa1b8;font-size:13px;line-height:1.5">${esc(t.ignore)}</p>
</td></tr></table>
<p style="color:#646b80;font-size:12px;margin-top:16px">${esc(host)}</p>
</td></tr></table></body></html>`;
  return { subject: t.subject(code), text, html };
}
