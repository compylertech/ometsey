// The Baaba-Beige photograph from the shop's own library, sized for a banner.
const BANNER = "https://res.cloudinary.com/dm42zhzrf/image/upload/f_auto,q_auto,w_1600/v1796056874/uploads/pblfayrigg2tgix0kkq3.jpg";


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
        <>
            {/* Banner: the photograph beside the opening line, on the brand's sand colour. */}
            <section className="grid bg-[#f1ebdf] md:min-h-[560px] md:grid-cols-2">
                <img src={BANNER} alt="Baaba-Beige, from Refined Basics II" className="h-[420px] w-full object-cover object-[50%_28%] md:order-2 md:h-full" />
                <div className="flex flex-col justify-center px-6 py-14 md:px-14 lg:px-20">
                    <h1 className="m-0 mb-8 text-[12px] font-normal uppercase tracking-[0.3em] text-brand">Partnerships &amp; Collaborations</h1>
                    <p className="m-0 text-[28px] font-light leading-[1.35] md:text-[36px]">At Ometsey, we believe in the power of collaboration and the beauty of bringing creative perspectives together.</p>
                </div>
            </section>

            <section className="px-5 pb-20 pt-16 lg:px-6">
                <div className="mx-auto max-w-3xl space-y-5 text-center text-[14px] leading-7 text-black/70">
                    <p>We are always open to connecting with individuals, creatives and organisations whose vision, craft and values align with ours. From models, influencers and photographers to artisans, stylists, designers and other creative professionals, we welcome opportunities to collaborate, exchange ideas and create meaningful experiences.</p>
                    <p>Whether through creative projects, brand features, artistic collaborations or strategic partnerships, we look forward to building relationships that inspire, create value and celebrate the art of thoughtful expression.</p>
                    <p>If you share our appreciation for creativity, individuality and timeless style, we would love to hear from you.</p>
                </div>

                <h2 className="mb-10 mt-24 text-center text-[18px] font-normal uppercase">Who can collaborate with us?</h2>
                <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {WHO.map((w) => (
                        <div key={w.title} className="border border-line p-8">
                            <h3 className="mb-4 text-[13px] font-normal uppercase tracking-[0.08em]">{w.title}</h3>
                            <p className="m-0 text-[13px] leading-6 text-black/70">{w.body}</p>
                        </div>
                    ))}
                </div>

                <div className="mx-auto mt-20 max-w-3xl border-t border-line pt-12 text-center text-[14px] leading-7">
                    <p className="m-0">Submit a Partnership enquiry via email</p>
                    <a href={`mailto:${EMAIL}`} className="label ulink mt-3 inline-block normal-case">{EMAIL}</a>
                </div>
            </section>
        </>
    );
}
