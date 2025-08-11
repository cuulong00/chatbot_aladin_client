import React from 'react';

interface RobotHeadIconProps {
  className?: string;
}


export const RobotHeadIcon: React.FC<RobotHeadIconProps> = ({ className = "h-8 w-8" }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="squirrelFur" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#a7ffeb" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#4fd1c5" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#0891b2" stopOpacity="0.8" />
        </radialGradient>
        <radialGradient id="squirrelEar" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#b2f5ea" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#319795" stopOpacity="0.7" />
        </radialGradient>
        <linearGradient id="squirrelGlasses" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <filter id="squirrelGlow">
          <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* Head shape - soft, round, trustworthy squirrel */}
      <ellipse
        cx="32"
        cy="36"
        rx="20"
        ry="18"
        fill="url(#squirrelFur)"
        stroke="#0891b2"
        strokeWidth="1.5"
        filter="url(#squirrelGlow)"
      />

      {/* Ears - cute, soft, trustworthy */}
      <ellipse
        cx="16"
        cy="18"
        rx="6"
        ry="9"
        fill="url(#squirrelEar)"
        stroke="#0891b2"
        strokeWidth="1"
        opacity="0.85"
      />
      <ellipse
        cx="48"
        cy="18"
        rx="6"
        ry="9"
        fill="url(#squirrelEar)"
        stroke="#0891b2"
        strokeWidth="1"
        opacity="0.85"
      />

      {/* Glasses - smart, reliable */}
      <ellipse
        cx="24"
        cy="36"
        rx="7"
        ry="6"
        fill="none"
        stroke="url(#squirrelGlasses)"
        strokeWidth="2.2"
        opacity="0.95"
      />
      <ellipse
        cx="40"
        cy="36"
        rx="7"
        ry="6"
        fill="none"
        stroke="url(#squirrelGlasses)"
        strokeWidth="2.2"
        opacity="0.95"
      />
      {/* Glasses bridge */}
      <rect x="30.5" y="35.5" width="3" height="1.2" rx="0.6" fill="#38bdf8" opacity="0.7" />

      {/* Eyes - big, cute, trustworthy */}
      <ellipse cx="24" cy="36" rx="2.2" ry="2.8" fill="#22223b" />
      <ellipse cx="40" cy="36" rx="2.2" ry="2.8" fill="#22223b" />
      {/* Eye highlights */}
      <ellipse cx="25" cy="35" rx="0.6" ry="0.4" fill="#fff" opacity="0.8" />
      <ellipse cx="41" cy="35" rx="0.6" ry="0.4" fill="#fff" opacity="0.8" />

      {/* Cheek blush - soft, friendly */}
      <ellipse cx="20" cy="44" rx="2.2" ry="1.1" fill="#5eead4" opacity="0.25" />
      <ellipse cx="44" cy="44" rx="2.2" ry="1.1" fill="#5eead4" opacity="0.25" />

      {/* Nose - cute, small */}
      <ellipse cx="32" cy="40" rx="1.1" ry="0.7" fill="#0891b2" opacity="0.7" />

      {/* Smile - gentle, trustworthy */}
      <path
        d="M 27 46 Q 32 50 37 46"
        stroke="#0891b2"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.8"
      />

      {/* Squirrel teeth - cute */}
      <rect x="30.5" y="47.5" width="1" height="2" rx="0.4" fill="#fff" opacity="0.9" />
      <rect x="32.5" y="47.5" width="1" height="2" rx="0.4" fill="#fff" opacity="0.9" />

      {/* Subtle chin shadow */}
      <ellipse cx="32" cy="52" rx="6" ry="2" fill="#0891b2" opacity="0.08" />
    </svg>
  );
};
