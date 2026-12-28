import {
  Accessibility,
  ArrowLeftRight,
  BadgeCheck,
  BarChart3,
  Bed,
  BookA,
  BookOpen,
  Briefcase,
  Building,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CirclePlus,
  CircleHelp,
  ClipboardList,
  Cookie,
  DoorOpen,
  FileLock,
  FileSearch,
  FileText,
  Folder,
  Gauge,
  GraduationCap,
  Handshake,
  Headphones,
  HeartPulse,
  House,
  IdCard,
  Inbox,
  Info,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LayoutList,
  LifeBuoy,
  ListChecks,
  Lock,
  Megaphone,
  MessageCircle,
  Newspaper,
  Plane,
  Plug,
  Reply,
  Route,
  Scale,
  ScrollText,
  Search,
  SearchCheck,
  Shield,
  ShieldCheck,
  Tag,
  TriangleAlert,
  UserCog,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";

export type MenuItem = {
  label: string;
  href: string;
  icon?: LucideIcon;
  image?: string;
};
export type MenuColumn = { title: string; items: MenuItem[] };
export type MenuAside =
  | {
      type: "image";
      image: string;
      title: string[];
      text?: string;
      cta: string;
      ctaHref: string;
    }
  | {
      type: "doors";
      heading?: string;
      buttons: { label: string; href: string; primary?: boolean }[];
    };
export type MenuSection = {
  key: string;
  label: string;
  href: string;
  heading: string;
  subtitle?: string;
  icon: LucideIcon;
  width: number;
  columns: MenuColumn[];
  aside?: MenuAside;
};

const i = (label: string, icon: LucideIcon, href = "#"): MenuItem => ({
  label,
  icon,
  href,
});
const loc = (label: string, n: number, href = "/rooms-by-city"): MenuItem => ({
  label,
  image: `/images/navbar/loc${n}.jpg`,
  href,
});

export const menuSections: MenuSection[] = [
  {
    key: "find",
    label: "Find a Room",
    href: "/find-a-room",
    heading: "Find Your Next Room",
    subtitle: "Search private rooms for stays of 30 nights or longer.",
    icon: House,
    width: 1172,
    columns: [
      {
        title: "Explore Rooms",
        items: [
          i("Browse All Rooms", Search, "/find-a-room/search-rooms"),
          i(
            "Rooms Near Universities",
            GraduationCap,
            "/find-a-room/university-rooms",
          ),
          i(
            "Rooms for Professionals",
            Briefcase,
            "/find-a-room/work-healthcare-rooms",
          ),
          i(
            "International Relocation",
            Plane,
            "/find-a-room/international-moves",
          ),
          i("Accessible Rooms", Accessibility, "/find-a-room/search-rooms"),
        ],
      },
      {
        title: "Rent With Confidence",
        items: [
          i("How Search Works", SearchCheck, "/how-it-works/for-room-seekers"),
          i(
            "Verification & Room Evidence",
            IdCard,
            "/how-it-works/verification-authority",
          ),
          i(
            "Viewings & Applications",
            Calendar,
            "/how-it-works/for-room-seekers",
          ),
          i(
            "Rental Costs & Agreements",
            FileText,
            "/how-it-works/room-passport",
          ),
          i(
            "Safety & Scam Prevention",
            TriangleAlert,
            "/resources/safety-scam-prevention",
          ),
        ],
      },
      {
        title: "Popular Locations",
        items: [
          loc("New York", 1, "/rooms-by-city"),
          loc("London", 2, "/rooms-by-city"),
          loc("Bengaluru", 3, "/rooms-by-city"),
          loc("Johannesburg", 4, "/rooms-by-city"),
          { label: "More Cities", href: "/rooms-by-city" },
        ],
      },
    ],
    aside: {
      type: "image",
      image: "/images/navbar/1.png",
      title: ["Know the room.", "Know the process."],
      text: "Review listing details, available evidence, and next steps.",
      cta: "Explore Rooms",
      ctaHref: "/find-a-room/search-rooms",
    },
  },
  {
    key: "list",
    label: "List a Room",
    href: "/list-a-room",
    heading: "List a Room",
    icon: KeyRound,
    width: 1004,
    columns: [
      {
        title: "Getting Started",
        items: [
          i(
            "List Your Room",
            CirclePlus,
            "https://app.zoikorooms.com/account/login",
          ),
          i("Who Can List?", CircleHelp, "/list-a-room"),
          i(
            "Owner & Agent Verification",
            ShieldCheck,
            "/list-a-room/landlords-agents",
          ),
          i(
            "Listing Requirements",
            ListChecks,
            "/list-a-room/requirements-pricing",
          ),
          i("Listing Fees & Pricing", Tag, "/list-a-room/requirements-pricing"),
        ],
      },
      {
        title: "Manage Listings",
        items: [
          i(
            "My Listings",
            LayoutList,
            "https://app.zoikorooms.com/account/login",
          ),
          i(
            "Availability Calendar",
            CalendarDays,
            "https://app.zoikorooms.com/account/login",
          ),
          i(
            "Enquiries & Applications",
            Inbox,
            "https://app.zoikorooms.com/account/login",
          ),
          i("Rental Records", Folder, "/how-it-works/room-passport"),
          i("Provider Help", LifeBuoy, "/resources/help-center"),
        ],
      },
    ],
    aside: {
      type: "image",
      image: "/images/navbar/2.png",
      title: ["Make your room", "easier to discover."],
      cta: "Start a Listing",
      ctaHref: "https://app.zoikorooms.com/account/login",
    },
  },
  {
    key: "how",
    label: "How It Works",
    href: "/how-it-works",
    heading: "How It Works",
    icon: Route,
    width: 990,
    columns: [
      {
        title: "For Room Seekers",
        items: [
          i("Search & Compare", Search, "/how-it-works/for-room-seekers"),
          i(
            "Review Listing Evidence",
            FileSearch,
            "/how-it-works/room-passport",
          ),
          i(
            "Contact Providers",
            MessageCircle,
            "/how-it-works/for-room-seekers",
          ),
          i(
            "Viewings & Applications",
            Calendar,
            "/how-it-works/for-room-seekers",
          ),
          i(
            "Rental Agreements",
            FileText,
            "/how-it-works/payments-safety-support",
          ),
          i("Moving In", DoorOpen, "/how-it-works"),
        ],
      },
      {
        title: "For Providers",
        items: [
          i(
            "Create an Account",
            UserPlus,
            "https://app.zoikorooms.com/account/login",
          ),
          i(
            "Verify Authority",
            ShieldCheck,
            "/how-it-works/verification-authority",
          ),
          i(
            "Publish a Listing",
            Megaphone,
            "https://app.zoikorooms.com/account/login",
          ),
          i("Respond to Enquiries", Reply, "/how-it-works/for-providers"),
          i("Manage a Rental", KeyRound, "/how-it-works/for-providers"),
        ],
      },
      {
        title: "Trust & Help",
        items: [
          i(
            "Verification Explained",
            BadgeCheck,
            "/how-it-works/verification-authority",
          ),
          i("Safety Center", Shield, "/how-it-works/payments-safety-support"),
          i("Support", Headphones, "/resources/help-center"),
          i("Dispute Process", Scale, "/how-it-works/payments-safety-support"),
        ],
      },
    ],
  },
  {
    key: "org",
    label: "Organizations",
    href: "/organizations",
    heading: "Organizations",
    icon: Building,
    width: 1004,
    columns: [
      {
        title: "Who We Serve",
        items: [
          i(
            "Universities & Colleges",
            GraduationCap,
            "/organizations/universities",
          ),
          i(
            "Employers & Corporate Housing",
            Briefcase,
            "/organizations/employers",
          ),
          i(
            "Healthcare Organizations",
            HeartPulse,
            "/organizations/healthcare",
          ),
          i(
            "Relocation Providers",
            Plane,
            "/organizations/relocation-mobility",
          ),
          i(
            "Public-Sector Organizations",
            Landmark,
            "/organizations/government-public-sector",
          ),
        ],
      },
      {
        title: "Solutions",
        items: [
          i("Accommodation Sourcing", Bed, "/organizations"),
          i("Programs & Partnerships", Handshake, "/organizations"),
          i("Team Access", Users, "/pro/portfolio"),
          i(
            "Reporting & Governance",
            BarChart3,
            "/pro/compliance-and-verification",
          ),
        ],
      },
    ],
    aside: {
      type: "doors",
      heading: "Engagement",
      buttons: [
        { label: "Organization Overview", href: "/organizations" },
        { label: "Contact Partnerships", href: "/organizations" },
        {
          label: "Request a Consultation",
          href: "/organizations",
          primary: true,
        },
      ],
    },
  },
  {
    key: "pro",
    label: "Zoiko Rooms Pro",
    href: "/pro/overview",
    heading: "Zoiko Rooms Pro",
    icon: LayoutDashboard,
    width: 1004,
    columns: [
      {
        title: "Pro Operations",
        items: [
          i("Pro Overview", Gauge, "/pro/overview"),
          i("Properties & Rooms", Building2, "/pro/portfolio"),
          i("Availability & Occupancy", CalendarCheck, "/pro/portfolio"),
          i("Applications & Tenancies", ClipboardList, "/pro/applications"),
          i(
            "Agreements & Records",
            FileText,
            "/pro/compliance-and-verification",
          ),
        ],
      },
      {
        title: "Business & Technology",
        items: [
          i("Plans & Pricing", Tag, "/pro/overview"),
          i("Team Access & Permissions", UserCog, "/manage-multiple-rooms"),
          i("Analytics & Reporting", BarChart3, "/compliance-tooling"),
          i("Integrations & APIs", Plug, "/pro/integration-api"),
        ],
      },
    ],
    aside: {
      type: "doors",
      buttons: [
        { label: "Compare Plans", href: "/pro/overview", primary: true },
        { label: "Request a Demo", href: "/pro/overview" },
        {
          label: "Sign In to Pro",
          href: "https://app.zoikorooms.com/account/login",
        },
      ],
    },
  },
  {
    key: "resources",
    label: "Resources",
    href: "/resources",
    heading: "Resources",
    icon: BookOpen,
    width: 980,
    columns: [
      {
        title: "Help & Learning",
        items: [
          i("Help Center", LifeBuoy, "/resources/help-center"),
          i("Search & Listing Guides", BookOpen, "/resources/guides"),
          i("FAQs", CircleHelp, "/resources/help-center"),
          i("Rental Glossary", BookA, "/resources/glossary"),
          i("Contact Support", Headphones, "/resources/help-center"),
        ],
      },
      {
        title: "Trust & Safety",
        items: [
          i(
            "Verification Explained",
            BadgeCheck,
            "/how-it-works/verification-authority",
          ),
          i(
            "Fraud & Scam Prevention",
            TriangleAlert,
            "/resources/safety-scam-prevention",
          ),
          i("Accessibility", Accessibility, "/resources"),
          i("Privacy & Security", Lock, "/legal/privacy-notice"),
        ],
      },
      {
        title: "Company & Policies",
        items: [
          i("About Zoiko Rooms", Info, "/about-us"),
          i("News & Updates", Newspaper, "/news"),
          i("Terms of Service", ScrollText, "/legal/terms-of-use"),
          i("Privacy Notice", FileLock, "/legal/privacy-notice"),
          i("Cookie Notice", Cookie, "/legal/cookie-notice"),
        ],
      },
    ],
  },
];

export const moreCitiesIcon = ArrowLeftRight;
