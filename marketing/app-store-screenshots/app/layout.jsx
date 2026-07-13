import './globals.css';

export const metadata = {
  title: 'SapBos App Store Screenshots',
  description: 'Exportable App Store screenshot generator for SapBos.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
