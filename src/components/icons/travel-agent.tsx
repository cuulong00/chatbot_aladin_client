import { SVGProps } from "react";

export function TravelAgentIcon(props: SVGProps<SVGSVGElement>) {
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
        <linearGradient id="travel-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="50%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1e40af" />
        </linearGradient>
        <filter id="drop-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#000000" floodOpacity="0.1"/>
        </filter>
      </defs>
      
      {/* Background circle with shadow */}
      <circle 
        cx="16" 
        cy="16" 
        r="14" 
        fill="url(#travel-gradient)" 
        stroke="#e0f2fe" 
        strokeWidth="1.5"
        filter="url(#drop-shadow)"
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
      
      {/* Travel/Plane icon */}
      <g transform="translate(9, 9)">
        <path
          d="M12 2l3.09 6.26L22 9l-5.91.74L14 16l-2.09-6.26L6 9l5.91-.74L14 2z"
          fill="rgba(255,255,255,0.9)"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="0.5"
        />
        <circle
          cx="7"
          cy="7"
          r="1.5"
          fill="rgba(255,255,255,0.8)"
        />
      </g>
      
      {/* Globe/World lines */}
      <g stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" fill="none">
        {/* Meridian lines */}
        <path d="M16 6 C20 10, 20 22, 16 26" strokeDasharray="2,2" />
        <path d="M16 6 C12 10, 12 22, 16 26" strokeDasharray="2,2" />
        {/* Latitude lines */}
        <path d="M8 16 C12 12, 20 12, 24 16" strokeDasharray="3,2" />
        <path d="M8 16 C12 20, 20 20, 24 16" strokeDasharray="3,2" />
      </g>
      
      {/* Small decorative dots */}
      <circle cx="6" cy="10" r="1" fill="rgba(255,255,255,0.6)" />
      <circle cx="26" cy="22" r="1" fill="rgba(255,255,255,0.6)" />
      <circle cx="10" cy="26" r="0.8" fill="rgba(255,255,255,0.5)" />
      <circle cx="22" cy="6" r="0.8" fill="rgba(255,255,255,0.5)" />
    </svg>
  );
}
