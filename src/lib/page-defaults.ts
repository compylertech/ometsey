/**
 * The fixed-layout pages the shop can edit (About, Partnerships): which fields and lists each page has, and the text and
 * pictures built into the site for them. A page shows a field's saved value once the shop has saved the page, and the
 * value here until then. The names must match the ones the backend accepts for the page.
 */

export type FieldType = "line" | "text" | "lines" | "image";
export interface FieldDef { key: string; label: string; type: FieldType; hint?: string }
export interface ListDef { key: string; label: string; titled: boolean; titleLabel?: string; bodyLabel: string; addLabel: string; itemName: string }
export interface ListItem { title: string; body: string }
export interface FieldGroup { title: string; fields: FieldDef[]; list?: ListDef }
export interface StructuredDef {
    slug: string;
    title: string;
    blurb: string;
    groups: FieldGroup[];
    fields: Record<string, string>;
    lists: Record<string, ListItem[]>;
}

const PARAS = "A blank line starts a new paragraph.";

export const ABOUT: StructuredDef = {
    slug: "about-us",
    title: "About Us",
    blurb: "Story, founder and values, in bands",
    groups: [
        { title: "Opening", fields: [
            { key: "introImage", label: "Picture", type: "image" },
            { key: "tagline", label: "Big words beside the picture", type: "lines", hint: "One word or phrase per line." },
            { key: "introText", label: "Text", type: "text", hint: PARAS },
        ] },
        { title: "Founder and the meaning of the name", fields: [
            { key: "portraitImage", label: "Founder's picture", type: "image" },
            { key: "founderName", label: "Founder's name", type: "line" },
            { key: "founderRole", label: "Founder's role", type: "line" },
            { key: "nameHeading", label: "Small heading", type: "line" },
            { key: "nameLead", label: "Large opening line", type: "text" },
            { key: "nameText", label: "Text", type: "text", hint: PARAS },
        ] },
        { title: "Our design philosophy", fields: [
            { key: "philosophyHeading", label: "Small heading", type: "line" },
            { key: "philosophyLead", label: "Large opening line", type: "text" },
            { key: "philosophyText", label: "Text", type: "text", hint: PARAS + " Shown in two columns." },
        ] },
        { title: "The Ometsey woman (brown band)", fields: [
            { key: "womanHeading", label: "Small heading", type: "line" },
            { key: "womanLead", label: "Large opening line", type: "text" },
            { key: "womanText", label: "Text", type: "text", hint: PARAS },
            { key: "womanClosing", label: "Closing line", type: "line" },
        ] },
        { title: "Our commitment", fields: [
            { key: "commitmentHeading", label: "Heading", type: "line" },
        ], list: { key: "commitments", label: "Commitments", titled: false, bodyLabel: "Text", addLabel: "Add a commitment", itemName: "Commitment" } },
        { title: "Closing line", fields: [
            { key: "closingLine", label: "Line across the bottom", type: "text" },
        ] },
    ],
    fields: {"introImage": "/images/about/brand.jpg", "tagline": "Classic.\nElegant.\nGraceful.", "introText": "OMETSEY is a contemporary womenswear brand founded in 2017 by Darkwaa Edna in Ghana, West Africa. Rooted in a philosophy of timeless elegance and modern sophistication, the brand creates thoughtfully designed pieces that celebrate the individuality, confidence and strength of the modern woman.\n\nDefined by clean cuts, refined silhouettes, impeccable finishes and distinctive details with a minimal twist, Ometsey brings together classic sensibilities and contemporary design. Each piece is thoughtfully considered, crafted with carefully selected fabrics and an appreciation for quality, versatility and enduring style.\n\nOur design philosophy is centred on creating clothing that transcends fleeting trends. We believe in pieces that work effortlessly across occasions, transition seamlessly through the day and remain relevant season after season. From understated wardrobe essentials to distinctive statement creations, every design is an expression of refined simplicity and considered elegance.", "portraitImage": "/images/about/portrait.jpg", "founderName": "Darkwaa Edna", "founderRole": "Founder / Creative Director", "nameHeading": "The meaning behind the name", "nameLead": "Ometsey is more than a name; it is an identity and a philosophy.", "nameText": "The name is the local name of our founder, Edna, traditionally given to firstborn girls within the Ga-Adangbe tribe of Ghana. Firstborns are associated with leadership, guidance, nurturing and strength. They are regarded as mentors, guardians and dependable pillars for those around them.\n\nThese qualities form the foundation of the brand and inspire the woman Ometsey represents: a woman of substance, meaning and purpose. A woman who leads with confidence, embraces her individuality and expresses herself with intention.", "philosophyHeading": "Our design philosophy", "philosophyLead": "At Ometsey, we believe that true style is not defined by trends but by individuality, confidence and the ability to make a lasting impression.", "philosophyText": "Our aesthetic is an interplay of classic elegance and modern sophistication, expressed through clean cuts, considered proportions, carefully selected fabrics and rare details. We embrace simplicity without overlooking distinction, creating pieces that are subtle yet elevated, bold yet minimal.\n\nOur collections are designed with versatility at their core, offering a thoughtful balance of everyday refinement and occasion-worthy elegance.", "womanHeading": "The Ometsey woman", "womanLead": "She is confident, intentional and unapologetically herself.", "womanText": "She understands that style is a reflection of who she is, not simply what she wears. She values quality over excess, substance over trends and individuality over convention.\n\nShe is a leader, a nurturer, a visionary and a woman of influence. She moves with grace, carries herself with confidence and makes her presence felt without needing to announce it.", "womanClosing": "She is the Ometsey woman.", "commitmentHeading": "Our commitment", "closingLine": "OMETSEY — For the woman of substance leading in style and living in purpose."},
    lists: { commitments: [{"title": "", "body": "We are committed to creating meaningful fashion through thoughtful design, quality craftsmanship and an appreciation for the details that make each piece distinctive."}, {"title": "", "body": "Proudly rooted in Ghana, we draw inspiration from our cultural heritage while embracing a contemporary design language that speaks to the modern woman, wherever she may be."}, {"title": "", "body": "Our ambition is to create a lasting wardrobe of versatile, timeless pieces that women return to, cherish and wear with confidence for years to come."}] },
};

export const PARTNERSHIPS: StructuredDef = {
    slug: "partnerships",
    title: "Partnerships & Collaborations",
    blurb: "Banner, introduction and who can collaborate",
    groups: [
        { title: "Banner", fields: [
            { key: "bannerImage", label: "Banner picture", type: "image" },
            { key: "heading", label: "Small heading", type: "line" },
            { key: "lead", label: "Large opening line", type: "text" },
        ] },
        { title: "Introduction", fields: [
            { key: "intro", label: "Text", type: "text", hint: PARAS },
        ] },
        { title: "Who can collaborate", fields: [
            { key: "whoHeading", label: "Heading", type: "line" },
        ], list: { key: "who", label: "Cards", titled: true, titleLabel: "Who", bodyLabel: "Description", addLabel: "Add a card", itemName: "Card" } },
        { title: "Contact", fields: [
            { key: "emailPrompt", label: "Line above the email", type: "line" },
            { key: "email", label: "Email address", type: "line" },
        ] },
    ],
    fields: {"bannerImage": "https://res.cloudinary.com/dm42zhzrf/image/upload/f_auto,q_auto,w_1600/v1796056874/uploads/pblfayrigg2tgix0kkq3.jpg", "heading": "Partnerships & Collaborations", "lead": "At Ometsey, we believe in the power of collaboration and the beauty of bringing creative perspectives together.", "intro": "We are always open to connecting with individuals, creatives and organisations whose vision, craft and values align with ours. From models, influencers and photographers to artisans, stylists, designers and other creative professionals, we welcome opportunities to collaborate, exchange ideas and create meaningful experiences.\n\nWhether through creative projects, brand features, artistic collaborations or strategic partnerships, we look forward to building relationships that inspire, create value and celebrate the art of thoughtful expression.\n\nIf you share our appreciation for creativity, individuality and timeless style, we would love to hear from you.", "whoHeading": "Who can collaborate with us?", "emailPrompt": "Submit a Partnership enquiry via email", "email": "partnerships@ometsey.com"},
    lists: { who: [{"title": "Models & Talent", "body": "Models and personalities interested in fashion campaigns, editorials, lookbooks and brand projects."}, {"title": "Influencers & Content Creators", "body": "Creators whose personal style, audience and creative direction align with the Ometsey aesthetic."}, {"title": "Photographers & Videographers", "body": "Visual storytellers interested in fashion campaigns, creative direction and editorial projects."}, {"title": "Artisans & Craftspeople", "body": "Skilled makers and craftspeople whose techniques and expertise can contribute to our creative process."}, {"title": "Stylists & Creative Professionals", "body": "Fashion stylists, makeup artists, creative directors and other professionals interested in collaborative projects."}, {"title": "Brands & Organisations", "body": "Businesses, institutions and organisations interested in aligned campaigns, events and strategic partnerships."}] },
};

export const STRUCTURED: StructuredDef[] = [ABOUT, PARTNERSHIPS];
