import React from 'react';
import { BRAND } from '../constants/branding';

interface SocialIconProps {
  id: (typeof BRAND.socialLinks)[number]['id'];
  className?: string;
}

export function SocialBrandIcon({ id, className = 'h-3.5 w-3.5' }: SocialIconProps) {
  switch (id) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="4.5" width="20" height="15" rx="4" fill="#FF0000" />
          <polygon points="10,8.5 16,12 10,15.5" fill="#FFFFFF" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#1877F2" />
          <path
            d="M13.5 19v-6.2h2.1l.3-2.4h-2.4V8.8c0-.7.2-1.2 1.2-1.2h1.3V5.5c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.1-3.2 3.3v1.7H8.8v2.4h2.1V19h2.6Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#1DA1F2" />
          <path
            d="M17.5 8.4c-.4.2-.8.3-1.3.4.5-.3.8-.7 1-1.3-.4.3-.9.4-1.4.5-.4-.4-1-.7-1.6-.7-1.2 0-2.2 1-2.2 2.2 0 .2 0 .3.1.5-1.9-.1-3.5-1-4.6-2.3-.2.3-.3.7-.3 1.1 0 .8.4 1.5 1 1.9-.4 0-.7-.1-1-.3v.1c0 1.1.8 2 1.8 2.2-.2.1-.4.1-.6.1-.1 0-.3 0-.4-.1.3.9 1.1 1.5 2.1 1.6-.8.6-1.7 1-2.8 1h-.5c1 .6 2.2 1 3.4 1 4.1 0 6.3-3.4 6.3-6.3v-.3c.4-.3.8-.7 1.1-1.2Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
          <rect x="6.2" y="9.8" width="2.4" height="8" fill="#FFFFFF" />
          <circle cx="7.4" cy="7.2" r="1.4" fill="#FFFFFF" />
          <path
            d="M11 9.8h2.3v1.1c.3-.6 1.1-1.3 2.3-1.3 2.4 0 2.9 1.6 2.9 3.6v4.6h-2.4v-4.1c0-1 0-2.2-1.3-2.2s-1.5 1-1.5 2.1v4.2H11v-8Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="igBrandGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="50%" stopColor="#DD2A7B" />
              <stop offset="100%" stopColor="#8134AF" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#igBrandGrad)" />
          <rect x="6.5" y="6.5" width="11" height="11" rx="3.2" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="2.7" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
          <circle cx="15.8" cy="8.2" r="0.9" fill="#FFFFFF" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#E60023" />
          <path
            d="M12.2 6.2c-3.1 0-4.9 2.2-4.9 4.5 0 1.1.6 2.5 1.6 2.9.2.1.3 0 .3-.2l.2-.9c0-.1 0-.2-.1-.3-.4-.4-.6-1-.6-1.7 0-1.6 1.2-3.1 3.2-3.1 1.7 0 2.9 1.1 2.9 2.7 0 1.8-.9 3.1-2.1 3.1-.7 0-1.2-.6-1-1.3.2-.8.6-1.7.6-2.3 0-.5-.3-1-.9-1-.7 0-1.3.7-1.3 1.7 0 .6.2 1.1.2 1.1l-.9 3.6c-.2.9-.1 2 .1 2.2.1.1.2.1.2 0 .1-.1.9-1.2 1.1-2l.4-1.5c.3.5 1 .9 1.8.9 2.3 0 3.9-2.1 3.9-4.7 0-2.5-2.1-4.7-5.6-4.7Z"
            fill="#FFFFFF"
          />
        </svg>
      );
  }
}
