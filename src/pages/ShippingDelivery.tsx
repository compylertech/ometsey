import { PolicyPage, type PolicySection } from "@/pages/PolicyPage"

// A first draft, to be replaced with the final wording.
const SECTIONS: PolicySection[] = [
    { title: "Where we ship", blocks: [
        "Ometsey ships worldwide. Pieces are made in Ghana and sent from Accra.",
        "If you are not sure whether we can deliver to your address, contact us before you order.",
    ] },
    { title: "Made to order and limited pieces", blocks: [
        "Many Ometsey pieces are made to order or produced in limited batches, as shown on each product page. Because of this, an order is prepared after payment is confirmed, and delivery times depend on the piece, your size and your location.",
        "Where a piece takes longer to make, or you have asked for a bespoke or made-to-measure design, we will confirm the timeline with you before your order is confirmed.",
    ] },
    { title: "Delivery charges", blocks: [
        "Delivery charges depend on your delivery address and are shown at checkout before you pay. The total you see at checkout is the total you are charged.",
    ] },
    { title: "Customs, duties and taxes", blocks: [
        "For orders delivered outside Ghana, customs duties, import taxes and other charges may apply in the country of delivery.",
        "These charges are set by the destination country and are the customer’s responsibility. They are not included in the price of your order unless we say so at checkout.",
    ] },
    { title: "Order updates and tracking", blocks: [
        "You will receive an email confirming your order. Once your order has shipped, you can follow its progress on our Order Tracking page using your order number and the email address you ordered with. Where a carrier provides a tracking link, it will be shown there.",
    ] },
    { title: "Delivery details", blocks: [
        "Please check that your name, address and telephone number are correct before placing your order. A delivery partner may need to reach you on the number you give.",
        "We are not responsible for delays or failed deliveries caused by incorrect or incomplete delivery details. Contact us as soon as possible if you need to correct them.",
    ] },
    { title: "Delays", blocks: [
        "Weather, customs checks, carrier disruption and other events outside our control can delay a delivery. If your order is delayed, we will keep you informed.",
    ] },
    { title: "Damaged or missing orders", blocks: [
        "If your order arrives damaged, or an item is missing, please contact us as soon as possible with your order number and, where you can, photographs, so that we can put it right.",
    ] },
    { title: "Contact us", blocks: [
        "For any question about shipping and delivery, please contact us:",
        { lines: [
            "Ometsey",
            "Email: info@ometsey.com",
            "Telephone: +233 54 661 7617 / +233 54 382 1846",
        ] },
    ] },
];

export const ShippingDelivery = () => (
    <PolicyPage title="Shipping & Delivery" sections={SECTIONS} dates={["Effective Date: 6 December 2026", "Last Updated: 6 December 2026"]} />
);
