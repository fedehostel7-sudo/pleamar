# One thing to try · Una prueba

Can you find the largest opening, paint only that shape and look at the two pictures together? Which edge changed?

*¿Qué borde cambió cuando giraste la pieza? Si diste la clase, contá en qué paso tuvo que intervenir alguien.*

[Open an issue · Contámelo](https://github.com/fedehostel7-sudo/pleamar/issues/new) or write to contacto@federicorodriguezpaez.com. Include date, device, browser, language, the last thing you did and what happened. Use invented examples. Leave out names, photos and private links. Say whether I may quote your words anonymously. A public issue is visible to everyone.

*Decime fecha, aparato, navegador, idioma, último paso y qué pasó. Con un ejemplo inventado alcanza. Omití nombres, fotos y enlaces personales. Aclará si puedo citar la devolución sin tu nombre. Lo que pongas en GitHub queda público.*

English and Spanish are both welcome. / Se puede escribir en castellano o en inglés.

- **Another language:** add a table to `tools/words.mjs` and run `npm run build`. `npm test` tells you if a sentence is missing.
- **Portuguese:** it needs a native reader. Corrections are welcome.
- **A problem:** say which device and browser, and what you did just before.
- **Code:** no dependencies. `npm run build` puts the classroom together. Run `npm test` and `npm run test:browser`, and add a test for what you change.
- **Taller:** `taller.html` is a copy. Propose changes in [its project](https://github.com/fedehostel7-sudo/taller).

For the windowed desktop check, install Playwright and Google Chrome. Run `node tests/browser.cjs --chrome`. Repeat with `--webkit` and with no flag for Chromium Headless Shell.
