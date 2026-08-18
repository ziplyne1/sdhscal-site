export const siteConfig = {
    business: {
        name: "Ziplight Starter",
        phone: 1234567890, // what type should this be?
        socials: {
            example: "https://example.com/ziplight"
        }
    },
    theme: {
        accent: "#4ba5b9",
        background: "#1b144b",
        fonts: {
            title: { family: "Maple Mono", weight: 700 },
            heading: { family: "Maple Mono", weight: 700 },
            body: { family: "Inter", weight: 400 }
        }
    },
    seo: {
        fullTitle: "Ziplight Starter",
        truncedTitle: "Ziplight"
    }
} as const;

export type SiteConfig = typeof siteConfig;
