"use client";

import React from "react";
import { Mail, Phone } from "lucide-react";

export function FooterInfo() {
  return (
    <div className="px-4 py-2 border-t border-gray-100 bg-white mb-[18px]">
      <div className="flex items-center justify-center space-x-4 text-xs text-red-500">
        <div className="flex items-center space-x-1">
          
          <a 
            href="mailto:tranduong24h@gmail.com" 
            className="hover:text-red-700 transition-colors"
          >
            tranduong24h@gmail.com
          </a>
        </div>
        <span>•</span>
        <div className="flex items-center space-x-1">
          <a 
            href="tel:+84984434979" 
            className="hover:text-red-700 transition-colors"
          >
            +84.984434979
          </a>
        </div>
      </div>
    </div>
  );
}
