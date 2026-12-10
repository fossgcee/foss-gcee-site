import type { Metadata } from "next";
import JuniorApplyForm from "@/components/JuniorApplyForm";
import JsonLd from "@/components/JsonLd";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://fossgcee.vercel.app";

export const metadata: Metadata = {
  title: "Core Team & Handover Application | FOSS Club GCE Erode",
  description:
    "Apply to join the FOSS Club GCE Erode core team and leadership handover selection.",
  alternates: {
    canonical: "/apply",
  },
  openGraph: {
    title: "Core Team & Handover Application | FOSS Club GCE Erode",
    description:
      "Apply to join the FOSS Club GCE Erode core team and leadership handover selection.",
    url: `${siteUrl}/apply`,
    type: "website",
    images: [
      {
        url: "/foss_gcee_logo.png",
        width: 512,
        height: 512,
        alt: "Apply to FOSSGCEE Core Team",
      },
    ],
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: siteUrl,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Apply",
      item: `${siteUrl}/apply`,
    },
  ],
};

export default function ApplyPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <main>
        <JuniorApplyForm />
      </main>
    </>
  );
}
