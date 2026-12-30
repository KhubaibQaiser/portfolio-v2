import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { PostHogAnalyticsProvider } from "@/components/analytics/posthog-provider";
import { PostHogPageView } from "@/components/analytics/posthog-pageview";
import { PostHogThemeCapture } from "@/components/analytics/posthog-theme-capture";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { SiteConfigProvider } from "@/components/layout/site-config-provider";
import type { SiteConfig, Skill, SocialLink } from "@portfolio/shared/schemas";
import {
  fetchAbout,
  fetchExperience,
  fetchHero,
  fetchSiteConfig,
  fetchSkills,
  fetchTestimonials,
} from "@/lib/data";
import { Room } from "@/features/studio/room";
import { Studio } from "@/features/studio/studio";
import { studioTitle } from "@/features/studio/data";
import preview from "@/features/studio/assets/studio-preview.jpg";
import {
  knowsAboutFromSkills,
  personJsonLd,
  profilePageJsonLd,
  twitterCreatorHandle,
  websiteJsonLd,
} from "@/lib/json-ld";
import { SITE_URL } from "@/lib/seo";
import "@/styles/globals.css";
import "@/features/studio/studio.css";
import "@/features/studio/screens.css";

export const revalidate = 172800;

function asSocialLinks(config: SiteConfig): SocialLink[] {
  return config.social_links as unknown as SocialLink[];
}

export async function generateMetadata(): Promise<Metadata> {
  const [config, hero] = await Promise.all([fetchSiteConfig(), fetchHero()]);
  const title = studioTitle(hero.subtitle);
  const description = `Step inside ${config.name}’s interactive 3D studio. Explore AI products, spin the globe to see past teams, or ask the AI assistant about a project.`;
  const image = {
    url: new URL(preview.src, SITE_URL).href,
    width: preview.width,
    height: preview.height,
    type: "image/jpeg",
    alt: `Meet Mini Me. A miniature ${config.name} waves from a desk surrounded by AI companions.`,
  };
  const socialLinks = asSocialLinks(config);
  const twitter = twitterCreatorHandle(socialLinks);

  return {
    metadataBase: new URL(SITE_URL),
    manifest: "/manifest.webmanifest",
    title: {
      template: `%s | ${config.name}`,
      default: `${config.name} | ${title}`,
    },
    description,
    keywords: [
      title,
      "Senior Software Engineer",
      "React",
      "Next.js",
      "TypeScript",
      "React Native",
      "AWS",
      "Full Stack Developer",
      "Remote Engineer",
      config.name,
    ],
    authors: [{ name: config.name, url: SITE_URL }],
    creator: config.name,
    openGraph: {
      type: "profile",
      locale: "en_US",
      url: SITE_URL,
      siteName: config.name,
      title: `${config.name} | ${title}`,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: `${config.name} | ${title}`,
      description,
      images: [image],
      ...(twitter ? { creator: twitter } : {}),
    },
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#10101e",
  width: "device-width",
  initialScale: 1,
};

function JsonLd({
  config,
  skills,
  siteUrl,
}: {
  config: SiteConfig;
  skills: Skill[];
  siteUrl: string;
}) {
  const socialLinks = asSocialLinks(config);
  const personSchema = personJsonLd({
    siteUrl,
    name: config.name,
    jobTitle: config.title,
    description: config.description,
    email: config.email,
    location: config.location,
    socialLinks,
    knowsAbout: knowsAboutFromSkills(skills),
  });
  const profileSchema = profilePageJsonLd(siteUrl);
  const websiteSchema = websiteJsonLd({
    siteUrl,
    name: config.name,
    description: config.description,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
    </>
  );
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [config, hero, about, roles, skills, testimonials] = await Promise.all([
    fetchSiteConfig(),
    fetchHero(),
    fetchAbout(),
    fetchExperience(),
    fetchSkills(),
    fetchTestimonials(),
  ]);
  const socialLinks = asSocialLinks(config);

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="alternate"
          type="text/plain"
          href="/llms.txt"
          title="LLM site summary"
        />
        <JsonLd
          config={{ ...config, title: studioTitle(hero.subtitle) }}
          skills={skills}
          siteUrl={SITE_URL}
        />
      </head>
      <body className="bg-background min-h-screen font-sans antialiased">
        <ThemeProvider>
          <PostHogAnalyticsProvider>
            <PostHogThemeCapture />
            <Suspense fallback={null}>
              <PostHogPageView />
            </Suspense>

            <a href="#main" className="skip-to-content">
              Skip to content
            </a>
            <SiteConfigProvider
              name={config.name}
              email={config.email}
              socialLinks={socialLinks}
            >
              <main id="main" className="relative">
                {" "}
                <Studio
                  room={<Room />}
                  data={{
                    name: config.name,
                    title: studioTitle(hero.subtitle),
                    intro: hero.value_proposition.replace(
                      /^\d+ years(?: building products across teams in |\. \d+ companies\. )\d+ countries\.\s*(?=\S)/i,
                      "",
                    ),
                    location: config.location,
                    stack: config.tech_stack,
                    years: about.years_experience,
                    countries: about.countries_count,
                    status: about.status,
                    bio: about.bio,
                    roles: roles.map(
                      ({
                        id,
                        company,
                        role,
                        description,
                        location,
                        location_type,
                        start_date,
                        end_date,
                        tech_tags,
                      }) => ({
                        id,
                        company,
                        role,
                        description,
                        location,
                        location_type,
                        start_date,
                        end_date,
                        tech_tags,
                      }),
                    ),
                    skills: skills.map(({ name, category }) => ({ name, category })),
                    testimonials: testimonials.map(
                      ({ id, full_name, role_title, description }) => ({
                        id,
                        full_name,
                        role_title,
                        description,
                      }),
                    ),
                  }}
                >
                  {children}
                </Studio>
              </main>
            </SiteConfigProvider>
          </PostHogAnalyticsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
