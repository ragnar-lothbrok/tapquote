# tapquote

A free price form for shops that make things to order: cakes, gift hampers, painting, events, websites and so on.

Your customer picks what they want and sees the price change as they go. When they are done, WhatsApp opens with the order written out, and they send it to you. It works on any website where you can add a script, needs no server, and collects no data.

It is for shop owners who quote the same kind of job again and again, and for the people who look after their websites. Owners use a visual editor and never see code.

**[Try the samples](https://ragnar-lothbrok.github.io/tapquote/)** · **[Make your own form](https://ragnar-lothbrok.github.io/tapquote/editor.html)** · **[Docs](https://ragnar-lothbrok.github.io/tapquote/docs/)**

## What it does

- **Seven kinds of question:** pick one, pick several, quantity, size or area, fill a box with a minimum and maximum, text, and date.
- **Pricing rules:** fixed amounts, per unit, bulk tiers, percentage changes, percentage and threshold discounts, a minimum charge, and extras such as delivery that are added last.
- **A clear breakdown:** a running total, each line that makes it up, and what to add to reach the next discount.
- **Estimates:** a shop can show a range, such as ₹13,600 to ₹16,600, when the final price needs a visit.
- **Questions that depend on answers:** show an option only when it applies. Hidden items are never charged.
- **Send, copy or print:** the order opens in WhatsApp ready to send. The customer always presses send.
- **A visual editor** with live preview, undo, and three ways out: code to paste, a ready page, or the config file.
- **Five samples** to start from: cake, gift hamper, home painting, event package and website project.
- **English and Hindi**, with more languages added in the config file. Rupees are shown the Indian way, as in ₹1,30,500, and other currencies in their own style.
- **Small and self-contained:** one 50 KB file, no dependencies, no server, no account, no tracking.

## Quick start for shop owners

It is free, and all you need to begin is a WhatsApp number. There is nothing to install, no account to make and no code to write.

1. Open the [editor](https://ragnar-lothbrok.github.io/tapquote/editor.html) and choose the sample closest to your work.
2. Type your shop name and your WhatsApp number. Start the number with the country code. For India that is 91 and then your 10 digits.
3. Change the questions, options and prices to your own. The preview shows what customers will see.
4. Try it in the preview: fill it in and send yourself a test order.
5. Put it where customers can find it:
   - **You have a website.** Press **Copy code for my website**. Open the page where you want the form, and paste the code there. In WordPress, add a "Custom HTML" block and paste into that. Some website builders allow this only on paid plans. If someone else looks after your website, send them the code.
   - **You do not have a website.** Press **Download a ready page**. This saves your form as one file, `price-form.html`. You can open it on your own computer to look at it, but customers cannot see it until it is put online. Someone who makes websites can do that for you, and will give you a link to share on WhatsApp or Instagram.
6. Press **Save a copy of my form** and keep the file safe. Your work is otherwise saved only in the browser you used. When your prices change, choose that file under **Or open a saved file**, change the prices, and repeat step 5.

**Always check the price before you accept an order.** The message is ordinary text on the customer's phone, and they can edit it before sending. Treat it as a request, not a bill.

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

3. Build the widget. It prints the file name and its size: `dist/tapquote.min.js  50.2 KB, 18.9 KB gzipped`.

   ```
   npm run build
   ```

4. Start the local server. It prints `http://127.0.0.1:4187/` and keeps running.

   ```
   npm run serve
   ```

5. Open `http://127.0.0.1:4187/` in a browser. You should see the samples page with the cake form and a total of ₹850. The editor is at `/editor.html` and the docs are at `/docs/`. There is nothing to sign in to.

**Run the tests** in a second terminal, or after stopping the server. Near the end it should say `pass 73` and `fail 0`.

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
<script src="https://cdn.jsdelivr.net/gh/ragnar-lothbrok/tapquote@v0.1.0/dist/tapquote.min.js"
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

The third argument is optional. `language` is the language to start in; without it, the form uses the config's `language`.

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
| `problems` | What is missing or wrong, each with its `field` and a `code` |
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

To host the script yourself, copy `dist/tapquote.min.js` to your site. It is 50 KB, or 19 KB with gzip.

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
| `shop` | `name`, and `whatsapp` with its country code |
| `currency` | Three letter code. INR is grouped the Indian way, as in ₹1,30,500. |
| `locale` | Number style, such as `en-US`. Chosen from the language and currency if left out. |
| `language`, `languages` | Main language, and the ones a customer can switch between |
| `strings` | Your own wording, or a new language. See below. |
| `theme` | `{ "color": "#a8325e" }` |
| `base` | `{ "label": "Visit charge", "amount": 300 }`, added to every order |
| `fields` | The questions |
| `discounts`, `discountMode` | See below |
| `minimumCharge` | Smaller orders are raised to this |
| `estimate` | `true`, or `{ "below": 5, "above": 15, "roundTo": 100 }` to show a range |

### Questions

Every question has `id`, `type` and `label`. It can also have `help`, `required` and `showIf`.

Every option and box item has `id` and `label`. It can also have `price`, `showIf`, and `help`, which is a small note shown under its name.

| Type | The customer | Settings |
| --- | --- | --- |
| `choice` | picks one option | `options`, `default` |
| `multi` | picks any number of options | `options`, `min`, `max`, `default` |
| `quantity` | enters a whole number, from 1 upwards unless you set `min` | `min`, `max`, `step`, `unit`, `unitOne`, `default`, `price` |
| `size` | enters a size, or length and width with `"dimensions": true` | the same as `quantity` |
| `box` | fills a box from a list of items | `items`, each with its own `price` and `max`, and `min` and `max` for the whole box |
| `text` | writes something | `maxLength`, `multiline`, `placeholder`, `price` |
| `date` | picks a date | none |

`unit` is a word such as `guests`, and `unitOne` is the word for one, such as `guest`.

A quantity must be a whole number unless you set `step`. With `"step": 0.5` a customer can order 1.5. Steps are counted from `min`, or from zero if there is no `min`. A size can have up to three decimal places unless you set `step`.

A form can have up to 60 questions, 100 options or items in each question, and 30 discounts.

Add `"extra": true` to a question, such as delivery, to charge it at the very end. Extras are not multiplied, not discounted, and do not count towards a discount.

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
- It does not take payments, check stock, block booked dates, make GST invoices, or remember orders.
- WhatsApp does not publish a limit for the length of these links. tapquote keeps them under 4,000 characters. A longer order drops the price lines first, then shortens typed text, then leaves out answers from the end. The total always stays, and the customer is told to use Copy for the full list. Hindi reaches the limit sooner than English.
- The page cannot tell whether WhatsApp opened or whether the message was sent.
- Photos cannot be attached. Customers can add them in the chat.
- Printing depends on the browser. Browsers inside apps such as Instagram may block it.
- A site with a strict content security policy must allow the script's address.
- Needs a browser from about 2022 or later. The two-column layout needs container queries; without them the form stays in one column.
- Tested in a Chromium browser and in jsdom. Not yet tested in Safari, Firefox or with a real screen reader.
- A real WhatsApp send has not been tested, because the samples use a made-up number. Send yourself a test order before you share your form.
- The Hindi was not written by a native speaker.

## What is real and what is a sample

- The WhatsApp button uses WhatsApp's own public `wa.me` link, which opens the customer's WhatsApp with the text filled in. tapquote does not use the WhatsApp Business API, does not send anything itself, and is not connected with WhatsApp.
- The shops, prices and people in the samples are made up. The sample phone number, `910000000000`, is not a real number, so WhatsApp will say it cannot find it. The editor warns until you replace it.
- There is no payment, stock, booking or order system behind the form. The message to the shop is the whole result.
- The script address above loads the file from jsDelivr, a free public service that serves files from GitHub. You can copy the file to your own site instead.

## Working on it

Set-up is under [Run it locally](#run-it-locally) above. The tests use jsdom, which is why the older Node versions are not supported.

### Tests

`npm test` runs all 73 tests in a few seconds. They cover every pricing rule and the order they apply in, rounding, config mistakes and their messages, the WhatsApp text, the built widget in a simulated browser, and that the docs match the code. To run one group, name its file: `node --test test/price.test.js`. The widget tests use the built file, so build first.

The tests do not open a real browser. Check changes by hand at phone width and at desktop width as well.

### Layout

| Path | What it is |
| --- | --- |
| `src/` | The widget: money maths, config checks, the price engine, wording, the message and the form |
| `dist/tapquote.min.js` | The built file that sites load. Commit it with your change; the workflow checks that it matches. |
| `index.html`, `demo.html`, `editor.html`, `site/` | The samples page and the editor |
| `templates/` | The five sample configs |
| `docs/` | The docs site, in plain HTML and CSS |
| `examples/embed.html` | A sample shop page with the form on it |
| `test/` | The tests |
| `scripts/` | The build and the local server |

### Contributing

Changes are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers setup, the rules the code follows, and how to propose a change.

### Publishing a version

The script address in this README and in the code the editor copies points to a version tag, so **that tag must exist or copied code will not load**. The first one is `v0.1.0`.

1. Set the same version in `package.json`, `src/index.js`, `scripts/build.mjs` and the script address above.
2. Run `npm run build` and `npm test`, commit, and push `main`.
3. Create the tag and push it: `git tag v0.1.0`, then `git push origin v0.1.0`.
4. Open the script address in a browser to check that it loads, and try the code from the editor on a test page.

Do not move a tag once it is published, because shops may already be using it.

## Licence

[MIT](LICENSE). The shops and prices in the samples are made up. Not connected with or endorsed by WhatsApp.
