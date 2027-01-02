# tapquote

tapquote is a free, open source **WhatsApp order form with a built-in price calculator**, for small shops that make things to order: cakes, gift hampers, painting, events, websites and so on.

It saves you from answering "how much?" in every chat. Your customer picks what they want and the price prints line by line, like a shop receipt. When they are done, WhatsApp opens with the order written out, and they send it to you. It works on any website where you can add a script, needs no server, and collects no data.

It is for shop owners who quote the same kind of job again and again, and for the people who look after their websites. Owners use a visual editor and never see code.

**[Try the samples](https://ragnar-lothbrok.github.io/tapquote/)** · **[Make your own form](https://ragnar-lothbrok.github.io/tapquote/editor.html)** · **[Docs](https://ragnar-lothbrok.github.io/tapquote/docs/)**

[![The cake sample: choices on the left, and a receipt printer on the right showing each price, the total and the Send on WhatsApp button](docs/screenshots/desktop-light.png)](https://ragnar-lothbrok.github.io/tapquote/)

## Contents

- **For shop owners:** [What it does](#what-it-does) · [How to use it](#how-to-use-it) · [If something goes wrong](#if-something-goes-wrong) · [Limits](#limits)
- **For developers:** [Run it locally](#run-it-locally) · [Add it to a page](#for-developers) · [The config file](#the-config-file) · [Languages](#languages)
- **How it is built:** [Architecture and design](#architecture-and-design) · [Working on it](#working-on-it)

## What it does

- **Seven kinds of question:** pick one, pick several, quantity, size or area, fill a box with a minimum and maximum, text, and date.
- **Pricing rules:** fixed amounts, per unit, bulk tiers, percentage changes, percentage and threshold discounts, a minimum charge, and extras such as delivery that are added last.
- **A clear breakdown:** a running total, each line that makes it up, and what to add to reach the next discount.
- **Estimates:** a shop can show a range, such as ₹13,600 to ₹16,600, when the final price needs a visit.
- **Questions that depend on answers:** show an option only when it applies. Hidden items are never charged.
- **Dates the shop can take:** days of notice, how far ahead to book, weekly closed days and closed dates. The form explains why a date was refused.
- **Pictures on options:** a small photo beside each choice or box item, added in the editor and kept inside the form.
- **Sold-out options:** mark a choice as sold out for now, without deleting it.
- **Discount codes:** an offer that counts only when the customer types its code.
- **Start again**, and answers that can survive a reload if the shop wants.
- **Send, copy or print:** the order opens in WhatsApp ready to send. The customer always presses send.
- **A visual editor** with live preview, undo, and three ways out: code to paste, a ready page, or the config file.
- **Five samples** to start from: cake, gift hamper, home painting, event package and website project.
- **English and Hindi**, with more languages added in the config file. Rupees are shown the Indian way, as in ₹1,30,500, and other currencies in their own style.
- **Light and dark:** the samples, editor and docs follow the visitor's device and have a switch. The form on your site stays light unless you choose otherwise.
- **Small and self-contained:** one 63 KB file, no dependencies, no server, no account, no tracking.

## How to use it

It is free, and all you need to begin is a WhatsApp number. There is nothing to install, no account to make and no code to write.

### 1. Make your form

Open the [editor](https://ragnar-lothbrok.github.io/tapquote/editor.html). Your form is on the left, and the preview on the right is what customers will see. On a phone, switch between them with **Edit** and **Preview**.

[![The editor: a question with its options and prices on the left, and the live preview on the right](docs/screenshots/editor.png)](https://ragnar-lothbrok.github.io/tapquote/editor.html)

1. Under **Start from a sample**, choose the one closest to your work.
2. Type your shop name and your WhatsApp number. Start the number with the country code. For India that is 91 and then your 10 digits.
3. Open each question and change the words, options and prices to your own.
4. Fix anything in the list called **Please fix these**. **Undo** takes back your last change.

| You want to | In the editor |
| --- | --- |
| Charge a fixed price for a choice | **How it is priced**: Fixed amount |
| Charge by the piece, guest or square foot | Add a **Quantity** or **Size or area** question and set the price per unit |
| Give a lower rate for bigger orders | **How it is priced**: Price per unit, cheaper in bulk |
| Add 10% for express work | **How it is priced**: Raise or lower the price by a percentage, then `10` |
| Let customers fill a box of 6 | Add a **Fill a box** question, and set **Pick at least** and **Pick at most** to 6 |
| Show a question only after a certain answer | **When to show this**, at the bottom of the question |
| Charge for delivery, with no discount on it | Tick **Add this at the very end, like delivery** |
| Take 5% off orders above ₹2,000 | **Price rules**, then **Add a discount** |
| Ask for two days' notice, and close on Sundays | Open the date question, and set **Days of notice you need** and **Closed every week on** |
| Close for a holiday | Open the date question, set **Closed on** and **Until, for a longer holiday**, then press **Add these dates** |
| Stop selling something for a while | Tick **Sold out for now** under the option |
| Give an offer only to people who have a code | **Add a discount**, then tick **Customers must type a code** |
| Take orders from other countries | **More settings**, then **Your time zone** |
| Keep a half-filled form after a reload | **More settings**, then **Keep answers if the page is reloaded** |
| Show a photo of each choice | **Picture, if you want one**, under the option |
| Show a range, as the final price needs a visit | **Price rules**: tick **The price is only an estimate** |
| Offer Hindi and English | **Your shop**: tick **Let customers switch to**, then change **Write the words in** and type the second language |

### 2. Try it

Fill in the preview as a customer would, and send yourself a test order. Check the total by hand for one small order and one large one.

### 3. Put it where customers can find it

- **You have a website.** Press **Copy code for my website**. Open the page where you want the form, and paste the code there. In WordPress, add a "Custom HTML" block and paste into that. Some website builders allow this only on paid plans. If someone else looks after your website, send them the code.
- **You do not have a website.** Press **Download a ready page**. This saves your form as one file, `price-form.html`. You can open it on your own computer to look at it, but customers cannot see it until it is put online. Someone who makes websites can do that for you, and will give you a link to share on WhatsApp or Instagram.

If your form uses something newer than the published script, the editor says so and does not copy code that would fail. **Download a ready page** works in that case too.

### 4. Keep a copy, and change prices later

Press **Save a copy of my form** and keep the file safe. Your work is otherwise saved only in the browser you used. When your prices change, choose that file under **Or open a saved file**, change the prices, and repeat step 3. The form on your website keeps the old prices until you replace the code there.

### What your customer does

They pick what they want, and the total changes as they go. They tap **Send on WhatsApp**, WhatsApp opens with the order written out, and they press send. You get a message like this:

```
Hello Sample Cake Corner, I would like to ask about:
*Order a custom cake*

- Cake size: 2 kg, serves 16 to 20
- Flavour: Chocolate
- Egg or eggless: With egg
- Date needed: 8 January 2027
- Pick up or delivery: Pick up from the shop

*Price*
- Cake size: 2 kg, serves 16 to 20: ₹1,600
- Flavour: Chocolate (+10%): ₹160
- Big cake offer (5% off): -₹88

*Total: ₹1,672*
Please confirm the price and availability.
```

**Always check the price before you accept an order.** The message is ordinary text on the customer's phone, and they can edit it before sending. Treat it as a request, not a bill.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| The form does not appear on your page | Your website may remove scripts. Look for a block that accepts custom HTML, or ask whoever runs the site. |
| "This price form is not set up correctly" | The config has a mistake. Open **Details for the shop owner** under the message to see where. |
| WhatsApp says the number is not on WhatsApp | Check the number in the editor. It needs the country code, without a plus sign or a leading zero. |
| WhatsApp does not open | The customer can press **Copy** and paste the order into a chat with you. |
| The total is not what you expected | Read **Price details** line by line. Percentages and discounts are worked out in the order shown under [How a price is worked out](#how-a-price-is-worked-out). |
| "This browser could not save your work" | The browser blocks storage, or the form has too many pictures. Press **Save a copy of my form** before you close the page. |
| Your form is gone from the editor | It is kept only in the browser you used. Open your saved copy under **Or open a saved file**. |
| `Port 4187 is already in use` | For developers: choose another port, as shown under [Run it locally](#run-it-locally). |

## Run it locally

You need Git, and Node with npm: Node 20.19 or later in the 20 series, 22.13 or later in the 22 series, or any version from 24. There is no database, no account and no settings file.

1. Get the code and go into its folder.

   ```
   git clone https://github.com/ragnar-lothbrok/tapquote.git
   cd tapquote
   ```

2. Install the two tools used for building and testing. It ends with `found 0 vulnerabilities`.

   ```
   npm ci
   ```

3. Build the widget. It prints the file name and its size: `dist/tapquote.min.js  63.3 KB, 23.6 KB gzipped`.

   ```
   npm run build
   ```

4. Start the local server. It prints `http://127.0.0.1:4187/` and keeps running.

   ```
   npm run serve
   ```

5. Open `http://127.0.0.1:4187/` in a browser. You should see the samples page with the cake form and a total of ₹850. The editor is at `/editor.html` and the docs are at `/docs/`. There is nothing to sign in to.

**Run the tests** in a second terminal, or after stopping the server. Near the end it should say `pass 143` and `fail 0`.

```
npm test
```

**Stop the server** by pressing Ctrl and C in the terminal where it is running.

If port 4187 is taken, choose another one. The server then prints that address instead.

```
PORT=4200 npm run serve
```

After changing anything in `src`, run `npm run build` again and reload the page, because the pages load the built file.

## For developers

The [docs site](https://ragnar-lothbrok.github.io/tapquote/docs/) has the same reference as below, split into pages: an [overview](https://ragnar-lothbrok.github.io/tapquote/docs/), the [config file](https://ragnar-lothbrok.github.io/tapquote/docs/config.html), and [embedding and the JavaScript API](https://ragnar-lothbrok.github.io/tapquote/docs/embed.html). There is no HTTP API, because there is no server.

One script tag, no dependencies. The form is placed where the tag is, inside a shadow root, so your page's styles and the form's styles do not mix.

```html
<script src="https://cdn.jsdelivr.net/gh/ragnar-lothbrok/tapquote@v0.2.0/dist/tapquote.min.js"
        data-config="my-shop.json"></script>
```

You can also put the config inside the tag, which is what the editor's code does. Write `<` as `\u003c` in that case.

```html
<script src="tapquote.min.js">
{ "tapquote": 1, "title": "Order a cake", ... }
</script>
```

| Attribute | Use |
| --- | --- |
| `data-config` | Address of the JSON file |
| `data-target` | A CSS selector, to show the form somewhere else on the page |
| `data-language` | Language to start in, such as `hi` |

Or call it yourself:

```js
const form = TapQuote.mount(document.querySelector('#shop'), config, { language: 'hi' });
form.result();                   // the current price, see below
form.update(newConfig);          // keeps the answers
form.update(newConfig, { reset: true });
form.destroy();
```

The third argument is optional. `language` is the language to start in; without it, the form uses the config's `language`. `today`, such as `"2027-01-15"`, sets the date that date questions count from, which is useful in tests; without it, the date on the customer's device is used. `TapQuote.price` takes the same `today` in a third argument.

`TapQuote.validate(config)` returns `{ errors, warnings }`. `TapQuote.price(config, answers)` works out a price without showing anything. Validate the config first, because `price` expects a correct one.

### Amounts are in paise or cents

**Prices in the config file are in rupees, but every amount you get back is a whole number of paise.** ₹850 comes back as `85000`. Divide by 100 before you show it. The same goes for cents. A few currencies differ: yen has no smaller unit, so ¥850 is `850`, and Kuwaiti dinar has three decimal places, so divide by 1000.

```js
// Using the sample config further down
const r = TapQuote.price(config, { size: 'one' });
r.total;        // 85000, which is ₹850
r.total / 100;  // 850
```

`form.result()` returns the same kind of object for what the customer has filled in so far, or `null` if the config is wrong or the order is too large to price.

| In the result | Meaning |
| --- | --- |
| `total` | The price, in paise or cents |
| `low`, `high` | The estimate range, in paise or cents. Both equal `total` if there is no range. |
| `subtotal`, `discount` | The price before discounts, and the amount taken off, in paise or cents |
| `estimate` | `true` if the shop marked the price as an estimate |
| `complete` | `true` if every required answer is there and valid |
| `problems` | What is missing or wrong, each with its `field` and a `code`, such as `required`, `max` or `dateClosed` |
| `lines` | The breakdown, each with a `kind` and an `amount` in paise or cents |

### Knowing when a customer taps send

The page gets a `tapquote:send` event when a customer taps the WhatsApp button on a complete form.

```js
document.addEventListener('tapquote:send', (e) => {
  const { total, low, high, currency } = e.detail;
  console.log(total / 100, currency);  // 850 'INR'
});
```

| In `detail` | Meaning |
| --- | --- |
| `total` | The price, in paise or cents: `85000` for ₹850 |
| `low`, `high` | The estimate range, in paise or cents. Both equal `total` if there is no range. |
| `currency` | The currency code, such as `INR` |

It means the button was tapped. Nobody can tell from the page whether the message was sent.

To host the script yourself, copy `dist/tapquote.min.js` to your site. It is 63 KB, or 24 KB with gzip.

### Light and dark

The form is light unless your page says otherwise. To let it follow the visitor's device, or to keep it dark, set one CSS property in your own styles:

```css
:root { --tapquote-scheme: light dark; } /* follow the device */
.night { --tapquote-scheme: dark; }      /* always dark in this part of the page */
```

## The config file

```json
{
  "tapquote": 1,
  "title": "Order a cake",
  "shop": { "name": "Sample Cake Corner", "whatsapp": "910000000000" },
  "currency": "INR",
  "fields": [
    {
      "id": "size", "type": "choice", "label": "Size", "required": true,
      "options": [
        { "id": "half", "label": "Half kg", "price": 450 },
        { "id": "one", "label": "1 kg", "price": 850 }
      ]
    },
    { "id": "note", "type": "text", "label": "Message on the cake", "maxLength": 40 }
  ],
  "discounts": [{ "percent": 5, "when": { "subtotalAtLeast": 1500 } }]
}
```

The [templates](templates) folder has five full examples. The file is only read as data. Nothing in it is ever run as code, and all text is shown as plain text. If something is wrong, the message says where and what to do, for example `fields[0].options[1].price: This must be a number without quotes, not "850".`

### Top level

| Setting | Meaning |
| --- | --- |
| `tapquote` | Format version. Always `1`. |
| `title`, `intro`, `note` | Text at the top and bottom of the form |
| `shop` | `name`, `whatsapp` with its country code, and `timeZone`, such as `Asia/Kolkata`, which decides what day it is today |
| `currency` | Three letter code. INR is grouped the Indian way, as in ₹1,30,500. |
| `locale` | Number style, such as `en-US`. Chosen from the language and currency if left out. |
| `language`, `languages` | Main language, and the ones a customer can switch between |
| `strings` | Your own wording, or a new language. See below. |
| `theme` | `{ "color": "#a8325e" }` |
| `base` | `{ "label": "Visit charge", "amount": 300 }`, added to every order |
| `fields` | The questions |
| `discounts`, `discountMode` | See below |
| `minimumCharge` | Smaller orders are raised to this |
| `remember` | `true` keeps a customer's answers in their own browser tab, so a reload does not lose them. Off unless you set it. |
| `estimate` | `true`, or `{ "below": 5, "above": 15, "roundTo": 100 }` to show a range |

### Questions

Every question has `id`, `type` and `label`. It can also have `help`, `required` and `showIf`.

Every option and box item has `id` and `label`. It can also have `price`, `showIf`, `help`, which is a small note shown under its name, `image`, a small picture, and `"soldOut": true`, which shows it greyed out so that nobody can choose it. See [Pictures](#pictures).

`soldOut`, `code`, `remember` and `timeZone` are newer than the published 0.2.0 script. Until the next version is tagged, use them with **Download a ready page**, or with your own copy of `dist/tapquote.min.js`. The editor does not give out code that would not work.

| Type | The customer | Settings |
| --- | --- | --- |
| `choice` | picks one option | `options`, `default` |
| `multi` | picks any number of options | `options`, `min`, `max`, `default` |
| `quantity` | enters a whole number, from 1 upwards unless you set `min` | `min`, `max`, `step`, `unit`, `unitOne`, `default`, `price` |
| `size` | enters a size, or length and width with `"dimensions": true` | the same as `quantity` |
| `box` | fills a box from a list of items | `items`, each with its own `price` and `max`, and `min` and `max` for the whole box |
| `text` | writes something | `maxLength`, `multiline`, `placeholder`, `price` |
| `date` | picks a date, today or later | `minDays`, `maxDays`, `closedDays`, `closedDates` |

`unit` is a word such as `guests`, and `unitOne` is the word for one, such as `guest`.

A quantity must be a whole number unless you set `step`. With `"step": 0.5` a customer can order 1.5. Steps are counted from `min`, or from zero if there is no `min`. A size can have up to three decimal places unless you set `step`.

A form can have up to 60 questions, 100 options or items in each question, and 30 discounts.

Add `"extra": true` to a question, such as delivery, to charge it at the very end. Extras are not multiplied, not discounted, and do not count towards a discount.

### Dates

```json
{ "id": "day", "type": "date", "label": "Date needed", "required": true,
  "minDays": 2, "maxDays": 60,
  "closedDays": ["sun"], "closedDates": ["2027-01-26"] }
```

| Setting | Meaning |
| --- | --- |
| `minDays` | Days of notice the shop needs. With `2`, a customer ordering on Monday can pick Wednesday or later. Left out or `0`, they can pick today. A date in the past is never accepted. |
| `maxDays` | How far ahead a customer can book, counted from today. That last day is included. |
| `closedDays` | Days the shop is closed every week: `sun`, `mon`, `tue`, `wed`, `thu`, `fri` or `sat`. At least one day must stay open. |
| `closedDates` | Other dates the shop is closed, written as year-month-day. Up to 366. |

The form tells the customer the earliest and latest date and the closed days, and says why a date was refused. A refused date is never sent. "Today" is the date on the customer's own phone or computer. This is a list the shop keeps by hand: the form does not know which dates are already booked.

### Pictures

```json
{ "id": "choc", "label": "Chocolate", "price": 850, "image": "images/chocolate.jpg" }
```

An option or a box item can have an `image`, shown as a small square beside its name.

- The easy way is the editor: choose a photo, and it is cut to a small square and written into the config itself. Nothing is uploaded anywhere.
- By hand, give the address of a file on the same website as the form, such as `images/chocolate.jpg`. It is read from the page the form is on.
- Pictures from other websites are refused, with an error. This keeps a promise: showing a form never contacts any site other than the shop's own.
- JPG, PNG, WebP and GIF pictures work. A picture written into the config can be up to 200,000 characters, and all of them together 2,500,000. One from the editor is usually between 10,000 and 50,000.
- Pictures are for looking at only. They are not part of the order message. A picture that fails to load is left out, and the option still works.

### Prices

| Price | Example | Works on |
| --- | --- | --- |
| Fixed amount | `850` | options, text |
| Per piece | `140` | box items |
| Per unit of its own number | `650` | quantity, size |
| Per unit of another answer | `{ "perUnit": 6, "of": "area" }` | options |
| Tiers | `{ "of": "area", "tiers": [{ "upTo": 1000, "rate": 18 }, { "rate": 15 }] }` | options, quantity, size |
| Multiplier | `{ "multiply": 1.25 }`, or add `"on": ["size"]` to limit it to some questions | options, quantity, size |
| Multiply by the answer | `{ "multiply": "answer" }` | quantity |

`upTo` includes the number itself. Normally every unit gets the rate of the tier the total falls in. With `"mode": "slab"`, each part is charged at its own rate, the way income tax slabs work. Leave `of` out on quantity and size questions.

### Showing and hiding

```json
{ "field": "size", "is": "two" }
{ "field": "size", "is": ["one", "two"] }
{ "field": "kind", "not": "landing" }
{ "field": "guests", "atLeast": 50 }
{ "field": "guests", "atMost": 20 }
{ "field": "message", "answered": true }
{ "all": [ ... ] }   { "any": [ ... ] }
```

Use these as `showIf` on a question, an option or a box item. A condition can only look at questions above it. Anything hidden is never charged and never sent, even if the customer chose it earlier.

### Discounts

```json
{ "label": "Diwali offer", "percent": 10, "maxAmount": 500, "when": { "subtotalAtLeast": 5000 } }
{ "amount": 200, "when": { "field": "count", "atLeast": 25 } }
```

Add `"code": "DIWALI10"` to make a customer type a code first. Capitals and spaces do not matter. The form shows a box for the code, and the order message names the code that was used. **A code is not a secret:** anyone who reads your page's source can find it, so check it when you confirm the order.

Leave `when` out for a discount that always applies. A threshold is included, so ₹5,000 exactly gets the discount. If a customer earns more than one, they get the biggest. Set `"discountMode": "all"` to add them together; each is then worked out on the same subtotal, not on top of each other.

### Order of work

1. The base charge and every visible answer are added up.
2. Multipliers are applied in the order they appear in the file. With `on`, only the step 1 amounts of those questions grow. Without it, the whole running subtotal does.
3. Discounts are taken off.
4. If the result is below `minimumCharge`, it is raised to it. An empty form stays at zero.
5. Extras are added.
6. The estimate range is worked out, if there is one. `roundTo` rounds the low end down and the high end up. The low end never goes below the minimum charge plus extras.

### Rounding

Money is kept in whole paise or cents. Each line is worked out exactly, then rounded once to the nearest paisa, with a half going away from zero. The total is the sum of the rounded lines, so the breakdown always adds up.

## Languages

English and Hindi are built in. **The Hindi was not written by a native speaker and needs a review.** Corrections are welcome in [`src/lang/hi.js`](src/lang/hi.js).

Any text of yours can be a single string or one per language:

```json
"label": { "en": "Cake size", "hi": "केक का साइज़" }
```

To add a language without changing the code, list it and give its words. The keys are in [`src/lang/en.js`](src/lang/en.js). Anything missing is shown in English.

```json
"languages": ["en", "ta"],
"strings": { "ta": { "languageName": "தமிழ்", "total": "மொத்தம்" } }
```

The same setting changes the built-in wording, for example `"strings": { "en": { "send": "Order on WhatsApp" } }`.

## Limits

- **The price is not protected.** The customer can change the message before sending it, and anyone can read your prices in the page. Confirm every order yourself.
- It does not take payments, count stock, make GST invoices, or remember orders. It does not know which dates are already booked; the shop lists its closed dates by hand.
- Date rules use the clock on the customer's device. Set `timeZone` so that customers in other countries get the right day. A clock that is simply wrong can still be out.
- A form with many pictures makes the copied code long, and may be too large for the editor to keep in the browser. The editor says so, and **Save a copy of my form** still works.
- WhatsApp does not publish a limit for the length of these links. tapquote keeps them under 4,000 characters. A longer order drops the price lines first, then shortens typed text, then leaves out answers from the end. The total always stays, and the customer is told to use Copy for the full list. Hindi reaches the limit sooner than English.
- The page cannot tell whether WhatsApp opened or whether the message was sent.
- Customers cannot attach photos to the form. They can add them in the chat.
- Printing depends on the browser. Browsers inside apps such as Instagram may block it.
- A site with a strict content security policy must allow the script's address.
- Needs a browser from about 2022 or later. The two-column layout needs container queries; without them the form stays in one column.
- Tested by hand in Chromium, Firefox and WebKit, which is the engine inside Safari. Not yet tested on a real iPhone, in Safari itself or with a screen reader.
- A real WhatsApp send has not been tested, because the samples use a made-up number. Send yourself a test order before you share your form.
- The Hindi was not written by a native speaker.

## Decisions made for the owner to confirm

These were chosen on the cautious side when dates and pictures were added in version 0.2.0. Each is easy to change.

1. **A date in the past is always refused**, even on a date question with no settings. Before, only the browser's date picker discouraged it.
2. **"Today" is the date on the customer's device**, unless the shop sets its time zone. There is no server to ask, so a wrong clock can still shift the limits.
3. **Pictures from other websites are refused.** Only a file on the same site as the form, or a picture written into the config, is allowed. Allowing any address would let another site see who opens a shop's form, which the product says does not happen.
4. **The editor cuts every photo to a square of 200 pixels**, saved as a JPG at 80% quality, usually between 10,000 and 50,000 characters. The limits are 200,000 characters for one picture and 2,500,000 for a form.
5. **Only options and box items can have a picture**, not questions or the form itself. Screen readers skip the picture, because the name is beside it.
6. **Setting names:** `minDays`, `maxDays`, `closedDays` with `sun` to `sat`, `closedDates`, and `image`.
7. **The new settings came with version 0.2.0.** Pages that load the 0.1.0 script do not know them and would show an error for a form that uses them. Forms already using 0.1.0 keep working as they are. The published 0.2.0 script shows the word "false" under every text question. It is fixed here, and the next version will carry the fix.
8. **The receipt look is not in version 0.2.0 either.** The samples, the editor preview and the downloaded page already have it. Code copied from the editor loads the published 0.2.0 script, which still has the earlier plain look, until the next version is tagged. Shops that stay on `v0.2.0` keep their present look.
9. **The new Hindi lines** for dates, sold-out options, codes and starting again were not written by a native speaker, like the rest of the Hindi.
10. **Samples:** the cake sample now needs one day's notice, and the event sample seven days and at most a year ahead. No sample has pictures, because the project has no photos of its own.

11. **Kept answers are off by default.** When a shop turns them on, they stay in the customer's own browser tab and go when the tab is closed, because phones are often shared.
12. **A discount code can be read in the page's source.** There is no server to hide it on, and the editor says so beside the box.

### Not built, and why

| Not built | Why |
| --- | --- |
| A tax line | It needs someone who knows the tax rules to say how the shop's prices should treat tax. |
| More built-in languages | Each needs a native speaker. A shop can already add its own words in the config file. |
| Photos sent with the order | A WhatsApp link can carry only text. Customers can add photos in the chat. |
| Payments in the form | The price is not confirmed until the shop replies, so paying first would be wrong. |
| Live stock and booked dates, hidden codes, protected prices | All of these need a server that the shop would have to run and trust. tapquote has none. |

## What is real and what is a sample

- The WhatsApp button uses WhatsApp's own public `wa.me` link, which opens the customer's WhatsApp with the text filled in. tapquote does not use the WhatsApp Business API, does not send anything itself, and is not connected with WhatsApp.
- The shops, prices and people in the samples are made up. The sample phone number, `910000000000`, is not a real number, so WhatsApp will say it cannot find it. The editor warns until you replace it.
- There is no payment, stock, booking or order system behind the form. The message to the shop is the whole result.
- The script address above loads the file from jsDelivr, a free public service that serves files from GitHub. You can copy the file to your own site instead.

## Architecture and design

tapquote runs only in the browser. There is no server of its own and no database. The customer's answers stay in their own browser until they send the WhatsApp message.

The diagrams are [draw.io](https://www.drawio.com/) files in [`docs/diagrams/`](docs/diagrams/). Select one to see it full size. To change one, see [CONTRIBUTING.md](CONTRIBUTING.md#changing-a-diagram).

### Architecture diagram

[![The project on GitHub, the static file hosts, the shop owner's browser and the customer's browser, with arrows for what each one loads](docs/diagrams/architecture.svg)](docs/diagrams/architecture.svg)

Every arrow into a browser is a download of a static file. The only arrow out is the WhatsApp link, and it is followed only when the customer taps it. Nothing else is sent anywhere: no answers, no prices, no usage figures.

| Part | What it does | Code |
| --- | --- | --- |
| Widget source | All the logic that runs on a shop's page | `src/` |
| Build script | Bundles the source into one file with esbuild | `scripts/build.mjs` |
| Built script | The single file that sites load. It is committed, so a version tag can be served as it is. | `dist/tapquote.min.js` |
| Samples, editor and docs pages | Plain pages served by GitHub Pages from the repository root | `index.html`, `demo.html`, `editor.html`, `site/`, `docs/`, `examples/` |
| Sample configs | Five made-up shops used by the samples page and the editor | `templates/` |
| Tests and workflow | Tests run with Node. The workflow also checks that the built script matches the source. | `test/`, `.github/workflows/test.yml` |
| Embed script | Finds its own script tag, reads the config from it or from the address in `data-config`, and starts the form | `src/index.js` |
| Config checker | Finds mistakes in a config and says where they are. The form calls it first and shows nothing else if there is a mistake. | `src/validate.js` |
| Price engine | Works out the price lines, the total and what is still missing from the answers | `src/price.js`, `src/money.js`, `src/dates.js` |
| Form | Draws the questions inside a shadow root and redraws the price after every change | `src/widget.js`, `src/style.js` |
| Message writer | Writes the order as text in the chosen language and builds the WhatsApp link | `src/words.js`, `src/message.js`, `src/lang/` |
| Editor page | Lets an owner build a config with a live preview, and export it | `editor.html`, `site/editor.js`, `site/editor.css` |
| Local server | Serves the folder on your own machine while you work. It is not used anywhere else. | `scripts/serve.mjs` |

GitHub Pages, jsDelivr, the shop's website and WhatsApp are outside the project. A shop can skip jsDelivr by copying the built script to its own site.

### How a price is worked out

[![Six steps with an example: starting charge and answers, percentage changes, discounts, minimum charge, extras, and the estimate range](docs/diagrams/price-order.svg)](docs/diagrams/price-order.svg)

The full rules are under [Order of work](#order-of-work) and [Rounding](#rounding).

### Main flows

**A customer gets a price and sends the order**

[![Steps from opening the shop page to pressing send in WhatsApp, including what happens when something is missing](docs/diagrams/customer-flow.svg)](docs/diagrams/customer-flow.svg)

**A shop owner makes a form**

[![Steps from opening the editor to putting the form on a website, including mistakes to fix](docs/diagrams/owner-flow.svg)](docs/diagrams/owner-flow.svg)

The preview in the editor is the same widget that customers get, so what the owner sees is what will be shown.

### Data model

There is no database. The project works with three structures: the config a shop writes, the answers a customer gives, and the result the price engine returns.

[![The config and its parts, the answers, and the result with its lines and problems](docs/diagrams/data-model.svg)](docs/diagrams/data-model.svg)

Not every question uses every setting: the table under [Questions](#questions) says which setting belongs to which type. A line's `kind` is one of `base`, `item`, `multiplier`, `discount`, `minimum` or `extra`.

**Where state is kept**

| What | Where | How long |
| --- | --- | --- |
| The config | A JSON file on the shop's site, or JSON written inside the script tag | Until the shop changes it |
| A customer's answers | Memory of the page only | Until the page is closed or reloaded |
| The form being made in the editor | The browser's `localStorage`, under the key `tapquote-editor` | Until the owner clears it or the browser's data |
| A customer's answers and typed code, only if the shop sets `remember` | The browser's `sessionStorage`, on the shop's own site. Otherwise the form stores nothing. | Until the tab is closed, or the customer taps **Start again** |
| Light or dark, if a visitor presses the switch on the tapquote site | The browser's `localStorage`, under the key `tapquote-scheme`. The form on a shop's site does not store this. | Until they switch back or clear the browser's data |
| Undo steps in the editor | Memory of the page only | Until the page is closed |

**Files read and written**

| File | Format | Read by | Written by |
| --- | --- | --- | --- |
| Config | JSON, described under [The config file](#the-config-file) | The embed script and the editor | The editor's **Save a copy of my form**, or by hand |
| Embed code | One `script` tag with the config inside as JSON | Any web page | The editor's **Copy code for my website** |
| Ready page | One HTML file that holds the built script and the config | A browser | The editor's **Download a ready page** |
| Pictures | A JPG, PNG, WebP or GIF file on the shop's site, or the picture written into the config as text | The form | The editor, which makes a small JPG |
| Order | Plain text inside a `https://wa.me/` link, on the clipboard, or on a printed page | WhatsApp and the shop | The message writer |

Amounts in a config are written as ordinary numbers, such as `450` or `12.50`. Inside the engine and in the result they are whole paise or cents.

### Design decisions

- **No server and no database.** A shop needs nothing to run or pay for, and there is no stored customer data to look after. The cost is that prices are not secret and nothing is remembered.
- **Rules are data, never code.** The config can only pick from a fixed set of price kinds and conditions, and nothing in it is ever run as a program. A bad config cannot do more than show a wrong price.
- **The config is checked in full before anything is shown.** A typing mistake gives a message that says where it is, in place of a form that quietly charges the wrong amount.
- **Money is counted in whole paise or cents with exact decimal maths.** Each line is rounded once, and the total is the sum of the rounded lines, so the breakdown always adds up to the total.
- **Conditions only look at earlier questions.** One pass from top to bottom settles what is shown and what is charged, and a loop of questions hiding each other cannot happen.
- **The form lives in a shadow root and all text is written as text.** The shop's page styles cannot break the form, the form's styles cannot leak out, and words from a config can never become markup.
- **The customer always presses send.** tapquote only opens WhatsApp with the text filled in. It cannot send a message for anyone.
- **The price looks like a receipt.** Choices are keys and each one prints a line, so the customer sees what every tap cost. The lamp on the printer is a ring until the required answers are in, and turns solid green when the order can be sent.
- **The form stays light unless the page asks for dark.** tapquote cannot know what a shop's page looks like, and a dark form on a light page would look broken. A page opts in with one CSS setting.
- **Pictures come only from the shop's own site or from inside the config.** Showing a form never contacts another website.
- **The built script is committed and loaded by version tag.** A page that points at a tag keeps getting the same file, and the workflow fails if the built script and the source differ.
- **No dependencies at run time.** Two tools are used for building and testing only, so the script a shop loads contains this project's code and nothing else.

## Working on it

Set-up is under [Run it locally](#run-it-locally) above. The tests use jsdom, which is why the older Node versions are not supported.

### Tests

`npm test` runs all 143 tests in a few seconds. They cover every pricing rule and the order they apply in, rounding, config mistakes and their messages, the WhatsApp text, the built widget, the editor and the samples pages in a simulated browser, the local server, and that the docs and diagrams match the code. To run one group, name its file: `node --test test/price.test.js`. The widget and editor tests use the built file, so build first.

The tests do not open a real browser. Check changes by hand at phone width and at desktop width as well.

| File | What it covers |
| --- | --- |
| `price.test.js` | Every pricing rule, the order of work, rounding and date limits |
| `validate.test.js` | Mistakes in a config and the message for each |
| `message.test.js` | The order text and the WhatsApp link |
| `widget.test.js` | The form a customer uses |
| `editor.test.js` | The editor: every kind of question, undo, saving, pictures and the three exports |
| `site.test.js` | The samples pages and the local server |
| `published.test.js` | That code copied from the editor works with the published script it loads, for every sample |
| `docs.test.js` | That the README, docs and diagrams match the code |
| `pages.test.js` | Page titles, descriptions, preview cards, the sitemap, colour contrast and the light and dark switch |

### Layout

| Path | What it is |
| --- | --- |
| `src/` | The widget: money maths, config checks, the price engine, wording, the message and the form |
| `dist/tapquote.min.js` | The built file that sites load. Commit it with your change; the workflow checks that it matches. |
| `index.html`, `demo.html`, `editor.html`, `site/` | The samples page and the editor. `site/theme.css` holds the colours, type and spacing for every page. |
| `sitemap.xml`, `robots.txt` | For search engines |
| `templates/` | The five sample configs |
| `docs/` | The docs site, in plain HTML and CSS. `docs/diagrams/` has the draw.io diagrams and `docs/screenshots/` the screenshots. |
| `examples/embed.html` | A sample shop page with the form on it |
| `test/` | The tests |
| `scripts/` | The build and the local server |

### Contributing

Changes are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers setup, the rules the code follows, and how to propose a change.

### Publishing a version

The script address in this README and in the code the editor copies points to a version tag, so **that tag must exist or copied code will not load**. A copy of the published file is kept in `test/fixtures/`, and a test runs the copied code with it. [CHANGELOG.md](CHANGELOG.md) lists what is not released yet. The current one is `v0.2.0`. A form that uses a setting added in a later version needs that version's script, so a new setting always means a new version and a new tag.

1. Set the same version in `package.json`, `src/index.js`, `scripts/build.mjs` and the script address above.
2. Run `npm run build` and `npm test`, commit, and push `main`.
3. Create the tag and push it: `git tag v0.2.0`, then `git push origin v0.2.0`.
4. Open the script address in a browser to check that it loads, and try the code from the editor on a test page.

Do not move a tag once it is published, because shops may already be using it.

## Licence

[MIT](LICENSE). The shops and prices in the samples are made up. Not connected with or endorsed by WhatsApp.
