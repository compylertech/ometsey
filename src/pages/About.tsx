import { Link } from "react-router-dom"
import { PageShell } from "@/components/Form"
import { Lines, Paras } from "@/components/PageText"
import { ABOUT } from "@/lib/page-defaults"
import { useStructuredPage } from "@/lib/use-saved-page"

// Copy as published on ometsey.com/about-us.
const STATEMENTS = [
    { title: "Our Mission", body: "Our mission is to empower women through timeless, sophisticated fashion that celebrates individuality, confidence, and strength. We are committed to creating high-quality, meticulously crafted garments that fuse classic elegance with modern style, enabling women to express their unique identity with grace and authenticity. Proudly rooted in Ghanaian craftsmanship, we aim to deliver an exceptional, personalized experience that inspires confidence and leaves a lasting impact." },
    { title: "Our Vision", body: "Our vision is to become a globally recognized fashion brand known for its impeccable design, sustainable practices, and dedication to empowering women. We strive to redefine modern African fashion by creating enduring, versatile pieces that transcend trends and stand the test of time, all while promoting ethical craftsmanship and local artistry. Through our designs, we aspire to inspire a new generation of confident, powerful women who lead with style and purpose." },
    { title: "Our Commitment", body: "OMETSEY is committed to excellence, not just in the quality of our garments, but in the experience we provide for every client. From the moment you engage with us, whether online or in person, we are dedicated to offering you a seamless, personalized, and memorable journey. We believe that fashion should not only be beautiful but also ethical and sustainable, which is why we prioritize using high-quality, locally sourced materials and supporting local artisans in every stage of production. Our commitment to sustainability extends beyond our designs—we believe in slow fashion and the importance of investing in pieces that last. Every OMETSEY garment is crafted with care and attention to detail, ensuring that it remains a timeless addition to your wardrobe for years to come." },
    { title: "The OMETSEY Woman", body: "The OMETSEY woman is more than just a fashionista—she is a trendsetter, a woman of substance, and a beacon of strength and confidence. She leads with her heart and her mind, making her mark on the world with every step she takes. OMETSEY celebrates this woman by providing clothing that complements her lifestyle, enhances her confidence, and underscores her elegance. We design for the woman who is unapologetically herself. She embraces her power, radiates positivity, and influences others through her grace and resilience. To be an OMETSEY woman is to embody strength, beauty, and sophistication." },
];

const WHY = [
    { title: "Our Philosophy", body: "We believe fashion is more than just clothing; it’s a form of self-expression, confidence, and power. Our philosophy centers around creating versatile, timeless pieces that not only elevate your wardrobe but also empower you to embrace your uniqueness. We design for the modern woman who values quality, elegance, and individuality." },
    { title: "Our Designs", body: "Our design aesthetic is rooted in clean, minimalist lines, impeccable tailoring, and unexpected details that give each piece a distinctive edge. From simple, elegant made-to-order garments to intricately designed bespoke creations, our pieces are crafted to be enduring staples in your wardrobe. We work with carefully selected fabrics and materials, ensuring every garment is not only beautiful but also durable and sustainable." },
    { title: "The Bespoke Experience", body: "For those looking for a more personalized touch, OMETSEY offers an exclusive bespoke service that provides a one-on-one design experience with our Creative Director, Darkwaa Edna. The bespoke process is a journey that begins with a personal consultation, either in person or virtually, where clients can share their vision and ideas for the perfect outfit or gown." },
];

const VALUES = [
    { title: "Empowerment", body: "We believe in empowering women through fashion that celebrates individuality, strength, and confidence, making each woman feel bold and unapologetically herself." },
    { title: "Timeless Elegance", body: "Our designs embody a blend of classic sophistication and modern edge, ensuring that each piece remains a versatile, enduring staple in every woman’s wardrobe." },
    { title: "Craftsmanship", body: "We are dedicated to the art of meticulous craftsmanship, using high-quality materials and precise tailoring to create garments that reflect excellence and attention to detail." },
    { title: "Sustainability", body: "We are committed to ethical and sustainable fashion practices, promoting the use of locally sourced materials and supporting slow fashion that respects both people and the environment." },
    { title: "Individuality", body: "We honor the uniqueness of every woman by offering personalized, bespoke fashion that reflects her distinct style, allowing her to express her identity with grace and originality." },
    { title: "Cultural Heritage", body: "Rooted in Ghanaian culture, we celebrate and preserve our rich African heritage through our designs, blending traditional artistry with contemporary fashion for a global audience." },
];

const heading = "text-[13px] uppercase tracking-[0.08em]";
const body = "text-[13px] leading-6 text-black/70";

/**
 * The earlier About Us page (story, mission, vision, why choose us, values, founder). Kept in case it is wanted
 * again: to bring it back, point the route at AboutPrevious. Not shown anywhere now.
 */
export function AboutPrevious() {
    return (
        <PageShell title="About Us">
            <p className="mx-auto max-w-3xl text-center text-[14px] leading-7">
                Welcome to OMETSEY, a contemporary women’s fashion brand rooted in the vibrant culture of Ghana and designed for the confident, stylish woman of today. Founded in 2017 by Darkwaa Edna, OMETSEY offers a unique blend of classic sophistication and modern elegance, with a commitment to creating timeless pieces that empower women to express their personal style with confidence.
            </p>

            <div className="mt-16 grid items-center gap-10 md:grid-cols-2">
                <img src="/images/about/brand.jpg" alt="OMETSEY" className="mx-auto w-full max-w-[520px]" />
                <div className="mx-auto max-w-lg">
                    <h2 className="mb-5 text-[18px] uppercase">Our Story</h2>
                    <p className={body}>As someone who has always favored clean lines, timeless designs, and minimalistic sophistication, Edna sought to build a brand that reflects her belief that fashion is not just about what you wear, but how it makes you feel. Her love for fashion that combines simplicity with a slight edge inspired the foundation of OMETSEY—where every piece is a statement of strength, style, and elegance.</p>
                    <p className={`${body} mt-4`}>Proudly made in Ghana, our brand is deeply connected to our African roots, reflecting the rich cultural heritage of West Africa through the use of locally sourced fabrics and traditional craftsmanship. Each OMETSEY piece is a testament to the artistry and meticulous attention to detail that goes into every garment we create.</p>
                </div>
            </div>

            <div className="mx-auto mt-20 grid max-w-5xl gap-x-16 gap-y-12 md:grid-cols-2">
                {STATEMENTS.map((s) => (
                    <div key={s.title}>
                        <h2 className="mb-4 text-[18px] uppercase">{s.title}</h2>
                        <p className={body}>{s.body}</p>
                    </div>
                ))}
            </div>
            <div className="mt-10 text-center"><Link to="/collections/all" className="label ulink">Shop Now</Link></div>

            <h2 className="mb-10 mt-24 text-center text-[18px] uppercase">Why Choose Us</h2>
            <div className="grid gap-10 md:grid-cols-3">
                {WHY.map((w) => (
                    <div key={w.title} className="border border-line p-8">
                        <h3 className={`${heading} mb-4`}>{w.title}</h3>
                        <p className={body}>{w.body}</p>
                    </div>
                ))}
            </div>

            <h2 className="mb-10 mt-24 text-center text-[18px] uppercase">Our Core Values</h2>
            <div className="grid gap-x-10 gap-y-10 md:grid-cols-3">
                {VALUES.map((v) => (
                    <div key={v.title}>
                        <h3 className={`${heading} mb-3`}>{v.title}</h3>
                        <p className={body}>{v.body}</p>
                    </div>
                ))}
            </div>

            <div className="mt-24 flex flex-col items-center text-center">
                <h2 className="mb-8 text-[18px] uppercase">Meet Our Founder &amp; Creative Director</h2>
                <img src="/images/about/founder.png" alt="Darkwaa Edna" className="w-56" />
                <p className="mt-6 text-[14px] uppercase tracking-[0.08em]">Darkwaa Edna</p>
                <p className="mt-1 text-[12px] text-black/60">Founder / Creative Director</p>
            </div>
        </PageShell>
    );
}

const heading2 = "mb-6 text-[12px] font-normal uppercase tracking-[0.3em]";
const lead = "text-[26px] font-light leading-10 md:text-[30px]";
const copy = "space-y-5 text-[14px] leading-7";

/**
 * The About page: bands of colour and pictures, so it reads as a story, not a column of text. The layout is fixed; the words and
 * pictures come from what the shop saved in its admin (Pages), and from the text built into ABOUT until then. A field the shop
 * has emptied is left out.
 */
export function About() {
    const c = useStructuredPage(ABOUT);
    if (!c) return <h1 className="px-5 pt-6 text-[18px] font-normal uppercase lg:px-6">About Ometsey</h1>;
    const t = c.text;
    const commitments = c.list("commitments");
    return (
        <>
            <h1 className="px-5 pt-6 text-[18px] font-normal uppercase lg:px-6">About Ometsey</h1>

            {(t("introImage") || t("tagline") || t("introText")) && (
                <section className="px-5 py-16 lg:px-6 lg:py-24">
                    <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2 md:gap-20">
                        {t("introImage") && <img src={t("introImage")} alt="OMETSEY" className="mx-auto w-full max-w-[520px]" />}
                        <div>
                            {t("tagline") && <p className="m-0 text-[40px] font-light leading-[1.15] tracking-wide text-brand md:text-[52px]"><Lines text={t("tagline")} /></p>}
                            {t("introText") && <div className={`${copy} mt-10 text-black/70`}><Paras text={t("introText")} /></div>}
                        </div>
                    </div>
                </section>
            )}

            {(t("portraitImage") || t("nameHeading") || t("nameLead") || t("nameText")) && (
                <section className="bg-[#f1ebdf] px-5 py-16 lg:px-6 lg:py-24">
                    <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[280px_1fr] md:gap-20">
                        <figure className="m-0 flex flex-col items-center md:items-start">
                            {t("portraitImage") && <img src={t("portraitImage")} alt={t("founderName") || "Founder"} className="w-60 md:w-full" />}
                            {t("founderName") && <figcaption className="mt-5 text-[13px] uppercase tracking-[0.08em]">{t("founderName")}</figcaption>}
                            {t("founderRole") && <p className="m-0 mt-1 text-[12px] text-black/60">{t("founderRole")}</p>}
                        </figure>
                        <div>
                            {t("nameHeading") && <h2 className={heading2}>{t("nameHeading")}</h2>}
                            {t("nameLead") && <p className={`${lead} m-0 mb-8`}>{t("nameLead")}</p>}
                            {t("nameText") && <div className={`${copy} text-black/70`}><Paras text={t("nameText")} /></div>}
                        </div>
                    </div>
                </section>
            )}

            {(t("philosophyHeading") || t("philosophyLead") || t("philosophyText")) && (
                <section className="px-5 py-20 text-center lg:px-6 lg:py-28">
                    {t("philosophyHeading") && <h2 className={heading2}>{t("philosophyHeading")}</h2>}
                    {t("philosophyLead") && <p className={`${lead} mx-auto m-0 max-w-4xl`}>{t("philosophyLead")}</p>}
                    {t("philosophyText") && <div className={`${copy} mx-auto mt-14 grid max-w-4xl gap-x-16 gap-y-5 space-y-0 text-left text-black/70 md:grid-cols-2`}><Paras text={t("philosophyText")} /></div>}
                </section>
            )}

            {(t("womanHeading") || t("womanLead") || t("womanText") || t("womanClosing")) && (
                <section className="bg-brand px-5 py-20 text-center text-white lg:px-6 lg:py-28">
                    {t("womanHeading") && <h2 className={`${heading2} text-white/70`}>{t("womanHeading")}</h2>}
                    {t("womanLead") && <p className={`${lead} mx-auto m-0 max-w-3xl`}>{t("womanLead")}</p>}
                    {t("womanText") && <div className={`${copy} mx-auto mt-10 max-w-3xl text-white/80`}><Paras text={t("womanText")} /></div>}
                    {t("womanClosing") && <p className="m-0 mt-14 text-[22px] font-light uppercase tracking-[0.25em] md:text-[28px]">{t("womanClosing")}</p>}
                </section>
            )}

            {(t("commitmentHeading") || commitments.length > 0) && (
                <section className="px-5 py-20 lg:px-6 lg:py-28">
                    {t("commitmentHeading") && <h2 className={`${heading2} text-center`}>{t("commitmentHeading")}</h2>}
                    <div className="mx-auto mt-12 grid max-w-6xl gap-10 md:grid-cols-3">
                        {commitments.map((item, n) => (
                            <div key={n} className="border-t border-black/30 pt-6">
                                <p className="m-0 mb-4 text-[34px] font-light text-brand">0{n + 1}</p>
                                <p className="m-0 text-[14px] leading-7 text-black/70">{item.body}</p>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {t("closingLine") && (
                <section className="bg-[#f1ebdf] px-5 py-16 text-center lg:px-6">
                    <p className="mx-auto m-0 max-w-4xl text-[15px] uppercase leading-8 tracking-[0.18em] md:text-[18px]">{t("closingLine")}</p>
                </section>
            )}
        </>
    );
}
