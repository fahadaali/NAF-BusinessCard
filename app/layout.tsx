import type { Metadata } from "next"

import { T } from "@/lib/terms"
import "./globals.css"

export const metadata: Metadata = {
  title: T.platformName,
}

// يطبّق المظهر المحفوظ قبل الرسم فلا تومض الصفحة فاتحةً ثم داكنة.
// المنطق نفسه في applyThemeChoice من naf-theme-toggle.
const themeBootstrap = `try{var c=localStorage.getItem("naf-theme");var d=c==="dark"||(c!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark")}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="font-sans antialiased bg-background text-foreground">{children}</body>
    </html>
  )
}
