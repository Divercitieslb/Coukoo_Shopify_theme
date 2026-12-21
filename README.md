# COUKOO LB: the Shopify theme, and how to set up the store

This folder is the COUKOO LB online store as a Shopify theme (Online Store 2.0): the same design as the preview, with
the cart, checkout, search, filters, accounts and order emails all Shopify's own. It goes into COUKOO LB's own
Shopify store. COUKOO LB owns the store and pays Shopify; nothing here needs another app or a paid add-on.

- `layout/ templates/ sections/ snippets/ assets/ config/ locales/` are the theme. Only these folders go in the zip.
- `../catalog/shopify-products.csv` holds 40 sample products, all as drafts, to test the store with. COUKOO LB's real
  products replace them.
- `../catalog/shopify-collections.csv` lists the 28 collections the menus and the home page expect, with their rules.
- `../delivery/coukoo-lb-shopify-theme.zip` is the theme, ready to upload.

Some files are written from the preview's source and say so in their first line (`assets/coukoo.css`, the pictures,
`snippets/art.liquid`, `icon-sprite`, `icon-for`, `swatch`, `ring-pos`, the logos, and the JSON templates and
settings). Change those in the source (`../work/`) and run `python work/export_theme_assets.py` and
`python work/theme_templates.py` again, or the next export overwrites the change.

## 1. Get into the store

Ask COUKOO LB for collaborator access: from a Shopify Partner account, Stores > Add store > Request access, with
these permissions: Products, Orders, Online Store (themes, navigation, pages, preferences), Settings, Apps. No password
changes hands. If COUKOO LB doesn't have a store yet, they create it at shopify.com under their own name and card.

## 2. Upload the theme

Online Store > Themes > Add theme > Upload zip file > `coukoo-lb-shopify-theme.zip`. It arrives unpublished, so the
live store doesn't change until you publish it (step 9).

## 3. Store settings (in this order)

1. **Settings > General**: store name `COUKOO LB`, the store's email, its address, and the currency COUKOO LB sells in.
2. **Settings > Markets**: the country or countries COUKOO LB delivers to.
3. **Settings > Payments**: card payments (Shopify Payments where it's offered, or another provider COUKOO LB
   chooses). For cash on delivery: Manual payment methods > Cash on Delivery (COD).
4. **Settings > Shipping and delivery**: the delivery rates. For free delivery over an amount, add a free rate with a
   minimum order price, and type the same amount in the theme's settings (step 7), or the cart's bar and checkout
   disagree.
5. **Settings > Policies**: refund, privacy, terms of service, shipping and contact. The footer lists the ones written.
6. **Settings > Notifications**: the sender email and the order emails' look (logo, colour `#0A2470`).
7. **Apps**: install **Search & Discovery** (free, by Shopify).
   - Filters: Availability, Price, Product type, and the options `Colour` and `Size`. The collection and search pages
     show exactly these.
   - Product recommendations: for each product that has natural partners, add complementary products. They show
     under the product as "Pairs well with", with one button for all.

## 4. Products

- Each product gets two **tags**: its department (`electronics`, `home-kitchen`, `beauty`, `fashion`, `kids-toys`,
  `sports-outdoors`, `tools-car`, `office-school`) and its sub-category (`audio`, `kitchen`, `skin-care`...). The
  collections fill themselves from these tags.
- Name the colour option **Colour** (or Color): the theme draws its values as swatches. Common colour names have a
  swatch already; for others, add a swatch to the value in Search & Discovery.
- A product without a photo shows a branded stand-in with its icon, never an empty box. Photos on a light, even
  background look best on the store's porcelain tiles.
- To test before COUKOO LB's list arrives: Products > Import > `shopify-products.csv`. They come in as drafts with no
  photos. Set them to Active only while the store still has its password, and **delete them before launch**.

## 5. Collections

**Quickest:** open Sidekick (Shopify's assistant, top of the admin) and paste `../delivery/sidekick-1-collections.txt`.
It creates all 29 collections with the right handles; each department also takes its sub-categories' tags, so one tag
per product is enough. Then paste `../delivery/sidekick-2-tags.txt`: it proposes a tag for every product and tags
them only after you say yes. Check its list against the handles below. (`python work/sidekick_messages.py` rewrites
both files from `shopify-collections.csv`.)

By hand: Products > Collections > Create collection, one for each row of `shopify-collections.csv`: the title,
"Automated", and the rule in the Rule column. **The handle must match the first column exactly** (Search engine listing > URL handle),
for example `home-kitchen`: the menu, the home page and the theme's own department pictures find them by handle.
`under-20` (price less than 20) feeds the home page's "Under $20" row. The eight departments and their
sub-categories always show the theme's own pictures, whatever image the collection carries; to use another picture
for a home page tile, choose it on that tile in Customize. A collection's own image shows only for collections outside
the eight departments. A collection with no products is left out everywhere (menus, home page, chips) until it has
some, so the store never shows an empty category.

## 6. Menus and pages

**Online Store > Pages**, each with the template named here (Theme template, on the right):

| Page | Handle | Template |
| --- | --- | --- |
| Contact us | `contact` | `page.contact` |
| Questions and answers | `faq` | `page.faq` |
| About COUKOO LB | `about` | `page.about` |
| Saved items | `saved` | `page.wishlist` |

**Online Store > Navigation** (optional for the departments):

- **Main menu** (`main-menu`): the 8 departments, each a link to its collection, with its sub-categories nested
  under it (drag them in). This menu is the header, the mega menus, the phone menu and the sub-category chips.
  Until it links to a collection, the theme builds all of these from the collections themselves: the 8 departments
  that exist and hold products, each with its sub-categories that do (or, before those exist, the store's own
  collections that hold products). Set the menu up only to change the order or the names.
- **Help** (`help`, new): Contact us, Questions and answers, the shipping policy, the refund policy. Then, in
  Customize, open the footer's "Help" block and choose this menu (a new store has no Help menu, so the theme
  doesn't name one; until it's chosen, that column stays hidden).
- **Footer** (`footer`): About COUKOO LB, Saved items, Search.

## 7. The theme's settings

Online Store > Themes > COUKOO LB > Customize > Theme settings (the cog):

- **Store**: the WhatsApp number with its country code (it turns on every WhatsApp button; empty, they're hidden and
  Help goes to the contact page), "Free delivery from" (the same amount as the free shipping rate; empty, no bar),
  "Cash on delivery" in the footer (only when COD is switched on), and the collection for "Add one of these" in the
  cart (`under-20` by default).
- **Logo**: leave empty to keep the drawn COUKOO LB logo, or upload the files.

## 8. Switch on what COUKOO LB confirms

The store's promises are written but **hidden** until COUKOO LB confirms each one and the store's settings match it.
In the theme editor, show a hidden block with its eye icon:

- Home page > Hero: the four promises under the hero (free delivery over $50, cash on delivery, returns within 7
  days, help on WhatsApp). Change the amounts to COUKOO LB's own first.
- Product page > Product: the three promises under the buttons, and the "Delivery and returns" and "Questions"
  accordions.
- Questions and answers page: the Delivery, Payment and Returns groups and their questions.
- About page: "Help on WhatsApp" and "Pay your way".
- Contact page: the email and opening hours cards (type them in first).

## 9. Check, then publish

1. Themes > COUKOO LB > Preview, and share the preview link to a phone.
2. Try it as a customer: search (suggestions appear as you type), a department and its filters, a product's options,
   Add to cart, the cart drawer, the cart page, and a test order through checkout (Settings > Payments has a test mode).
3. Themes > COUKOO LB > Publish. While the store still has its password (Online Store > Preferences), only people
   with the password see it; remove the password to open the store.

## Changing the theme later

Upload a new zip (it comes in as a new, unpublished theme), or connect a private GitHub repository that holds this
folder at its root (Themes > Add theme > Connect from GitHub). With a connection, every change pushed to the branch
shows in that theme.
