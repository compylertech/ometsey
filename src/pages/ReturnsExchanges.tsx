import { SavedPolicyPage, type PolicySection } from "@/pages/PolicyPage"

// A first draft, to be replaced with the final wording.
export const SECTIONS: PolicySection[] = [
    { title: "Our approach", blocks: [
        "At Ometsey, we want every customer to feel confident and happy with their purchase. This policy explains how returns, exchanges and alterations work.",
        "It forms part of our Terms of Service. Nothing in this policy limits any consumer rights that cannot legally be excluded.",
    ] },
    { title: "Returns and exchanges", blocks: [
        "You may ask to return or exchange a piece within 14 days of it being delivered to you.",
        "To be accepted, a piece should be unworn, unwashed and unaltered, with its original tags and in its original condition.",
        "Start a request from your account, under your order, or contact us with your order number.",
    ] },
    { title: "Alterations", blocks: [
        "If a piece does not fit as you would like, you may ask us about an alteration within 30 days of delivery. Tell us what you need and we will confirm what can be done.",
    ] },
    { title: "What cannot be returned", blocks: [
        "Some pieces cannot be returned or exchanged. These include made-to-order and bespoke pieces made to your measurements, and any other item that is marked as final sale on its product page.",
        "Gift card purchases cannot be refunded or exchanged for cash.",
        "Any exclusion that applies to a piece is shown on its product page or confirmed to you before you order.",
    ] },
    { title: "Faulty or incorrect items", blocks: [
        "If your piece arrives with a fault, or is not what you ordered, please contact us as soon as possible with your order number and photographs. We will put it right with a repair, a replacement or a refund, as appropriate.",
    ] },
    { title: "How refunds work", blocks: [
        "Once we have received and checked a returned piece, we will let you know whether the return is accepted. An approved refund is made to the payment method used for the order, or as agreed with you.",
        "Delivery charges and any customs duties or taxes you paid are handled as agreed when your return is approved.",
    ] },
    { title: "Sending a piece back", blocks: [
        "Please do not send anything back until your request has been approved and we have told you how to return it.",
        "Please keep proof of postage until your return has reached us.",
    ] },
    { title: "Contact us", blocks: [
        "For any question about returns, exchanges or alterations, please contact us:",
        { lines: [
            "Ometsey",
            "Email: info@ometsey.com",
            "Telephone: +233 54 661 7617 / +233 54 382 1846",
        ] },
    ] },
];

export const FOOTER: string[] = [];
export const DATES = ["Effective Date: 6 December 2026", "Last Updated: 6 December 2026"];

export const ReturnsExchanges = () => <SavedPolicyPage slug="returns-and-exchanges" title="Returns & Exchanges" sections={SECTIONS} dates={DATES} />;
