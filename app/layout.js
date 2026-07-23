import './globals.css';
import Providers from '@/components/Providers';

export const metadata = {
  title: 'Support Ticket Management System',
  description: 'TTN Support Ticket Management System',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
