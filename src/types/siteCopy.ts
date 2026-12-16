export interface SiteCopy {
  brandName: string;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  welcomeEyebrow: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  welcomeBody: string;
  welcomeCta: string;
  marqueePhrases: string[];
  galleryKicker: string;
  galleryTitleEditorial: string;
  galleryTitleGrid: string;
  galleryTitleTimeline: string;
  themesKicker: string;
  themesTitle: string;
  themesSubtitle: string;
  aboutKicker: string;
  aboutTitle: string;
  aboutParagraph1: string;
  aboutParagraph2: string;
  footerLeft: string;
  footerRight: string;
}

export type SiteEditorSection = 'marquee' | 'hero' | 'welcome' | 'about';
