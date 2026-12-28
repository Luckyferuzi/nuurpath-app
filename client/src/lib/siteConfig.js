export const DEFAULT_SITE_CONFIG = {
  brand: {
    name: 'NuurPath International Ltd',
    shortName: 'NuurPath',
    tagline: 'Faith-grounded Hajj & Umrah, halal holidays, air ticketing, and visa guidance.',
    whatsappNumber: '255767770939',
    phones: '+255 767 770 939 / +255 764 770 939',
    email: 'info@nuurpath.com',
    legalEmail: 'info@nuurpath.com',
    address: 'Dar es Salaam (GSM Plaza, 2nd Floor) & Bukoba, Tanzania',
    officeHours: 'Monday to Saturday, 9:00 AM to 6:00 PM',
    mapsUrl: 'https://www.google.com/maps?q=GSM+Plaza+Dar+es+Salaam',
    facebookUrl: 'https://facebook.com/nuurpath',
    instagramUrl: 'https://instagram.com/NuurPath_hajjnumrah',
    twitterUrl: 'https://twitter.com/nuurpath',
    linkedinUrl: 'https://linkedin.com/company/nuurpath',
  },
  hero: {
    eyebrow: 'Hajj & Umrah · Halal Travel · Flights · Visas',
    headline: 'Sacred Journeys & Halal Travel. Guided with Light.',
    subtitle: 'From Umrah and Hajj packages to global halal holidays, air ticketing, and passport or visa support—begin with clear information and direct guidance from our team.',
    primaryCtaLabel: 'Explore Packages',
    primaryCtaLink: '/packages',
    secondaryCtaLabel: 'Flights & Visa Support',
    secondaryCtaLink: '/book-flight',
    locationLabel: 'Dar es Salaam & Bukoba, Tanzania · info@nuurpath.com',
    imageUrl: '/hero-makkah.jpg',
    imageCaption: 'Makkah · Al-Masjid al-Haram',
    secondaryImageUrl: '/hero-travel.jpg',
    secondaryImageCaption: 'Halal Travel · Global Destinations',
  },
  featuredStrip: {
    enabled: true,
    eyebrow: 'How We Serve You',
    title: 'Four core travel & guidance desks under one roof',
    subtitle: 'Umrah & Hajj programmes, halal vacation packages, worldwide flight ticketing, and visa or passport assistance.',
    ctaLabel: 'Request Consultation',
    ctaLink: '/book-consultation',
  },
  about: {
    eyebrow: 'About NuurPath',
    headline: 'Founded on sincerity, professionalism, and personal care.',
    story: 'Founded in 2025 by Dr. Najat Kahamba, NuurPath International Ltd is a Tanzanian faith-driven travel and services institution serving travelers across Dar es Salaam, Bukoba, and beyond. We bring together Hajj & Umrah programmes, halal holiday packages, airline ticketing, and visa or passport guidance under one trusted roof.',
    mission: 'Every journey begins with sincere intention (niyyah) and clear arrangements. We review every inquiry personally—no hidden pricing, no automated online card traps—confirming routes, visas, accommodation, and preparation steps directly with you.',
    advisors: [
      {
        name: 'Dr. Najat Kahamba',
        role: 'Founder & Chief Executive Officer',
        bio: 'University of Glasgow PhD graduate leading NuurPath’s institutional vision, women-centered travel programmes, and quality standards.',
        email: 'info@nuurpath.com',
      },
      {
        name: 'Sheikh Aboubakar',
        role: 'Chief Sheikh & Spiritual Lead',
        bio: 'Oversees pre-Hajj and pre-Umrah classes, fiqh orientation, and authentic spiritual guidance throughout pilgrimage.',
        email: 'info@nuurpath.com',
      },
      {
        name: 'Hassan Kahamba',
        role: 'Marketing & International Relations Lead',
        bio: 'Leads international partnerships, airline collaborations, and client outreach across Tanzania and the diaspora.',
        email: 'info@nuurpath.com',
      },
      {
        name: 'Maryam Kimweri',
        role: 'Head of Finance & Accounts',
        bio: 'Manages transparent pricing, budgeting, and financial compliance across all travel programmes.',
        email: 'info@nuurpath.com',
      },
      {
        name: 'Feruzi Kahamba',
        role: 'Senior Advisor · Hajj, Umrah & Family',
        bio: 'Advises on pilgrimage operations, family travel readiness, and long-term programme planning.',
        email: 'info@nuurpath.com',
      },
      {
        name: 'Rukia Nuru Mulokozi',
        role: 'Senior Advisor · Community & Sisters Support',
        bio: 'Guides Sisters in Nuur initiatives, women-only departures, and community upliftment.',
        email: 'info@nuurpath.com',
      },
    ],
  },
};

export function mergeSiteConfig(incoming = {}) {
  const safe = incoming && typeof incoming === 'object' ? incoming : {};
  return {
    brand: { ...DEFAULT_SITE_CONFIG.brand, ...(safe.brand || {}) },
    hero: { ...DEFAULT_SITE_CONFIG.hero, ...(safe.hero || {}) },
    featuredStrip: { ...DEFAULT_SITE_CONFIG.featuredStrip, ...(safe.featuredStrip || {}) },
    about: {
      ...DEFAULT_SITE_CONFIG.about,
      ...(safe.about || {}),
      advisors: Array.isArray(safe.about?.advisors) && safe.about.advisors.length > 0
        ? safe.about.advisors
        : DEFAULT_SITE_CONFIG.about.advisors,
    },
  };
}

let runtimeWhatsAppNumber = DEFAULT_SITE_CONFIG.brand.whatsappNumber;

export function setRuntimeWhatsAppNumber(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits) {
    runtimeWhatsAppNumber = digits;
  }
}

export function getRuntimeWhatsAppNumber() {
  return runtimeWhatsAppNumber;
}
