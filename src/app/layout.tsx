import type { Metadata, Viewport } from "next";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-700.css";
import "@fontsource/be-vietnam-pro/vietnamese-800.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/latin-700.css";
import "@fontsource/be-vietnam-pro/latin-800.css";
import "@fontsource/be-vietnam-pro/vietnamese-400-italic.css";
import "@fontsource/be-vietnam-pro/latin-400-italic.css";
import "./globals.css";
import { ServiceWorker } from "@/components/service-worker";
import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";
import { HTML_LANG } from "@/core/i18n";
import { getAppearance } from "@/lib/appearance";
import { SeasonLayer } from "@/components/season-layer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: { default: "KOTES", template: "%s — KOTES" },
    description: t.meta.description,
    applicationName: "KOTES",
    appleWebApp: { capable: true, title: "KOTES", statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#080b12",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getI18n();
  const look = await getAppearance();
  return (
    <html lang={HTML_LANG[locale]} className="h-full antialiased" data-season={look.season?.id}>
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale} messages={t}>
          {children}
        </I18nProvider>
        {look.fx ? <SeasonLayer season={look.season?.id ?? null} /> : null}
        <ServiceWorker />
      </body>
    </html>
  );
}
