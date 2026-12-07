import { PolicyPage, type PolicyBlock, type PolicySection } from "@/pages/PolicyPage"
import { useMoney } from "@/store/market"
import { useShippingRates, zoneGroup } from "@/lib/shipping"

// The Shipping & Delivery Policy as supplied by Ometsey. The fee tables inside "Shipping fees" come from the shop's
// admin (Shipping), so the page and the checkout always agree.
const BEFORE_FEES: PolicySection[] = [
    { title: "Introduction", blocks: [
        "This Shipping & Delivery Policy outlines our order processing procedures, delivery arrangements, estimated timelines, shipping charges and guidelines for handling delivery-related concerns.",
        "By placing an order through our website, you acknowledge and agree to the terms outlined in this policy.",
    ] },
    { title: "Order processing", blocks: [
        "All orders are processed once payment has been successfully received and verified.",
        "Upon placing an order, you will receive an order confirmation through the email address provided at checkout.",
        "Please allow time for your order to be prepared and packaged before dispatch.",
        "Our standard processing time is approximately 1-2 working days, excluding weekends and public holidays, unless otherwise stated on the relevant product page.",
        "Please note:",
        { list: [
            "Orders are not processed on weekends or public holidays.",
            "Processing times may vary during promotional periods, collection launches and peak shopping seasons.",
            "Orders containing multiple items may be dispatched together once all items are ready.",
        ] },
        "Processing time is separate from the estimated delivery time.",
    ] },
    { title: "Delivery within Ghana", blocks: [
        "We offer delivery to customers across Ghana.",
        "Estimated delivery timelines after dispatch are as follows:",
        { list: ["Accra: 1–3 working days.", "Other locations within Ghana: 2–5 working days."] },
        "Delivery timelines are estimates and may vary depending on the delivery destination, courier availability and other operational circumstances.",
        "Customers will be notified once their orders have been dispatched.",
        "Where available, tracking or delivery reference information will be shared to help customers follow the progress of their orders.",
    ] },
    { title: "International shipping", blocks: [
        "We ship worldwide via DHL Express",
        "Estimated delivery timelines after dispatch are generally 3-5 working days.",
        "These timelines are estimates and may vary depending on the destination country, customs clearance, courier operations and other circumstances beyond our control.",
        "International customers are encouraged to provide complete and accurate delivery information when placing an order.",
    ] },
];

const FEES_TEXT: PolicyBlock[] = [
    "Shipping charges are calculated at checkout based on the delivery destination, package weight, dimensions and applicable courier rates.",
    "Standard weight is assumed to between 1kg - 2kg, anything beyond that will attract an extra fee which you will be noted of.",
    "Where shipping charges cannot be calculated automatically, our team will contact the customer with the applicable delivery cost before proceeding with dispatch.",
];

const AFTER_FEES: PolicySection[] = [
    { title: "Customs duties and import taxes", blocks: [
        "International orders may be subject to customs duties, import taxes, clearance charges or other fees imposed by the destination country’s authorities.",
        "These charges are determined by the relevant customs authorities and are outside Ometsey’s control.",
        "Unless otherwise expressly stated, customers are responsible for any applicable customs duties, import taxes and additional charges associated with their orders.",
        "Ometsey is not responsible for delays arising from customs inspections, clearance procedures or the failure to settle applicable import charges.",
        "We encourage international customers to familiarise themselves with their country’s import regulations before placing an order.",
    ] },
    { title: "Order tracking", blocks: [
        "Once your order has been dispatched, you may receive tracking details or a delivery reference, where available.",
        "Tracking information may take some time to become active following dispatch.",
        "Customers are encouraged to monitor their delivery status and ensure that someone is available to receive the package at the specified delivery address.",
        "If you have not received tracking information or require assistance with your shipment, please contact us at sales@ometsey.com.",
    ] },
    { title: "Accuracy of delivery information", blocks: [
        "Customers are responsible for providing accurate and complete delivery information at checkout.",
        "This includes:",
        { list: ["Full name of the recipient.", "Correct delivery address.", "City and country.", "Valid telephone number.", "Any relevant delivery instructions."] },
        "Ometsey will not be held responsible for delivery delays or failed deliveries resulting from incorrect or incomplete information supplied by the customer.",
        "If you need to make changes to your delivery details after placing an order, please contact us immediately.",
        "We will make reasonable efforts to accommodate changes where the order has not yet been dispatched.",
    ] },
    { title: "Failed or missed deliveries", blocks: [
        "If a delivery attempt is unsuccessful because the recipient is unavailable, the delivery address is incorrect or the courier cannot access the location, the courier may arrange another delivery attempt or contact the customer.",
        "Additional delivery charges may apply where a new delivery arrangement is required due to circumstances attributable to the customer.",
        "If a package is returned to Ometsey because of unsuccessful delivery attempts or incorrect delivery information, we will contact the customer to arrange the next steps.",
        "Any additional shipping costs associated with resending the order may be charged to the customer, where appropriate.",
    ] },
    { title: "Delayed or lost shipments", blocks: [
        "While we work with reliable delivery partners, unforeseen circumstances may occasionally affect delivery timelines.",
        "These may include:",
        { list: ["Courier delays.", "Customs inspections and clearance procedures.", "Public holidays.", "Adverse weather conditions.", "Operational disruptions.", "Other circumstances beyond our reasonable control."] },
        "If your order has not arrived within the estimated delivery window, please contact us so that we can investigate the matter with the relevant delivery partner.",
        "We will make reasonable efforts to assist in locating delayed or missing shipments and provide updates where available.",
        "Where a shipment is confirmed lost, Ometsey will work with the customer to determine an appropriate resolution in accordance with applicable law.",
    ] },
    { title: "Damaged or incorrect orders", blocks: [
        "We take care to ensure that every order is properly inspected and packaged before dispatch.",
        "If you receive an item that is damaged, defective or different from what you ordered, please contact us within 48 hours of delivery.",
        "When contacting us, please provide:",
        { list: ["Your order number.", "A description of the issue.", "Clear photographs or videos showing the item and any visible damage.", "Photographs of the packaging, where relevant."] },
        "Our team will review the matter and advise on the appropriate resolution.",
        "Nothing in this policy limits any rights you may have under applicable consumer protection laws.",
    ] },
];

export function ShippingDelivery() {
    const { fmt } = useMoney();
    const zones = useShippingRates()?.zones ?? [];
    // Whole amounts read better here: "₵ 50", not "₵ 50.00".
    const price = (rate: number, currency: string) => (rate === 0 ? "Free" : fmt(rate, currency).replace(/\.00$/, ""));
    const group = (name: "Ghana" | "International") => zones.filter((z) => zoneGroup(z) === name)
        .map((z): [string, string, string?] => [z.name, price(z.rate, z.currency), z.note ?? undefined]);
    const ghana = group("Ghana"), abroad = group("International");

    // The shop's own rates first, when it has set them up, then the policy's wording about how charges are worked out.
    const fees: PolicySection = { title: "Shipping fees", blocks: [
        ...(ghana.length ? [{ sub: "Ghana" }, { rates: ghana }] : []),
        ...(abroad.length ? [{ sub: "International" }, { rates: abroad }] : []),
        ...FEES_TEXT,
    ] };
    return <PolicyPage title="Shipping & Delivery" sections={[...BEFORE_FEES, fees, ...AFTER_FEES]} />;
}
