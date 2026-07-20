import "./globals.css";

export const metadata = {
  title: "Groq Playground",
  description: "Chat, streaming, vision, and speech via Groq",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
