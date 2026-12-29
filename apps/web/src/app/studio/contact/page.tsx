import { ContactSection } from "@/components/sections/contact";
import { fetchSiteConfig } from "@/lib/data";
import { Globe2 } from "lucide-react";

export const metadata = { title: "Studio · Contact" };
export default async function Contact() {
  const config = await fetchSiteConfig();
  return (
    <div className="screen get-in-touch">
      <div>
        <span className="meta mint">Contact / {config.name}</span>
        <h1>Let’s work together.</h1>
        <p>Tell me what you’re building, where you’re based and how I can help.</p>
        <div className="row">
          <Globe2 size={19} />
          {config.location}
        </div>
        <p className="tech">
          At least four hours of overlap with US Pacific and Eastern teams.
        </p>
      </div>
      <ContactSection email={config.email} studio />
    </div>
  );
}
