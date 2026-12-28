const { toTrimmedString } = require('./validation');

const DEFAULT_SITE_CONFIG = Object.freeze({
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
});

function sanitizeText(value, fallback, maxLength = 500) {
    if (typeof value !== 'string') {
        return fallback;
    }

    const trimmed = toTrimmedString(value);
    if (!trimmed) {
        return '';
    }

    return trimmed.slice(0, maxLength);
}

function sanitizeOptionalUrl(value, fallback) {
    if (typeof value !== 'string') {
        return fallback;
    }

    const trimmed = toTrimmedString(value);
    if (!trimmed) {
        return '';
    }

    if (trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed)) {
        return trimmed.slice(0, 500);
    }

    return fallback;
}

function sanitizeAdvisors(advisors, fallbackAdvisors) {
    if (!Array.isArray(advisors)) {
        return fallbackAdvisors;
    }

    const cleaned = advisors
        .slice(0, 12)
        .map((item) => {
            if (!item || typeof item !== 'object') {
                return null;
            }

            const name = sanitizeText(item.name, '', 120);
            const role = sanitizeText(item.role, '', 120);
            const bio = sanitizeText(item.bio, '', 400);
            const email = sanitizeText(item.email, '', 160);

            if (!name && !role && !bio) {
                return null;
            }

            return {
                name: name || 'NuurPath Advisor',
                role: role || 'Travel Support',
                bio,
                email,
            };
        })
        .filter(Boolean);

    return cleaned.length > 0 ? cleaned : fallbackAdvisors;
}

function mergeSiteConfig(rawInput = {}) {
    const input = rawInput && typeof rawInput === 'object' ? rawInput : {};
    const brandInput = input.brand && typeof input.brand === 'object' ? input.brand : {};
    const heroInput = input.hero && typeof input.hero === 'object' ? input.hero : {};
    const stripInput = input.featuredStrip && typeof input.featuredStrip === 'object' ? input.featuredStrip : {};
    const aboutInput = input.about && typeof input.about === 'object' ? input.about : {};

    return {
        brand: {
            name: sanitizeText(brandInput.name, DEFAULT_SITE_CONFIG.brand.name, 120) || DEFAULT_SITE_CONFIG.brand.name,
            shortName: sanitizeText(brandInput.shortName, DEFAULT_SITE_CONFIG.brand.shortName, 60) || DEFAULT_SITE_CONFIG.brand.shortName,
            tagline: sanitizeText(brandInput.tagline, DEFAULT_SITE_CONFIG.brand.tagline, 240),
            whatsappNumber: sanitizeText(brandInput.whatsappNumber, DEFAULT_SITE_CONFIG.brand.whatsappNumber, 30).replace(/\D/g, '') || DEFAULT_SITE_CONFIG.brand.whatsappNumber,
            phones: sanitizeText(brandInput.phones, DEFAULT_SITE_CONFIG.brand.phones, 200),
            email: sanitizeText(brandInput.email, DEFAULT_SITE_CONFIG.brand.email, 160),
            legalEmail: sanitizeText(brandInput.legalEmail, DEFAULT_SITE_CONFIG.brand.legalEmail, 160),
            address: sanitizeText(brandInput.address, DEFAULT_SITE_CONFIG.brand.address, 240),
            officeHours: sanitizeText(brandInput.officeHours, DEFAULT_SITE_CONFIG.brand.officeHours, 160),
            mapsUrl: sanitizeOptionalUrl(brandInput.mapsUrl, DEFAULT_SITE_CONFIG.brand.mapsUrl),
            facebookUrl: sanitizeOptionalUrl(brandInput.facebookUrl, DEFAULT_SITE_CONFIG.brand.facebookUrl),
            instagramUrl: sanitizeOptionalUrl(brandInput.instagramUrl, DEFAULT_SITE_CONFIG.brand.instagramUrl),
            twitterUrl: sanitizeOptionalUrl(brandInput.twitterUrl, DEFAULT_SITE_CONFIG.brand.twitterUrl),
            linkedinUrl: sanitizeOptionalUrl(brandInput.linkedinUrl, DEFAULT_SITE_CONFIG.brand.linkedinUrl),
        },
        hero: {
            eyebrow: sanitizeText(heroInput.eyebrow, DEFAULT_SITE_CONFIG.hero.eyebrow, 80),
            headline: sanitizeText(heroInput.headline, DEFAULT_SITE_CONFIG.hero.headline, 180) || DEFAULT_SITE_CONFIG.hero.headline,
            subtitle: sanitizeText(heroInput.subtitle, DEFAULT_SITE_CONFIG.hero.subtitle, 500),
            primaryCtaLabel: sanitizeText(heroInput.primaryCtaLabel, DEFAULT_SITE_CONFIG.hero.primaryCtaLabel, 60) || DEFAULT_SITE_CONFIG.hero.primaryCtaLabel,
            primaryCtaLink: sanitizeOptionalUrl(heroInput.primaryCtaLink, DEFAULT_SITE_CONFIG.hero.primaryCtaLink) || DEFAULT_SITE_CONFIG.hero.primaryCtaLink,
            secondaryCtaLabel: sanitizeText(heroInput.secondaryCtaLabel, DEFAULT_SITE_CONFIG.hero.secondaryCtaLabel, 60),
            secondaryCtaLink: sanitizeOptionalUrl(heroInput.secondaryCtaLink, DEFAULT_SITE_CONFIG.hero.secondaryCtaLink),
            locationLabel: sanitizeText(heroInput.locationLabel, DEFAULT_SITE_CONFIG.hero.locationLabel, 180),
            imageUrl: sanitizeOptionalUrl(heroInput.imageUrl, DEFAULT_SITE_CONFIG.hero.imageUrl) || DEFAULT_SITE_CONFIG.hero.imageUrl,
            imageCaption: sanitizeText(heroInput.imageCaption, DEFAULT_SITE_CONFIG.hero.imageCaption, 120),
            secondaryImageUrl: sanitizeOptionalUrl(heroInput.secondaryImageUrl, DEFAULT_SITE_CONFIG.hero.secondaryImageUrl) || DEFAULT_SITE_CONFIG.hero.secondaryImageUrl,
            secondaryImageCaption: sanitizeText(heroInput.secondaryImageCaption, DEFAULT_SITE_CONFIG.hero.secondaryImageCaption, 120),
        },
        featuredStrip: {
            enabled: typeof stripInput.enabled === 'boolean' ? stripInput.enabled : DEFAULT_SITE_CONFIG.featuredStrip.enabled,
            eyebrow: sanitizeText(stripInput.eyebrow, DEFAULT_SITE_CONFIG.featuredStrip.eyebrow, 60),
            title: sanitizeText(stripInput.title, DEFAULT_SITE_CONFIG.featuredStrip.title, 160),
            subtitle: sanitizeText(stripInput.subtitle, DEFAULT_SITE_CONFIG.featuredStrip.subtitle, 280),
            ctaLabel: sanitizeText(stripInput.ctaLabel, DEFAULT_SITE_CONFIG.featuredStrip.ctaLabel, 60),
            ctaLink: sanitizeOptionalUrl(stripInput.ctaLink, DEFAULT_SITE_CONFIG.featuredStrip.ctaLink) || DEFAULT_SITE_CONFIG.featuredStrip.ctaLink,
        },
        about: {
            eyebrow: sanitizeText(aboutInput.eyebrow, DEFAULT_SITE_CONFIG.about.eyebrow, 60),
            headline: sanitizeText(aboutInput.headline, DEFAULT_SITE_CONFIG.about.headline, 200),
            story: sanitizeText(aboutInput.story, DEFAULT_SITE_CONFIG.about.story, 2000),
            mission: sanitizeText(aboutInput.mission, DEFAULT_SITE_CONFIG.about.mission, 2000),
            advisors: sanitizeAdvisors(aboutInput.advisors, DEFAULT_SITE_CONFIG.about.advisors),
        },
    };
}

function parseStoredSiteConfig(rawContent) {
    if (!rawContent) {
        return mergeSiteConfig({});
    }

    try {
        const parsed = typeof rawContent === 'string' ? JSON.parse(rawContent) : rawContent;
        return mergeSiteConfig(parsed);
    } catch (error) {
        return mergeSiteConfig({});
    }
}

module.exports = {
    DEFAULT_SITE_CONFIG,
    mergeSiteConfig,
    parseStoredSiteConfig,
};
