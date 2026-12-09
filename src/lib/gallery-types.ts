export const GALLERY_CATEGORIES = [
  "Destinations",
  "Tour Experiences",
  "Vehicle",
  "Happy Guests",
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export interface GalleryPhoto {
  id: string;
  title: string;
  category: GalleryCategory;
  location: string;
  src: string;
  alt: string;
  isIllustration?: boolean;
  createdAt: string;
}
