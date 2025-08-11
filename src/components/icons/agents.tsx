import { SVGProps } from "react";

export function AgentsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <defs>
        <linearGradient id="agents-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="50%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1e40af" />
        </linearGradient>
        <filter id="agents-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#000000" floodOpacity="0.1"/>
        </filter>
      </defs>
      
      {/* Background circle with shadow */}
      <circle 
        cx="16" 
        cy="16" 
        r="14" 
        fill="url(#agents-gradient)" 
        stroke="#e0f2fe" 
        strokeWidth="1.5"
        filter="url(#agents-shadow)"
      />
      
      {/* Inner glow circle */}
      <circle 
        cx="16" 
        cy="16" 
        r="12" 
        fill="none" 
        stroke="rgba(255,255,255,0.2)" 
        strokeWidth="1"
      />
      
      {/* AI/Robot head icon */}
      <g transform="translate(8, 7)">
        {/* Head */}
        <rect
          x="2"
          y="4"
          width="12"
          height="10"
          rx="3"
          fill="rgba(255,255,255,0.9)"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="0.5"
        />
        
        {/* Eyes */}
        <circle cx="6" cy="8" r="1.5" fill="url(#agents-gradient)" />
        <circle cx="10" cy="8" r="1.5" fill="url(#agents-gradient)" />
        <circle cx="6" cy="8" r="0.5" fill="rgba(255,255,255,0.8)" />
        <circle cx="10" cy="8" r="0.5" fill="rgba(255,255,255,0.8)" />
        
        {/* Mouth */}
        <rect x="6.5" y="10.5" width="3" height="1" rx="0.5" fill="url(#agents-gradient)" opacity="0.7" />
        
        {/* Antennas */}
        <circle cx="4" cy="2" r="1" fill="rgba(255,255,255,0.8)" />
        <circle cx="12" cy="2" r="1" fill="rgba(255,255,255,0.8)" />
        <line x1="4" y1="3" x2="4" y2="4" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5" />
        <line x1="12" y1="3" x2="12" y2="4" stroke="rgba(255,255,255,0.8)" strokeWidth="1.5" />
      </g>
      
      {/* Network/Connection lines */}
      <g stroke="rgba(255,255,255,0.4)" strokeWidth="1" fill="none" opacity="0.6">
        <path d="M6 12 L10 8" strokeDasharray="2,1" />
        <path d="M26 12 L22 8" strokeDasharray="2,1" />
        <path d="M16 6 L16 2" strokeDasharray="2,1" />
        <path d="M16 26 L16 30" strokeDasharray="2,1" />
      </g>
      
      {/* Small network nodes */}
      <circle cx="4" cy="8" r="1" fill="rgba(255,255,255,0.6)" />
      <circle cx="28" cy="8" r="1" fill="rgba(255,255,255,0.6)" />
      <circle cx="16" cy="4" r="0.8" fill="rgba(255,255,255,0.5)" />
      <circle cx="16" cy="28" r="0.8" fill="rgba(255,255,255,0.5)" />
    </svg>
  );
}
