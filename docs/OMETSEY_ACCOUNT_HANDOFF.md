# Ometsey: Customer Account Area (Build Spec)

**For:** frontend agent working in the ometsey.compyler.io codebase
**Design:** https://claude.ai/artifact/KpCAkvRGc7u59MDtKaCL54 (6 artboards, clickable in Play mode)
**Reference markup:** `design/*.dc.html` in this bundle. These are static design comps, not production code. Use them for layout, spacing, copy and colours. Rebuild the pages in the project's own framework, components and routing.

---

## 0. Ground rules

1. **Use the existing stack.** Before writing code, look at how the current `/pages/my-account` page works: framework, routing, styling approach (CSS modules / Tailwind / styled-components), data fetching, and auth/session. Follow those patterns. Do not add a new UI library.
2. **Reuse what exists.** If the store already has Button, Input, Select, header, footer or product-card components, extend them instead of duplicating them.
3. **Real data only.** Every value in the designs that is wrapped in `[BRACKETS]` is a placeholder. Wire it to real data, or hide the row when the data is missing. Never ship bracket text.
4. **Currency:** Ghana cedi, formatted `₵1,450.00`, using one shared `formatCedi()` helper.
5. **Keep the current behaviour working:** sign-out, the existing orders query, and the auth redirect for signed-out users.

---

## 1. Design tokens

| Token | Value | Use |
|---|---|---|
| `--om-bg` | `#FBF9F4` | Page background (ivory) |
| `--om-surface` | `#FFFFFF` | Cards |
| `--om-surface-muted` | `#F4F0E8` | Order header strip, help cards, highlighted table row |
| `--om-ink` | `#1C1B19` | Primary text, primary buttons |
| `--om-ink-soft` | `#5B574F` | Inactive nav links, secondary copy |
| `--om-muted` | `#6B665D` | Labels, meta text (passes 4.5:1 on ivory) |
| `--om-border` | `#E7E2D8` | Card borders, dividers |
| `--om-border-strong` | `#CFC8BA` | Inputs, dashed empty states |
| `--om-navy` | `#2B3A4A` | Hero band, progress fill, default badge, checkbox accent |
| `--om-sand` | `#D9CFBD` | Secondary text on navy |
| `--om-success-fg` / `-bg` | `#1F5A3D` / `#E3EFE6` | "Paid" / status pills |
| `--om-warn-fg` | `#8A3B12` | Low-stock note |
| `--om-danger` | `#9B2C2C` | Delete account |

**Type:**
- Display: *Cormorant Garamond* 400/500, with italic for the name in the greeting.
- Body/UI: *Montserrat* 400/500/600.
- Both fonts come from Google Fonts. If the site already self-hosts fonts, add these the same way.

| Role | Spec |
|---|---|
| Page H1 | Cormorant 40px/1.1 (hero greeting 64px) |
| Section label | Montserrat 11px, 600, uppercase, letter-spacing 0.18em |
| Body | Montserrat 14px/1.6 |
| Button text | 12px uppercase, letter-spacing 0.12em |

**Shape:**
- Square corners everywhere, except pills, which use `999px`.
- 1px borders, no shadows, no gradients.
- Buttons and touch targets are at least 44px tall.
- Content max-width is 1280px, with 32px side padding.

**Buttons:**
- Primary: solid ink background with ivory text.
- Secondary: 1px ink outline on a transparent background.
- Text links: underlined ink.

---

## 2. Shared layout: `AccountLayout`

Used by every account route.

- **Top bar:** "Continue shopping" link back to the store home, a centred `OMETSEY` wordmark (Cormorant, letter-spacing 0.32em), and icon buttons for search, wishlist and bag. Each icon button needs an `aria-label`. If the site already has a global header, use it and skip this one.
- **Sidebar nav:** Orders, Wishlist, Addresses, Account details, Measurements & sizing, then a Sign out button.
  - Mark the active item with `aria-current="page"` and weight 600.
  - Show the order count as a pill on "Orders".
- **Breadcrumb:** `My account / <Page>`, shown on sub-pages.
- **Footer:** © year Ometsey, plus Shipping · Returns · Size guide · Privacy links.
- **Responsive:**
  - The main row is `flex-wrap`: sidebar `flex: 1 1 220px; max-width: 260px`, content `flex: 999 1 560px; min-width: 0`.
  - Below about 820px the sidebar stacks above the content. On mobile, turn it into a horizontal scrollable tab row or a `<select>`.
  - Two-column forms collapse to one column below 640px.
  - The size table scrolls horizontally inside its card.

---

## 3. Routes and pages

Adjust the paths to match the router (the current page lives at `/pages/my-account`).

| Route | Artboard | Purpose |
|---|---|---|
| `/pages/my-account` | `Main` | Overview + orders list |
| `/pages/my-account/orders/:orderNumber` | `OrderDetail` | Single order + tracking |
| `/pages/my-account/wishlist` | `Wishlist` | Saved products |
| `/pages/my-account/addresses` | `Addresses` | Address book (list + add/edit form) |
| `/pages/my-account/details` | `AccountDetails` | Profile, password, notifications, delete |
| `/pages/my-account/measurements` | `Measurements` | Usual size, body measurements, size guide |

Every route requires auth. Redirect signed-out users to login with `?next=` set to the current route.

### 3.1 Overview / Orders (`Main`)

- **Hero band** (navy, two columns):
  - Left column: "MY ACCOUNT" label, `Hello, {firstName}` (name in italic), and email.
  - Left column also has a stats row: order count, total spent (sum of paid orders), saved items (wishlist count).
  - Right column: the campaign image, `object-fit: cover`. The image should come from CMS or config, not be hardcoded.
  - On mobile the image goes below the text or is hidden.
- **Your orders:** a "View all" link, then one card per order, newest first.
  - **Header strip:** order number, placed date, total, and a status pill.
  - **Progress bar:** 4 steps, Placed → Payment confirmed → Shipped → Delivered. Fill the steps already reached in navy.
  - **Line items:** thumbnail (product image, 104×132, cover), product name, `Size {size} · Qty {qty}`, and line price.
  - **Actions:**
    - **Track order** (primary) goes to the order detail page.
    - **View details** goes to the order detail page.
    - **Buy again** adds the same variant to the bag.
  - With more than about 3 orders, show the latest 3 here and put the full paginated list behind "View all". This can be the same page with `?all=1`, or the agent can choose another approach.
- **Info cards** (3-up grid, `auto-fit, minmax(240px, 1fr)`):
  - Account details: name and email, with an Edit link.
  - Delivery address: the default address. If none exists, show "No saved address yet…" and an Add address link.
  - Need help?: link to client care. **Ask the owner for the real WhatsApp / email.**
- **Empty state (no orders):** "You haven't placed an order yet" with a "Shop new arrivals" button.

### 3.2 Order detail (`OrderDetail`)

- **Title block:** "ORDER" label, order number as H1, then `Placed {date} · {n} item(s)`. Actions: Download invoice (secondary) and Contact client care (primary). Hide Download invoice if there is no invoice endpoint.
- **Left column (3fr):**
  - **Order status card:** a status pill plus a vertical timeline.
    - Steps: Order placed, Payment confirmed, Shipped, Out for delivery, Delivered.
    - Each step shows its timestamp, or "—" while pending. The Shipped step shows the carrier and tracking number/link when available.
    - Done steps have a navy dot with a check and a navy connector line. Pending steps have a hollow dot.
  - **Items card:** one row per line item, with a "Buy again" link.
- **Right column (2fr):**
  - **Summary:** subtotal, delivery fee, discount (only if non-zero), and total paid.
  - **Delivery:** recipient name and address. Phone is masked except for the last 4 digits.
  - **Payment:** method (e.g. card / MoMo, from the payment record) and paid date.
  - **Returns & alterations:** help card linking to the returns policy. Show a "Start a return" button only when status = delivered and the return window is open.
- **404:** if the order is not found or belongs to another user, show "Order not found" with a link back to orders.

### 3.3 Wishlist (`Wishlist`)

- Header shows a count, e.g. "3 saved".
- **Product grid:** `auto-fill, minmax(220px, 1fr)`. Each card has:
  - A 3:4 image with a filled-heart remove button (`aria-label="Remove {name} from wishlist"`). The button removes optimistically and offers undo in a toast.
  - Name and price.
  - An optional stock note in `--om-warn-fg` (e.g. "Only 2 left in UK 12") when stock for the preselected size is 3 or fewer.
  - A size `<select>`, preselected to the user's usual size when available.
  - An "Add to bag" button, disabled until a size is chosen. Sold-out sizes are disabled in the select.
- **Empty state:** dashed box, "Your wishlist is empty", and a "Shop new arrivals" button.
- The wishlist heart on product cards across the site should share the same store/hook.

### 3.4 Addresses (`Addresses`)

- Header has an "Add new address" button.
- **Address cards:**
  - Each card shows the label (Home/Office…), a "Default" pill on the default address, name, street/landmark, city/town, region, GhanaPost GPS (if set), and phone.
  - Card actions are Edit and Remove. Remove needs a confirm dialog; the default address can't be removed until another one is made default.
  - The default card has a navy border.
- A dashed "Add another address" tile sits at the end of the grid.
- **Form** (opens as a drawer on desktop and a full-screen sheet on mobile). Fields:
  - Full name (required)
  - Phone (required, Ghana format; normalise to +233)
  - Street address or landmark (required)
  - City/town (required)
  - Region (required `<select>` of the 16 regions: Greater Accra, Ashanti, Central, Eastern, Western, Western North, Volta, Oti, Northern, Savannah, North East, Upper East, Upper West, Bono, Bono East, Ahafo)
  - GhanaPost GPS (optional, pattern `^[A-Z]{2}-\d{3,4}-\d{4}$`)
  - Label (optional)
  - "Set as default" checkbox
  - Save and Cancel buttons
- Show inline validation errors under each field. Connect them with `aria-describedby`.
- The same address data should prefill checkout.

### 3.5 Account details (`AccountDetails`)

- **Personal information:** first name, last name, email, phone, date of birth (optional), and a Save changes button.
  - If the backend requires re-verification for an email change, show a "We've sent a confirmation link" notice.
- **Password:** current, new (min 8) and confirm, with an Update password button. Show success and error messages inline.
  - If the account uses social login with no password, replace this card with "Set a password".
- **Communication preferences:** three toggles, each saved immediately with a toast:
  - Order updates by email
  - Order updates by SMS/WhatsApp
  - New collections & offers
  - Order emails may be mandatory. If so, show that toggle as disabled with a note.
- **Delete account:** danger outline button. It opens a confirm dialog that asks the user to type `DELETE`. Only build this if the backend supports it; otherwise hide it.

### 3.6 Measurements & sizing (`Measurements`)

- **Your usual size:** UK 6–18 pill toggle group (`aria-pressed`), with the selected pill solid ink.
  - Helper text "Based on your last order: UK 12" when it can be derived from order history.
  - The value is saved to the profile and used to preselect sizes on the wishlist and product pages.
- **Body measurements (cm):** bust, waist, hips, shoulder width, arm length and height, laid out in 3 columns (1 on mobile).
  - Use numeric inputs (`inputmode="decimal"`) and validate a range of 30–250.
  - Show "Last updated: {date}" or "never". Link to a "How to measure" modal or page.
  - Optional: a cm/in toggle, storing values in cm.
- **Size guide table:** Size | Bust | Waist | Hips for UK 6–18. Highlight the user's usual size row.
  - **The real numbers must come from Ometsey's size chart.** The design shows `[cm]` placeholders. Ask the owner, or pull from the CMS if a size guide already exists.

---

## 4. Data needed (suggested shapes; map to the real API)

```ts
type Customer = { id; firstName; lastName?; email; phone?; dateOfBirth?; usualSize?: string;
  measurements?: { bust?; waist?; hips?; shoulder?; arm?; height?; updatedAt? };
  preferences: { orderEmail: boolean; orderSms: boolean; marketing: boolean } };

type Order = { number: string; placedAt: string; status: 'placed'|'paid'|'shipped'|'out_for_delivery'|'delivered'|'cancelled'|'refunded';
  timeline: { step: string; at?: string }[]; subtotal; deliveryFee; discount?; total;
  payment: { method: string; paidAt?: string }; shippingAddress: Address;
  tracking?: { carrier?: string; number?: string; url?: string };
  items: { productId; variantId; name; size; qty; unitPrice; image }[]; invoiceUrl?: string };

type Address = { id; label?; fullName; phone; street; city; region; gps?; isDefault: boolean };

type WishlistItem = { productId; name; price; image; slug; sizes: { size: string; stock: number }[] };
```

Endpoints the UI needs: get/update customer, change password, list/get orders, address CRUD + set default, wishlist list/add/remove, add-to-bag, and delete account. **If any of these are missing in the backend, list them in the PR description instead of mocking them silently.**

---

## 5. States and quality checklist

- [ ] Loading skeletons on every data card. No layout jump when data arrives.
- [ ] Empty states for orders, wishlist and addresses.
- [ ] Error state with a retry on failed fetches. Toasts for saves.
- [ ] All controls are real `<button>`, `<a href>` or `<input>` elements with `<label>`s. Visible focus ring (2px navy outline, 2px offset).
- [ ] Text contrast is at least 4.5:1 (the tokens above already pass on ivory and white).
- [ ] Works at 360px, 768px, 1280px and 1440px widths, with no horizontal page scroll.
- [ ] No `[BRACKET]` placeholder text ships.
- [ ] Page titles: `My account | Ometsey`, `Order ORD-… | Ometsey`, etc.
- [ ] Phone numbers masked in order detail. No PII in URLs.

## 6. Open questions for the owner

1. Client care contact (WhatsApp number / email) for the help cards.
2. Ometsey size chart values (bust/waist/hips per UK size).
3. Is "Measurements & sizing" for made-to-measure orders? If so, should saved measurements be attached to orders?
4. Is there an invoice PDF endpoint, and a return/alteration flow?
5. Which payment methods appear on the payment record (card, MoMo network)?

## 7. Suggested build order

1. `AccountLayout`, tokens and fonts.
2. Overview/Orders, wired to the existing data.
3. Order detail.
4. Addresses.
5. Account details.
6. Wishlist.
7. Measurements.

Open a PR per step, or one PR with a commit per step.
