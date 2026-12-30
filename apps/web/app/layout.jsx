import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import '@/styles/globals.css';
import { AuthProvider } from '@/hooks/useAuth';
import { LocationProvider } from '@/hooks/useLocation';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { LocationModal } from '@/components/LocationModal';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  weight: ['500', '600', '700', '800'],
  display: 'swap',
});

export const metadata = {
  title: 'NearBite — Find food. Find nearby.',
  description:
    'Discover nearby restaurants, cafés, bakeries, sweet shops, juice stalls, gupchup, chaat, and local street food with real hours and listed prices.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#faf7f2] text-[#1f1d1a]">
        <AuthProvider>
          <LocationProvider>
            <div className="flex min-h-screen flex-col">
              <Navbar />
              <main className="flex-1">{children}</main>
              <Footer />
            </div>
            <LocationModal />
          </LocationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
