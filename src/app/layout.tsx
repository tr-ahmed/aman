import type { Metadata } from "next";
import { Cairo, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { HisProvider } from "@/store/HisContext";
import { ThemeProvider } from "@/store/ThemeContext";
import { FeatureFlagsProvider } from "@/store/FeatureFlagsContext";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-code",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "مستشفى أمان الحياة | Aman El-Hayat Medical Center — HIS",
  description:
    "نظام إدارة مستشفى أمان الحياة المتكامل — العيادات الخارجية، الطوارئ، الأقسام الداخلية، العناية المركزة، العمليات، المعمل، الأشعة، الصيدلية، والحسابات.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('alaman_his_theme');var d=t==='dark'||(!t&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;if(d){r.classList.add('dark');r.style.colorScheme='dark';}else{r.classList.remove('dark');r.style.colorScheme='light';}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`${cairo.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1120] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200">
        <ThemeProvider>
          <FeatureFlagsProvider>
            <HisProvider>{children}</HisProvider>
          </FeatureFlagsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
