import { SVGProps } from "react";

export function AIAgentIcon(props: SVGProps<SVGSVGElement>) {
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
        <linearGradient id="ai-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="50%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1e40af" />
        </linearGradient>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
          <feMerge> 
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      
      {/* Main hexagon shape */}
      <path
        d="M16 2 L26 8 L26 24 L16 30 L6 24 L6 8 Z"
        fill="url(#ai-gradient)"
        stroke="rgba(255,255,255,0.3)"
        strokeWidth="1"
        filter="url(#glow)"
      />
      
      {/* Inner hexagon */}
      <path
        d="M16 6 L22 10 L22 22 L16 26 L10 22 L10 10 Z"
        fill="none"
        stroke="rgba(255,255,255,0.4)"
        strokeWidth="1"
        strokeDasharray="3,2"
      />
      
      {/* AI Brain/Neural Network pattern */}
      <g fill="rgba(255,255,255,0.9)" stroke="rgba(255,255,255,0.6)" strokeWidth="1">
        {/* Central core */}
        <circle cx="16" cy="16" r="3" fill="rgba(255,255,255,0.9)" />
        
        {/* Neural connections */}
        <circle cx="12" cy="12" r="1.5" />
        <circle cx="20" cy="12" r="1.5" />
        <circle cx="12" cy="20" r="1.5" />
        <circle cx="20" cy="20" r="1.5" />
        <circle cx="16" cy="9" r="1.2" />
        <circle cx="16" cy="23" r="1.2" />
        
        {/* Connection lines */}
        <line x1="16" y1="13" x2="12" y2="12" strokeWidth="0.8" opacity="0.7" />
        <line x1="16" y1="13" x2="20" y2="12" strokeWidth="0.8" opacity="0.7" />
        <line x1="16" y1="19" x2="12" y2="20" strokeWidth="0.8" opacity="0.7" />
        <line x1="16" y1="19" x2="20" y2="20" strokeWidth="0.8" opacity="0.7" />
        <line x1="16" y1="13" x2="16" y2="9" strokeWidth="0.8" opacity="0.7" />
        <line x1="16" y1="19" x2="16" y2="23" strokeWidth="0.8" opacity="0.7" />
      </g>
      
      {/* Corner circuit patterns */}
      <g stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" fill="none">
        <path d="M8 8 L10 8 L10 10" />
        <path d="M24 8 L22 8 L22 10" />
        <path d="M8 24 L10 24 L10 22" />
        <path d="M24 24 L22 24 L22 22" />
      </g>
      
      {/* Data flow indicators */}
      <g>
        <circle cx="9" cy="16" r="0.8" fill="rgba(255,255,255,0.6)">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite"/>
        </circle>
        <circle cx="23" cy="16" r="0.8" fill="rgba(255,255,255,0.6)">
          <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
        </circle>
      </g>
    </svg>
  );
}
