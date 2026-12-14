import { Paras } from "@/components/PageText"
import { PARTNERSHIPS } from "@/lib/page-defaults"
import { useStructuredPage } from "@/lib/use-saved-page"

/**
 * Partnerships & Collaborations: a banner, an introduction, who can collaborate and how to get in touch. The layout is fixed;
 * the words and the picture come from what the shop saved in its admin (Pages), and from the text built into PARTNERSHIPS until
 * then. A field the shop has emptied is left out.
 */
export function Partnerships() {
    const c = useStructuredPage(PARTNERSHIPS);
    if (!c) return <div className="min-h-[60vh]" />;
    const t = c.text;
    const who = c.list("who");
    return (
        <>
            {/* Banner: the photograph beside the opening line, on the brand's sand colour. */}
            <section className={`grid bg-[#f1ebdf] md:min-h-[560px] ${t("bannerImage") ? "md:grid-cols-2" : ""}`}>
                {t("bannerImage") && <img src={t("bannerImage")} alt={t("heading") || "Partnerships"} className="h-[420px] w-full object-cover object-[50%_28%] md:order-2 md:h-full" />}
                <div className="flex flex-col justify-center px-6 py-14 md:px-14 lg:px-20">
                    <h1 className="m-0 mb-8 text-[12px] font-normal uppercase tracking-[0.3em] text-brand">{t("heading") || "Partnerships"}</h1>
                    {t("lead") && <p className="m-0 text-[28px] font-light leading-[1.35] md:text-[36px]">{t("lead")}</p>}
                </div>
            </section>

            <section className="px-5 pb-20 pt-16 lg:px-6">
                {t("intro") && <div className="mx-auto max-w-3xl space-y-5 text-center text-[14px] leading-7 text-black/70"><Paras text={t("intro")} /></div>}

                {t("whoHeading") && <h2 className="mb-10 mt-24 text-center text-[18px] font-normal uppercase">{t("whoHeading")}</h2>}
                {who.length > 0 && (
                    <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {who.map((w, n) => (
                            <div key={n} className="border border-line p-8">
                                {w.title && <h3 className="mb-4 text-[13px] font-normal uppercase tracking-[0.08em]">{w.title}</h3>}
                                {w.body && <p className="m-0 text-[13px] leading-6 text-black/70">{w.body}</p>}
                            </div>
                        ))}
                    </div>
                )}

                {(t("emailPrompt") || t("email")) && (
                    <div className="mx-auto mt-20 max-w-3xl border-t border-line pt-12 text-center text-[14px] leading-7">
                        {t("emailPrompt") && <p className="m-0">{t("emailPrompt")}</p>}
                        {t("email") && <a href={`mailto:${t("email")}`} className="label ulink mt-3 inline-block normal-case">{t("email")}</a>}
                    </div>
                )}
            </section>
        </>
    );
}
