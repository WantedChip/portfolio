"use client";

/**
 * components/console/gsap-provider.tsx
 *
 * Thin client-side wrapper that calls registerGsap() once before any
 * component tree mounts. Lives at the top of the <body> in app/layout.tsx
 * so every GSAP-using component downstream finds plugins already registered.
 *
 * Why a separate component rather than registerGsap() directly in layout.tsx:
 *   layout.tsx is a Server Component. Plugin registration must happen on the
 *   client. Extracting it here lets layout.tsx stay a Server Component while
 *   still guaranteeing registration happens exactly once, before children mount.
 */

import { useEffect } from "react";
import { registerGsap } from "@/lib/motion";

interface GsapProviderProps {
  children: React.ReactNode;
}

export function GsapProvider({ children }: GsapProviderProps) {
  useEffect(() => {
    registerGsap();
  }, []);

  return <>{children}</>;
}
