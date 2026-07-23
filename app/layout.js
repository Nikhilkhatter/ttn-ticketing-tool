import './globals.css';

export const metadata = {
  title: 'Support Ticket Management System',
  description: 'TTN Support Ticket Management System',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
