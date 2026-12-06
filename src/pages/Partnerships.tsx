import { PageShell } from "@/components/Form"

const EMAIL = "partnerships@ometsey.com";

const WHO = [
    { title: "Models & Talent", body: "Models and personalities interested in fashion campaigns, editorials, lookbooks and brand projects." },
    { title: "Influencers & Content Creators", body: "Creators whose personal style, audience and creative direction align with the Ometsey aesthetic." },
    { title: "Photographers & Videographers", body: "Visual storytellers interested in fashion campaigns, creative direction and editorial projects." },
    { title: "Artisans & Craftspeople", body: "Skilled makers and craftspeople whose techniques and expertise can contribute to our creative process." },
    { title: "Stylists & Creative Professionals", body: "Fashion stylists, makeup artists, creative directors and other professionals interested in collaborative projects." },
    { title: "Brands & Organisations", body: "Businesses, institutions and organisations interested in aligned campaigns, events and strategic partnerships." },
];

export function Partnerships() {
    return (
        <PageShell title="Partnerships & Collaborations">
            <div className="mx-auto max-w-3xl space-y-5 text-[14px] leading-7 text-black/75">
                <p>At Ometsey, we believe in the power of collaboration and the beauty of bringing creative perspectives together.</p>
                <p>We are always open to connecting with individuals, creatives and organisations whose vision, craft and values align with ours. From models, influencers and photographers to artisans, stylists, designers and other creative professionals, we welcome opportunities to collaborate, exchange ideas and create meaningful experiences.</p>
                <p>Whether through creative projects, brand features, artistic collaborations or strategic partnerships, we look forward to building relationships that inspire, create value and celebrate the art of thoughtful expression.</p>
                <p>If you share our appreciation for creativity, individuality and timeless style, we would love to hear from you.</p>

                <h2 className="pt-6 text-[13px] font-normal uppercase tracking-[0.08em] text-black">Who can collaborate with us?</h2>
                <dl className="m-0 space-y-6">
                    {WHO.map((w) => (
                        <div key={w.title}>
                            <dt className="text-[13px] uppercase tracking-[0.08em] text-black">{w.title}</dt>
                            <dd className="m-0 mt-1">{w.body}</dd>
                        </div>
                    ))}
                </dl>

                <p className="pt-6">Submit a Partnership enquiry via email <a href={`mailto:${EMAIL}`} className="ulink">{EMAIL}</a></p>
            </div>
        </PageShell>
    );
}
