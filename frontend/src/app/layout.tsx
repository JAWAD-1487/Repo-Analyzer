import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GitHub Repository Analyzer',
  description: 'Analyze GitHub repositories and visualize their structure with AI-powered insights',
  keywords: ['github', 'repository', 'analyzer', 'code', 'structure', 'visualization'],
  authors: [{ name: 'GitHub Repo Analyzer' }],
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#0a0a0f',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-white">
        {children}
      </body>
    </html>
  );
}

// Made with Bob
