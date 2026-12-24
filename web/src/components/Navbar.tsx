'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Zap } from 'lucide-react';
export default function Navbar() {
  const path = usePathname();
  return (
    <header className="border-b border-white/10 bg-black">
      <nav className="max-w-[1480px] mx-auto flex justify-between items-center px-3 sm:px-8 h-16 gap-2">
        <Link href="/" className="flex items-center gap-1 font-bold tracking-tight text-lg sm:text-2xl">
          <Zap size={22} fill="currentColor" className="text-[#d2ff00]" />
          Voltaic
        </Link>
        <div className="flex text-xs sm:text-sm gap-3 sm:gap-8">
          {[
            ['/', 'Planner'],
            ['/chargers', 'Chargers'],
            ['/dashboard', 'Fleet'],
          ].map(([url, name]) => (
            <Link
              key={url}
              aria-current={(path === '/plan' ? '/' : path) === url ? 'page' : undefined}
              className="aria-[current]:text-[#d2ff00] text-zinc-300 hover:text-white"
              href={url}
            >
              {name}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
