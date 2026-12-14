// Everything that makes this app "Cernega": name, domain, contact, store links and feature switches.
// Edit this file (and brand/assets, brand/content) to change the brand; app code reads it through
// src/shared/config/site-config.ts.

export const SiteConfig = {
  title: "Cernega",
  description: "Modern fitness coaching platform with comprehensive exercise database",
  keywords: [
    "fitness",
    "workout",
    "exercise",
    "training",
    "muscle building",
    "strength training",
    "bodybuilding",
    "fitness app",
    "workout planner",
    "exercise database",
  ],
  prodUrl: "https://gym.cernega.ro",
  logo: "/logo.png",
  domain: "gym.cernega.ro",
  appIcon: "/logo.png",
  company: {
    name: "Cernega",
    address: "Romania",
  },
  brand: {
    primary: "#007291",
  },
  email: {
    from: "Cernega <george@cernega.ro>",
    contact: "george@cernega.ro",
  },
  maker: {
    image: "https://gym.cernega.ro/logo.png",
    website: "https://gym.cernega.ro",
    twitter: "https://gym.cernega.ro",
    name: "Cernega",
  },
  // Feature switches for the Cernega build. Turn one on only when it is really set up.
  features: {
    // Premium plans and billing. Off: every signed-in user gets full access and no upgrade UI is shown.
    premium: false,
    // Ads (AdSense, Ezoic, sponsor banners). Off: no ad script or banner is rendered, whatever the env says.
    ads: false,
    // Our own iOS/Android app. Off: /download returns 404 and phones are never sent to a store.
    mobileApp: false,
  },
  // Fill these in once the Cernega app is published, then set features.mobileApp to true.
  // They used to point to the original app this project was forked from.
  stores: {
    appStoreId: "",
    appStoreUrl: "",
    androidPackage: "",
    playStoreUrl: "",
  },
  auth: {
    password: false,
  },
  seo: {
    ogImage: {
      width: 1200,
      height: 630,
    },
    twitterHandle: "",
    applicationName: "Cernega",
    category: "fitness",
    classification: "Fitness & Health",
  },
};
