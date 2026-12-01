import "./globals.css";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "AK × Aptech Portal";

export const metadata = {
  title: APP_NAME,
  description: "Attendance report cleaning and SAR making for Aptech.",
  icons: { icon: "/img/favicon.png" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0c2345",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
