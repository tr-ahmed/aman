"use client";

import React from "react";

export function HospitalLogo({
  variant = "mark",
  className = "",
  alt = "مستشفى أمان الحياة - Aman El-Hayat Medical Center",
}: {
  variant?: "mark" | "full";
  className?: string;
  alt?: string;
}) {
  if (variant === "full") {
    return (
      <div
        className={`inline-flex items-center justify-center shrink-0 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo-full.png?v=2"
          alt={alt}
          className="w-full h-full object-contain drop-shadow-xs"
        />
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-mark.png?v=2"
        alt={alt}
        className="w-full h-full object-contain drop-shadow-xs"
      />
    </div>
  );
}
