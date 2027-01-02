# Contributing to tapquote

Thanks for wanting to help. tapquote is open source under the [MIT licence](LICENSE), and changes from anyone are welcome: fixes, translations, templates, tests and docs.

By sending a change you agree that it is your own work and that it can be published under the MIT licence.

## Good first things to do

- **Review the Hindi.** It was not written by a native speaker. The words are in [`src/lang/hi.js`](src/lang/hi.js).
- **Add a language.** Copy [`src/lang/en.js`](src/lang/en.js), translate it, and register it in [`src/words.js`](src/words.js). A test checks that every phrase is there with the same placeholders.
- **Try it on a real iPhone or with a screen reader** and report what you find.
- **Add a template** for a kind of shop that is not covered yet.

## What you need

- Node 20.19 or later in the 20 series, 22.13 or later in the 22 series, or any version from 24. The tests use jsdom, which does not support the others.
- npm, which comes with Node.
- Git.

Nothing else. There is no database, no server to set up and no account to create.

## Set up

```
git clone https://github.com/ragnar-lothbrok/tapquote.git
cd tapquote
npm ci
npm run build
npm test
```

To look at the pages:

```
npm run serve
```

Then open `http://127.0.0.1:4187/`. To use another port, run `PORT=4200 npm run serve`. Run `npm run build` again after changing anything in `src`, because the pages load the built file.

## Tests

`npm test` runs everything. To run one group:

| Command | What it covers |
| --- | --- |
| `node --test test/price.test.js` | Every pricing rule, the order they apply in, rounding, hidden questions |
| `node --test test/validate.test.js` | Config mistakes and their messages, the five templates |
| `node --test test/message.test.js` | The WhatsApp text and link, long orders, number formats |
| `node --test test/widget.test.js` | The built widget in a simulated browser: clicks, keyboard focus, script injection, the script tag |
| `node --test test/docs.test.js` | That the docs name every setting and function in the code, and that links work |

The widget tests run against `dist/tapquote.min.js`, so build first.

There is no lint or type-check step. The tests do not open a real browser, so check your change by hand as well: at phone width first (about 375 pixels), then desktop, with the browser console open.

## Where things are

| Path | What it is |
| --- | --- |
| `src/money.js` | Exact decimal maths and number formats |
| `src/style.js` | How the form looks: till keys and the receipt, in light and dark |
| `site/theme.css` | Colours, type and spacing shared by the samples page, the editor and the docs |
| `src/dates.js` | Calendar dates and what a date question allows |
| `src/validate.js` | Checks a config and writes the error messages |
| `src/price.js` | Works out the price. No page, no language. |
| `src/words.js`, `src/lang/` | Turns results into words, in each language |
| `src/message.js` | The order text and the WhatsApp link |
| `src/widget.js`, `src/style.js` | The form a customer sees |
| `src/index.js` | What the script offers, and the script tag set-up |
| `dist/tapquote.min.js` | The built file. Committed, so that sites can load it. |
| `site/`, `index.html`, `demo.html`, `editor.html` | The samples page and the editor |
| `templates/` | The five sample configs |
| `docs/` | The docs site: plain HTML and CSS, no build step |
| `test/` | The tests |

## Changing a diagram

Each picture in `docs/diagrams/` is a pair: the `.drawio` file you edit, and the `.svg` file the README and docs show.

1. Open the `.drawio` file in [draw.io](https://app.diagrams.net/) or its desktop app. In VS Code, a draw.io extension works too.
2. Make the change and save it back to the same `.drawio` file.
3. Export it as SVG over the `.svg` file with the same name. Keep the text as plain text: turn off **Formatted Text** for any new label.
4. Run `npm test`. It fails if the two files have different words, or if the price example or the setting names no longer match the code.

## Rules the code follows

- **No dependencies in the widget.** Only the build and the tests use packages.
- **The config is data.** Never `eval`, `new Function`, `innerHTML` or anything else that would run or parse text from a config or a customer as code or HTML. Text goes in through `textContent`. A test checks the built file for these.
- **Money is whole paise.** Amounts are kept as whole numbers of the smallest unit. Each line is rounded once, a half away from zero. Do not use ordinary decimal maths on money.
- **The breakdown must add up.** Every test that prices something also checks that the lines sum to the total.
- **Hidden means gone.** A hidden question or option is never charged, never sent and cannot satisfy a condition.
- **No other site is contacted.** Showing a form loads nothing from anywhere but the shop's own site. That is why pictures from other websites are refused.
- **The customer sends.** Nothing may send a message, open WhatsApp or copy text without the customer pressing a button.
- **Error messages say where and what to do**, in words a shop owner can follow.
- **Wording is plain.** Short sentences, no jargon in anything a shop owner or customer reads.
- **Every control has a name** for screen readers, and everything works from the keyboard.
- Two spaces, semicolons, single quotes, modern JavaScript modules. Match the file you are in.

## Sample data

Use made-up shops, people and prices only. The samples use names such as "Sample Cake Corner" and the phone number `910000000000`, which is not a real number.

Never put any of these in a change, an issue or a test: a real person's name, phone number or address; a real shop's prices; passwords, keys or tokens; `.env` files.

## Proposing a change

1. For anything larger than a small fix, open an issue first and say what you want to change and why. It saves you work if the idea does not fit.
2. Make a branch from `main`, for example `fix-box-limit` or `add-tamil`.
3. Make the change, with a test that fails without it.
4. If you changed anything in `src`, run `npm run build` and include `dist/tapquote.min.js` in your commit. The workflow fails if the built file does not match the source.
5. If you added or renamed a setting, a function or a result field, update `README.md` and the page in `docs/`. The docs test tells you what is missing.
6. Run `npm test`.
7. Open a pull request. Say what changed, how you tested it, and in which browsers.

### Commit messages

One short line in the imperative, starting with a capital letter and with no full stop, such as `Add a word for one unit and tidy question labels`. Add a blank line and a few sentences below it if the reason is not obvious.

### What a reviewer checks

- Tests pass, and the new behaviour has a test.
- The built file matches the source.
- Nothing from a config or a customer can run as code or show as HTML.
- Prices still add up, and existing configs still give the same price. A change to a pricing rule needs a strong reason, because shops rely on it.
- The form still works at phone width, from the keyboard, and in Hindi.
- The docs match.
- The size of the built file has not grown without a reason. It is 63 KB now.

## Config format changes

Configs written for format version `1` must keep working. Adding an optional setting is fine, but it needs a new version number, because pages that load an older script do not know the setting. Changing what an existing setting means, or removing one, needs a new format version and a discussion in an issue first.

## Releases

The steps are in the README under [Publishing a version](README.md#publishing-a-version). Published version tags are never moved, because shops' pages load the script from them.

## Reporting a security problem

If you find a way for a config or a customer's text to run code or to change what the shop sees, please report it privately through the repository's "Report a vulnerability" button under the Security tab, not in a public issue.
