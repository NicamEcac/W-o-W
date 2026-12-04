import React from 'react';

export const metadata = {
  title: 'Whispers of War | Infinity LK Esports',
  description: 'Whispers of War — a competitive Mobile Legends esports tournament organized by Infinity LK Esports.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#050505] text-[#FFFFFF] antialiased">
        {children}
      </body>
    </html>
  );
}
