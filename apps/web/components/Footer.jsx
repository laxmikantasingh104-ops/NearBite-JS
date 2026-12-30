import Link from 'next/link';
import { MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[#e7dfd4] bg-[#f3ede4]/70 pb-24 lg:pb-10">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e85d22] text-white">
                <MapPin className="h-4 w-4" />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-[#1f1d1a]">
                NEAR<span className="text-[#e85d22]">BITE</span>
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#635c54]">
              Find food. Find nearby. A free local food discovery platform for restaurants, cafés,
              bakeries, sweet shops, and street-food stalls.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-[#1f1d1a]">Discover</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#635c54]">
              <li><Link href="/explore" className="hover:text-[#e85d22]">Explore Nearby</Link></li>
              <li><Link href="/categories" className="hover:text-[#e85d22]">Categories & Food Types</Link></li>
              <li><Link href="/map" className="hover:text-[#e85d22]">Interactive Map</Link></li>
              <li><Link href="/favorites" className="hover:text-[#e85d22]">Saved Places</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-[#1f1d1a]">For Businesses</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#635c54]">
              <li><Link href="/owner" className="hover:text-[#e85d22]">Owner Dashboard</Link></li>
              <li><Link href="/owner?tab=add" className="hover:text-[#e85d22]">Add a Local Business</Link></li>
              <li><Link href="/auth/register?type=OWNER" className="hover:text-[#e85d22]">Register as Owner</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-[#1f1d1a]">Discovery Notice</h3>
            <p className="mt-3 text-xs leading-relaxed text-[#635c54]">
              NearBite is a local discovery platform — not a food delivery or online ordering app.
              Listed prices are provided for convenience and may change; please confirm prices
              directly with the business.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[#e7dfd4] pt-6 text-xs text-[#635c54] sm:flex-row">
          <p>© {new Date().getFullYear()} NearBite. Free local discovery (V1).</p>
          <p>Built with Next.js, Express.js, MongoDB &amp; Leaflet.</p>
        </div>
      </div>
    </footer>
  );
}
