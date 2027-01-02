# Changelog

What changed in each version, newest first. Copied embed code names a version, so a shop's form changes only when the shop changes that number.

## 0.3.0

Forms made for 0.2.0 work without any change. To move a shop's page to this version, change `v0.2.0` to `v0.3.0` in its script address, or copy the code from the editor again.

### Added

- A new look. Choices are till keys, and the price prints on a receipt line by line. A lamp turns solid green when the order can be sent.
- Light and dark colours. The samples, editor and docs follow the device and have a switch. A shop's page can turn dark on for the form with `--tapquote-scheme`.
- Search descriptions, link preview pictures, a sitemap and answers to common questions on the site.

- Sold-out options and box items (`soldOut`).
- Discount codes (`code` on a discount). The order message names the code.
- A "Start again" button, and answers that survive a reload if the shop turns it on (`remember`).
- The shop's time zone for date questions (`timeZone`).
- Holidays of several days can be added in one step in the editor.
- For developers: `options.answers` and `form.answers()`, and `result.code`.
- The editor does not copy code for a form that the published script cannot show. It offers the ready page, which carries its own script.

### Fixed

- The word "false" no longer shows under every text question. Version 0.2.0 has this mistake.
- The editor keeps work that has a mistake in it when the page is reloaded.
- Undo in the editor includes typing.
- The samples page, the demo page and the editor say so when a sample cannot be loaded.

## 0.2.0

- Date rules: days of notice, how far ahead to book, closed weekdays and closed dates.
- Pictures on options and box items.
- Docs pages.

## 0.1.0

- First version: seven kinds of question, the price engine, the WhatsApp message, the editor and five samples.
