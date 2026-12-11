import React, { useState } from 'react';
import { Heart, Home } from 'lucide-react';
import { BRAND } from '../constants/branding';

interface LogoProps {
  className?: string;
  showText?: boolean;
  showSubline?: boolean;
}

export default function APWTHLogo({
  className = "h-12 w-12",
  showText = true,
  showSubline = false,
}: LogoProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className="flex items-center gap-2.5">
      <div className="relative shrink-0">
        {!hasError ? (
          <img
            src="/apwth_heart_logo.png"
            alt={`${BRAND.name} (${BRAND.acronym}) Logo`}
            referrerPolicy="no-referrer"
            className={`${className} object-contain rounded-xl shadow-xs bg-white p-0.5`}
            onError={() => setHasError(true)}
          />
        ) : (
          <div className={`${className} bg-emerald-600 rounded-xl flex items-center justify-center text-white relative shadow-md shadow-emerald-100/50 overflow-hidden shrink-0`}>
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-700 to-teal-500 opacity-90" />
            <div className="relative z-10 flex items-center justify-center">
              <Home className="h-5 w-5 stroke-[2] absolute translate-y-[-2px]" />
              <Heart className="h-3 w-3 fill-white stroke-none absolute translate-y-[3px]" />
            </div>
          </div>
        )}
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 text-[8px] font-bold leading-none text-slate-700 bg-white/95 px-0.5 rounded shadow-2xs border border-slate-200/70 select-none"
        >
          ™
        </span>
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className="font-sans font-bold text-base md:text-lg text-slate-800 tracking-tight leading-none whitespace-nowrap">
            {BRAND.plainName}<sup className="text-[10px] font-semibold text-slate-500 ml-0.5">™</sup>
          </span>
          {showSubline && (
            <span className="text-[9px] font-mono text-slate-500 leading-tight mt-0.5 whitespace-nowrap">
              {BRAND.acronym} · Est. {BRAND.foundedYear} · {BRAND.founder}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
