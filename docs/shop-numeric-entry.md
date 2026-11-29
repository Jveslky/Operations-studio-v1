# Shop numeric entry

Active Shop pages load shared numeric-input styling and delegated interaction handling. Native number-input arrows are hidden in Chromium/Safari and Firefox. Clicking or tabbing into an editable numeric input selects its current value. Up/Down arrows and a mouse wheel over the focused numeric field cannot increment/decrement it. Scrolling over an unfocused field remains available. Text editing, Tab, Enter, decimal precision, required/min/max/step validation, values and page-specific save handlers remain native.

Handling is delegated to the document, so payment, prebuilt, inventory and other dynamically created dialog fields are covered. Existing receipt quantity/cost text inputs keep their own click-to-replace behavior. Disabled, readonly, date, text and range controls are unaffected. No stock, payment, calculation, permission or persistence code changes.

Run `node tests/shop-number-inputs-ui.mjs` and the targeted inventory/payment/prebuilt/approval UI suites. Rendered browser verification requires a signed-in Test session; source/VM checks do not establish cross-browser visual completion.
