/**
 * app/contact/page.tsx — Contact & Ground Report Registry (Server Component)
 *
 * Exports route-specific metadata and renders the client `ContactUplink` form.
 */

import type { Metadata } from "next";
import { ContactUplink } from "@/components/contact/contact-uplink";
import { CONTACT_CONFIG } from "@/lib/contact";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: CONTACT_CONFIG.pageTitle,
  description: `Direct telemetry channels and Ground Report feedback form for ${SITE_CONFIG.operatorFullName}.`,
};

export default function ContactPage() {
  return <ContactUplink />;
}
