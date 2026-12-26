# tapquote

A price form for shops that make things to order: cakes, gift hampers, painting, events, websites and so on.

Your customer picks what they want and sees the price change as they go. When they are done, WhatsApp opens with the order written out, and they send it to you. It works on any website, needs no server, and collects no data.

**[Try the samples](https://ragnar-lothbrok.github.io/tapquote/)** · **[Make your own form](https://ragnar-lothbrok.github.io/tapquote/editor.html)**

## Quick start for shop owners

You do not need to write code.

1. Open the [editor](https://ragnar-lothbrok.github.io/tapquote/editor.html) and choose the sample closest to your work.
2. Type your shop name and your WhatsApp number. Start the number with the country code. For India that is 91 and then your 10 digits.
3. Change the questions, options and prices. The preview shows what customers will see.
4. Press **Copy code for my website** and paste it into your page where the form should appear. In WordPress, use a "Custom HTML" block. Some site builders allow scripts only on paid plans.
5. No website? Press **Download a ready page**. You get one file that you can upload to any web host.
6. Send yourself a test order before you share the link.

Your work is saved only in the browser you used. Press **Save the JSON file** to keep a copy, and open that file in the editor when prices change.

**Always check the price before you accept an order.** The message is ordinary text on the customer's phone, and they can edit it before sending. Treat it as a request, not a bill.

## For developers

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
const form = TapQuote.mount(document.querySelector('#shop'), config);
form.update(newConfig);          // keeps the answers
form.update(newConfig, { reset: true });
form.destroy();
```

`TapQuote.validate(config)` returns `{ errors, warnings }`, and `TapQuote.price(config, answers)` returns the price without showing anything.

When a customer taps the WhatsApp button, the page gets a `tapquote:send` event with the total. It means the button was tapped. Nobody can tell from the page whether the message was sent.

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

| Type | The customer | Settings |
| --- | --- | --- |
| `choice` | picks one option | `options`, `default` |
| `multi` | picks any number of options | `options`, `min`, `max`, `default` |
| `quantity` | enters a number, from 1 upwards unless you set `min` | `min`, `max`, `step`, `unit`, `unitOne`, `default`, `price` |
| `size` | enters a size, or length and width with `"dimensions": true` | the same as `quantity` |
| `box` | fills a box from a list of items | `items`, each with its own `price` and `max`, and `min` and `max` for the whole box |
| `text` | writes something | `maxLength`, `multiline`, `placeholder`, `price` |
| `date` | picks a date | none |

`unit` is a word such as `guests`, and `unitOne` is the word for one, such as `guest`.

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

## Working on it

```
npm ci
npm run build    # writes dist/tapquote.min.js
npm test
npm run serve    # http://127.0.0.1:4187/
```

The widget is in `src`, the editor in `site/editor.js`. Commit `dist` with your change; the workflow checks that it matches.

## Licence

[MIT](LICENSE). The shops and prices in the samples are made up. Not connected with or endorsed by WhatsApp.
