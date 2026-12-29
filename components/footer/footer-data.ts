import {
  EvidenceIcon,
  HousingIcon,
  PrivacyIcon,
  SupportIcon,
} from "./TrustIcons";

export type FooterLink = {
  label: string;
  href: string;
};

export type FooterColumnData = {
  title: string;
  links: FooterLink[];
};

export const footerColumns: FooterColumnData[] = [
  {
    title: "Find a Room",
    links: [
      { label: "Overview", href: "/find-a-room" },
      { label: "Search Rooms", href: "/find-a-room/search-rooms" },
      { label: "Rooms by City", href: "/rooms-by-city" },
      { label: "University Rooms", href: "/find-a-room/university-rooms" },
      {
        label: "Work & Healthcare",
        href: "/find-a-room/work-healthcare-rooms",
      },
      {
        label: "International Moves",
        href: "/find-a-room/international-moves",
      },
    ],
  },
  {
    title: "List a Room",
    links: [
      { label: "Overview", href: "/list-a-room" },
      { label: "Start a Listing", href: "/list-a-room/start-a-listing" },
      { label: "Live-in Providers", href: "/list-a-room/live-in-providers" },
      { label: "Landlords & Agents", href: "/list-a-room/landlords-agents" },
      {
        label: "Requirements & Pricing",
        href: "/list-a-room/requirements-pricing",
      },
    ],
  },
  {
    title: "How It Works",
    links: [
      { label: "Overview", href: "/how-it-works" },
      { label: "For Room Seekers", href: "/how-it-works/for-room-seekers" },
      { label: "For Providers", href: "/how-it-works/for-providers" },
      {
        label: "Verification & Authority",
        href: "/how-it-works/verification-authority",
      },
      { label: "Room Passport", href: "/how-it-works/room-passport" },
      {
        label: "Payments & Safety",
        href: "/how-it-works/payments-safety-support",
      },
    ],
  },
  {
    title: "Organizations",
    links: [
      { label: "Overview", href: "/organizations" },
      { label: "Universities", href: "/organizations/universities" },
      { label: "Employers", href: "/organizations/employers" },
      { label: "Healthcare", href: "/organizations/healthcare" },
      {
        label: "Relocation & Mobility",
        href: "/organizations/relocation-mobility",
      },
      {
        label: "Public Sector",
        href: "/organizations/government-public-sector",
      },
    ],
  },
  {
    title: "Zoiko Rooms Pro",
    links: [
      { label: "Pro Overview", href: "/pro/overview" },
      { label: "Portfolios & Teams", href: "/pro/portfolio" },
      { label: "Integrations & APIs", href: "/pro/integration-api" },
      { label: "Plans & Pricing", href: "/pro/overview" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Help Center", href: "/resources/help-center" },
      {
        label: "Safety & Scam Prevention",
        href: "/resources/safety-scam-prevention",
      },
      { label: "Guides", href: "/resources/guides" },
      { label: "Contact Support", href: "/contact-us" },
    ],
  },
  {
    title: "Company & Legal",
    links: [
      { label: "About Us", href: "/about-us" },
      { label: "Contact", href: "/contact-us" },
      { label: "Privacy Notice", href: "/legal/privacy-notice" },
      { label: "Terms of Use", href: "/legal/terms-of-use" },
      {
        label: "Fair Housing",
        href: "/legal/fair-housing-anti-discrimination",
      },
      { label: "Your Privacy Choices", href: "/legal/your-privacy-choices" },
    ],
  },
];

export const trustBadges = [
  {
    Icon: EvidenceIcon,
    title: "Evidence-based checks",
    description:
      "Review available identity, authority, and listing evidence, where provided.",
    href: "/how-it-works/verification-authority",
  },
  {
    Icon: HousingIcon,
    title: "Fair housing",
    description:
      "We support equal opportunity and applicable housing protections.",
    href: "/legal/fair-housing-anti-discrimination",
  },
  {
    Icon: PrivacyIcon,
    title: "Privacy & security",
    description:
      "Manage your privacy preferences and learn about our security practices.",
    href: "/legal/privacy-notice",
  },
  {
    Icon: SupportIcon,
    title: "Support & reporting",
    description: "Get help, ask a question, or report a safety concern.",
    href: "/how-it-works/payments-safety-support",
  },
] as const;

export const footerOffices = [
  {
    title: "Global Headquarters",
    city: "Sacramento, California",
    lines: [
      "1401 21st Street, Suite R, Sacramento,",
      "CA 95811, United States",
    ],
  },
  {
    title: "European Headquarters",
    city: "London",
    lines: [
      "167–169 Great Portland Street,",
      "5th Floor, London W1W 5PF,",
      "United Kingdom",
    ],
  },
  {
    title: "Pan-Asian Headquarters",
    city: "Bengaluru",
    lines: [
      "No. 17, 2nd Floor, 7th Main Road,",
      "II Stage, Hoysala Nagar, Indiranagar,",
      "Bengaluru North, Bengaluru,",
      "Karnataka 560038, India",
    ],
  },
  {
    title: "Pan-African Headquarters",
    city: "Johannesburg",
    lines: [
      "9th Floor, 5th Street, Sandhurst,",
      "Sandton, Johannesburg,",
      "Gauteng 2196, South Africa",
    ],
  },
] as const;
