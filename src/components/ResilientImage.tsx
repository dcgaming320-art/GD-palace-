import React, { useState } from 'react';
import { Landmark } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle = 'GD Palace',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-[#F2EDE4] via-[#EAE2D3] to-[#DFD3BE] text-[#6B635B] p-6 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-12 h-12 rounded-full border border-[#B58938]/40 flex items-center justify-center mb-3 bg-[#FAF8F4]/70">
          <Landmark className="w-5 h-5 text-[#7A1F2B]" />
        </div>
        <span className="font-display text-lg font-semibold text-[#1C1917] text-center">
          {fallbackTitle}
        </span>
        <span className="text-xs text-[#6B635B] mt-1">Ramchandrapur Bazar, Jatani</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
