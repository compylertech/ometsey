import { Link } from "react-router-dom"
import { PageShell } from "@/components/Form"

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

/** The About page as currently published: bands of colour and pictures, so it reads as a story, not a column of text. */
export function About() {
    return (
        <>
            <h1 className="px-5 pt-6 text-[18px] font-normal uppercase lg:px-6">About Ometsey</h1>

            <section className="px-5 py-16 lg:px-6 lg:py-24">
                <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2 md:gap-20">
                    <img src="/images/about/brand.jpg" alt="OMETSEY" className="mx-auto w-full max-w-[520px]" />
                    <div>
                        <p className="m-0 text-[40px] font-light leading-[1.15] tracking-wide text-brand md:text-[52px]">Classic.<br />Elegant.<br />Graceful.</p>
                        <div className={`${copy} mt-10 text-black/70`}>
                            <p>OMETSEY is a contemporary womenswear brand founded in 2017 by Darkwaa Edna in Ghana, West Africa. Rooted in a philosophy of timeless elegance and modern sophistication, the brand creates thoughtfully designed pieces that celebrate the individuality, confidence and strength of the modern woman.</p>
                            <p>Defined by clean cuts, refined silhouettes, impeccable finishes and distinctive details with a minimal twist, Ometsey brings together classic sensibilities and contemporary design. Each piece is thoughtfully considered, crafted with carefully selected fabrics and an appreciation for quality, versatility and enduring style.</p>
                            <p>Our design philosophy is centred on creating clothing that transcends fleeting trends. We believe in pieces that work effortlessly across occasions, transition seamlessly through the day and remain relevant season after season. From understated wardrobe essentials to distinctive statement creations, every design is an expression of refined simplicity and considered elegance.</p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="bg-[#f1ebdf] px-5 py-16 lg:px-6 lg:py-24">
                <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[280px_1fr] md:gap-20">
                    <figure className="m-0 flex flex-col items-center md:items-start">
                        <img src="/images/about/portrait.jpg" alt="Darkwaa Edna" className="w-60 md:w-full" />
                        <figcaption className="mt-5 text-[13px] uppercase tracking-[0.08em]">Darkwaa Edna</figcaption>
                        <p className="m-0 mt-1 text-[12px] text-black/60">Founder / Creative Director</p>
                    </figure>
                    <div>
                        <h2 className={heading2}>The meaning behind the name</h2>
                        <p className={`${lead} m-0 mb-8`}>Ometsey is more than a name; it is an identity and a philosophy.</p>
                        <div className={`${copy} text-black/70`}>
                            <p>The name is the local name of our founder, Edna, traditionally given to firstborn girls within the Ga-Adangbe tribe of Ghana. Firstborns are associated with leadership, guidance, nurturing and strength. They are regarded as mentors, guardians and dependable pillars for those around them.</p>
                            <p>These qualities form the foundation of the brand and inspire the woman Ometsey represents: a woman of substance, meaning and purpose. A woman who leads with confidence, embraces her individuality and expresses herself with intention.</p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="px-5 py-20 text-center lg:px-6 lg:py-28">
                <h2 className={heading2}>Our design philosophy</h2>
                <p className={`${lead} mx-auto m-0 max-w-4xl`}>At Ometsey, we believe that true style is not defined by trends but by individuality, confidence and the ability to make a lasting impression.</p>
                <div className={`${copy} mx-auto mt-14 grid max-w-4xl gap-x-16 gap-y-5 space-y-0 text-left text-black/70 md:grid-cols-2`}>
                    <p>Our aesthetic is an interplay of classic elegance and modern sophistication, expressed through clean cuts, considered proportions, carefully selected fabrics and rare details. We embrace simplicity without overlooking distinction, creating pieces that are subtle yet elevated, bold yet minimal.</p>
                    <p>Our collections are designed with versatility at their core, offering a thoughtful balance of everyday refinement and occasion-worthy elegance.</p>
                </div>
            </section>

            <section className="bg-brand px-5 py-20 text-center text-white lg:px-6 lg:py-28">
                <h2 className={`${heading2} text-white/70`}>The Ometsey woman</h2>
                <p className={`${lead} mx-auto m-0 max-w-3xl`}>She is confident, intentional and unapologetically herself.</p>
                <div className={`${copy} mx-auto mt-10 max-w-3xl text-white/80`}>
                    <p>She understands that style is a reflection of who she is, not simply what she wears. She values quality over excess, substance over trends and individuality over convention.</p>
                    <p>She is a leader, a nurturer, a visionary and a woman of influence. She moves with grace, carries herself with confidence and makes her presence felt without needing to announce it.</p>
                </div>
                <p className="m-0 mt-14 text-[22px] font-light uppercase tracking-[0.25em] md:text-[28px]">She is the Ometsey woman.</p>
            </section>

            <section className="px-5 py-20 lg:px-6 lg:py-28">
                <h2 className={`${heading2} text-center`}>Our commitment</h2>
                <div className="mx-auto mt-12 grid max-w-6xl gap-10 md:grid-cols-3">
                    {[
                        "We are committed to creating meaningful fashion through thoughtful design, quality craftsmanship and an appreciation for the details that make each piece distinctive.",
                        "Proudly rooted in Ghana, we draw inspiration from our cultural heritage while embracing a contemporary design language that speaks to the modern woman, wherever she may be.",
                        "Our ambition is to create a lasting wardrobe of versatile, timeless pieces that women return to, cherish and wear with confidence for years to come.",
                    ].map((text, n) => (
                        <div key={n} className="border-t border-black/30 pt-6">
                            <p className="m-0 mb-4 text-[34px] font-light text-brand">0{n + 1}</p>
                            <p className="m-0 text-[14px] leading-7 text-black/70">{text}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="bg-[#f1ebdf] px-5 py-16 text-center lg:px-6">
                <p className="mx-auto m-0 max-w-4xl text-[15px] uppercase leading-8 tracking-[0.18em] md:text-[18px]">
                    OMETSEY — For the woman of substance leading in style and living in purpose.
                </p>
            </section>
        </>
    );
}
