import {getCopy} from "@/i18n/server";
import {Hero} from "@/components/Hero";
import {Gallery} from "@/components/Gallery";
import {listGalleryPhotos} from "@/lib/gallery-store";
import {pageMetadata} from "@/lib/seo";

export const dynamic = "force-dynamic";

const description = "Browse Sri Lanka destination scenes, tour moments, Nishaka’s private tour vehicle, and happy guests with Nishu Travels.";
export function generateMetadata() { return pageMetadata("Sri Lanka Photo Gallery", description, "/gallery"); }

export default async function GalleryPage() {
  const [copy, items] = await Promise.all([getCopy(), listGalleryPhotos()]);
  return <>
    <Hero title={copy("Postcards from Sri Lanka")} eyebrow={copy("Photo gallery")} description={copy(description)} />
    <section className="section">
      <div className="wrap">
        <h2 className="sr-only">{copy("Browse the photo collections")}</h2>
        <Gallery items={items} />
      </div>
    </section>
  </>;
}
