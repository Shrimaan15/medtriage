import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MedTriage',
  description: 'RAG-enhanced agentic healthcare triage system',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
