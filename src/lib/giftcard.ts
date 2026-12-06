import { ApiError } from "@/lib/api"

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

/** Why this amount can't be bought within the shop's limits, or null when it can. */
export function amountProblem(text: string, currency: CardCurrency, { min, max }: { min: number; max: number }): string | null {
    const amount = Number(text);
    if (!/^\d+(\.\d{1,2})?$/.test(text.trim()) || amount < min || amount > max) return `Enter an amount from ${cardAmount(min, currency)} to ${cardAmount(max, currency)}.`;
    return null;
}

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

export async function drawGiftCard(amount: number | null, currency: CardCurrency): Promise<HTMLCanvasElement> {
    const [front, value] = await Promise.all([image(FRONT), image(VALUE), loadFont()]);
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT * 2 + GAP;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(front, 0, 0, WIDTH, HEIGHT);
    ctx.drawImage(value, 0, HEIGHT + GAP, WIDTH, HEIGHT);

    if (amount === null) return canvas;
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

/** A code as the buyer types it, grouped in fours. The server takes any case, with or without dashes. */
export const formatCardCode = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16).replace(/(.{4})(?=.)/g, "$1-");

/** The day a date falls on in Accra, which keeps no offset from UTC: "5 December 2027". */
export const accraDate = (value: string | Date) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** A card expires at the start of `expiresAt`, so the last day it can be spent is the one before. */
export const lastValidDay = (expiresAt: string) => accraDate(new Date(new Date(expiresAt).getTime() - 1));

const CARD_ERRORS: Record<string, string> = {
    GIFT_CARD_INVALID: "This code cannot be used.",
    GIFT_CARD_EXPIRED: "This card has expired.",
    GIFT_CARD_EMPTY: "There is nothing left to spend on this card, or money is held by an order still being paid.",
    GIFT_CARDS_NOT_ENABLED: "Gift cards are not accepted here yet.",
    GIFT_CARD_TOO_MANY_ATTEMPTS: "Too many wrong codes. Please wait a while before trying again.",
};
/** The message for a refusal about the card itself, or null when the failure is about something else. */
export const cardError = (e: unknown): string | null => (e instanceof ApiError && e.code ? CARD_ERRORS[e.code] ?? null : null);
