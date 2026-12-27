/** What a block of shop-written product text is made of. */
export type FreeBlock =
    | { type: "p"; lines: string[] }
    | { type: "h"; text: string }
    | { type: "ul"; items: string[] }
    | { type: "ol"; items: string[] };

const BULLET = /^[-•*]\s+(.*)$/;
const NUMBERED = /^\d+[.)]\s+(.*)$/;

/**
 * Reads text written like a note. A blank line ends a paragraph; a line starting "## " is a small heading; lines starting "- ", "• "
 * or "* " are bullets and lines starting "1. " are a numbered list, wherever they sit (no blank line is needed around them); any
 * other lines together are one paragraph, with the line breaks kept. Nothing here makes web code: the result is only text.
 */
export function parseFreeText(text: string): FreeBlock[] {
    const blocks: FreeBlock[] = [];
    let paragraph: string[] = [];
    const end = () => { if (paragraph.length) blocks.push({ type: "p", lines: paragraph }); paragraph = []; };
    for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
        const line = raw.trim();
        if (!line) { end(); continue; }
        if (line.startsWith("## ")) { end(); blocks.push({ type: "h", text: line.slice(3).trim() }); continue; }
        const bullet = BULLET.exec(line);
        const number = NUMBERED.exec(line);
        if (bullet || number) {
            end();
            const type = bullet ? "ul" : "ol";
            const last = blocks.at(-1);
            if (last && last.type === type) last.items.push((bullet ?? number)![1]);
            else blocks.push({ type, items: [(bullet ?? number)![1]] });
            continue;
        }
        paragraph.push(line);
    }
    end();
    return blocks;
}
