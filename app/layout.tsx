import './globals.css';
import '@fontsource-variable/inter';
import type { Metadata, Viewport } from 'next';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import PwaRegister from './components/PwaRegister';

export const metadata: Metadata = {
  title: 'Kognos Rice Mill CRM',
  description: 'Autonomous ERP & Milling Core',
  applicationName: 'Kognos CRM',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Kognos CRM',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/icon.svg', type: 'image/svg+xml' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#0d9488',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ThemeProvider>
          <LanguageProvider>
            <PwaRegister />
            {children}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}