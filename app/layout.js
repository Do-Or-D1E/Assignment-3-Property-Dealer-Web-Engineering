import './globals.css';

export const metadata = {
  title: 'Property Dealer CRM - Lead Management System',
  description: 'Professional CRM system for property dealers in Pakistan. Manage leads, track activities, and boost sales with intelligent lead scoring.',
  keywords: 'property dealer, CRM, real estate, lead management, Pakistan',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
