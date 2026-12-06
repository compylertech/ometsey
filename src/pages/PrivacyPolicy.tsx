import { PolicyPage, type PolicySection } from "@/pages/PolicyPage"

// A first draft, to be replaced with the final wording.
const SECTIONS: PolicySection[] = [
    { title: "Introduction", blocks: [
        "At Ometsey, we respect your privacy and are committed to handling your personal information responsibly.",
        "This Privacy Policy explains what information we collect when you use the Ometsey website, how we use it, who we share it with and the choices you have.",
        "By using our website, placing an order or joining our mailing list, you agree to the practices described here.",
    ] },
    { title: "Information we collect", blocks: [
        "Depending on how you use our website, we may collect:",
        { list: [
            "Your name, email address and telephone number.",
            "Delivery and billing addresses.",
            "Details of your orders, including the items you buy, the amounts paid and your order history.",
            "If you create an account, your sign-in details, saved preferences and the body measurements you choose to save.",
            "Messages you send us through the contact form or by email.",
            "Your mailing list sign-up and your choices about receiving news and offers.",
            "Basic technical information needed to run the website, such as your browser and the items in your shopping bag.",
        ] },
    ] },
    { title: "How we use your information", blocks: [
        "We use your information to:",
        { list: [
            "Process and deliver your orders, and keep you updated about them.",
            "Provide customer support and respond to your enquiries.",
            "Create and manage your account, including saved measurements and past orders.",
            "Send news, new releases and offers, only where you have agreed to receive them.",
            "Keep our website secure and prevent fraud or misuse.",
            "Meet our legal and accounting obligations.",
        ] },
    ] },
    { title: "Payments", blocks: [
        "Payments are handled by our payment provider, Paystack. When you pay, you are taken to the provider’s secure payment page.",
        "Ometsey does not see or store your full card details. We receive confirmation of whether a payment succeeded, together with the details needed to match it to your order.",
    ] },
    { title: "Who we share information with", blocks: [
        "We do not sell your personal information.",
        "We share information only where it is needed to run our business, for example with our payment provider, delivery companies and the email services that send your order and account messages.",
        "We may also share information where required by law or to protect our rights, customers or website.",
    ] },
    { title: "Emails and your choices", blocks: [
        "We send emails about your orders and your account because they are part of the service you asked for.",
        "News and offers are sent only to people who have asked for them. When you join our mailing list, we send an email asking you to confirm. Every news email includes a link to unsubscribe, and you can do so at any time.",
        "Unsubscribing from news does not stop emails about your orders.",
    ] },
    { title: "Keeping your information safe", blocks: [
        "We take reasonable steps to protect your personal information from loss, misuse and unauthorised access.",
        "No method of storing or sending information online is completely secure, so we cannot guarantee absolute security.",
    ] },
    { title: "How long we keep information", blocks: [
        "We keep personal information for as long as it is needed for the purposes described in this policy, including keeping a record of your orders, and as required by law.",
    ] },
    { title: "Your rights", blocks: [
        "Subject to applicable law, including Ghana’s Data Protection Act, 2012 (Act 843), you may ask us to:",
        { list: [
            "Tell you what personal information we hold about you.",
            "Correct information that is inaccurate or out of date.",
            "Delete your information, where we are not required to keep it.",
            "Stop sending you news and offers.",
        ] },
        "To make a request, contact us using the details below.",
    ] },
    { title: "Changes to this policy", blocks: [
        "We may update this Privacy Policy from time to time. Changes will be published on this page, together with the updated date.",
    ] },
    { title: "Contact us", blocks: [
        "If you have any questions about this Privacy Policy or how we handle your information, please contact us:",
        { lines: [
            "Ometsey",
            "Website: www.ometsey.com",
            "Email: info@ometsey.com",
            "Telephone: +233 54 661 7617 / +233 54 382 1846",
            "Address: 1 Pawpaw street, East Legon, Accra, Ghana",
        ] },
    ] },
];

export const PrivacyPolicy = () => (
    <PolicyPage title="Privacy Policy" sections={SECTIONS} dates={["Effective Date: 6 December 2026", "Last Updated: 6 December 2026"]} />
);
