/**
 * Draws the Ometsey gift card for any amount: the brown front, and under it the value card with the amount.
 * The artwork comes from the shop's own card design (public/images/giftcard); only the amount is drawn here.
 */
const FRONT = "/images/giftcard/front.jpg";
const VALUE = "/images/giftcard/value-blank.jpg";
const FONT = "Libre Caslon Display";
const WIDTH = 1200;
const HEIGHT = 852;
const GAP = 24;

export type CardCurrency = "GHS" | "USD";

/** "GHS 1,000" the way the card prints it; cents only when there are some. */
export function cardAmount(amount: number, currency: CardCurrency): string {
    const cents = Math.round(amount * 100) % 100 !== 0;
    return `${currency} ${amount.toLocaleString("en-GB", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: 2 })}`;
}

export const validCardAmount = (amount: number) => Number.isFinite(amount) && amount > 0 && amount <= 1_000_000;

let fontReady: Promise<unknown> | null = null;

/** The card's typeface is only fetched on the pages that draw a card. If it can't load, a serif stands in. */
function loadFont(): Promise<unknown> {
    fontReady ??= new Promise<void>((resolve) => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = `https://fonts.googleapis.com/css2?family=${FONT.replace(/ /g, "+")}&display=swap`;
        link.onload = () => resolve();
        link.onerror = () => resolve();
        document.head.appendChild(link);
    }).then(() => document.fonts.load(`150px "${FONT}"`, "GHSUD 0123456789,.")).catch(() => undefined);
    return fontReady;
}

async function image(src: string): Promise<HTMLImageElement> {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
}

export async function drawGiftCard(amount: number, currency: CardCurrency): Promise<HTMLCanvasElement> {
    const [front, value] = await Promise.all([image(FRONT), image(VALUE), loadFont()]);
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT * 2 + GAP;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(front, 0, 0, WIDTH, HEIGHT);
    ctx.drawImage(value, 0, HEIGHT + GAP, WIDTH, HEIGHT);

    const text = cardAmount(amount, currency);
    ctx.fillStyle = "#593217";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    let size = 150;
    do { ctx.font = `${size}px "${FONT}", Georgia, serif`; size -= 4; } while (ctx.measureText(text).width > 780 && size > 40);
    const m = ctx.measureText(text);
    // Centre the capitals on the middle of the card's emblem.
    ctx.fillText(text, WIDTH / 2, HEIGHT + GAP + 420 + m.actualBoundingBoxAscent / 2);
    return canvas;
}

export async function giftCardFile(amount: number, currency: CardCurrency): Promise<File> {
    const canvas = await drawGiftCard(amount, currency);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The card image couldn’t be made."))), "image/jpeg", 0.9));
    return new File([blob], `ometsey-gift-card-${currency}-${amount}.jpg`, { type: "image/jpeg" });
}
