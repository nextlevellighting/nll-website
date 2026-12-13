import './globals.css';
import { Anton } from 'next/font/google';

const heading = Anton({ weight: '400', subsets: ['latin'], variable: '--font-heading' });
import { AuthProvider } from '@/components/AuthProvider';
import { CartProvider } from '@/components/CartProvider';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: {
    default: 'Next Level Lighting & Wiring | Rock Lights, Mounts & Controllers',
    template: '%s | Next Level Lighting',
  },
  description:
    'Rock lights, magnetic mounts and lighting controllers for trucks, Jeeps and off-road rigs.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={heading.variable}>
      <body>
        <AuthProvider>
          <CartProvider>
            <Header />
            <main>{children}</main>
            <Footer />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
