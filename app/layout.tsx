import type { Metadata, Viewport } from "next"
import { Bricolage_Grotesque } from "next/font/google"

import "./globals.css"

const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-bricolage",
})

export const metadata: Metadata = {
  title: "Bridge Days: turn your PTO into longer breaks",
  description:
    "Pick your country and PTO days. Bridge Days finds the best days to take off around public holidays and weekends.",
}

export const viewport: Viewport = { themeColor: "#cbe5ee" }

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={bricolage.variable}>
      <body>{children}</body>
    </html>
  )
}
