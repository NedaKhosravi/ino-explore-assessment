"use client";

import Image from "next/image";
import { useState } from "react";

interface MediaProps {
  src: string;
  alt: string;
  "data-testid": string;
  className?: string;
}

export function Media({ src, alt, className = "", "data-testid": testId }: MediaProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  if (failedSource === src) {
    return <div role="img" aria-label={`${alt} — image unavailable`} data-testid={testId}
      className={`flex items-center justify-center bg-neutral-100 p-3 text-center text-xs text-muted ${className}`}>
      Image unavailable
    </div>;
  }
  return <Image src={src} alt={alt} width={800} height={1000} unoptimized loading="lazy"
    data-testid={testId} onError={() => setFailedSource(src)} className={`object-cover ${className}`} />;
}
