# Pleamar

**[Open it](https://fedehostel7-sudo.github.io/pleamar/?lang=en)** · **[Abrirla](https://fedehostel7-sudo.github.io/pleamar/?lang=es)** · **[Abrir em português](https://fedehostel7-sudo.github.io/pleamar/?lang=pt)** · [Leer en castellano](#en-castellano)

Three sculptures stand by the sea, cut to pieces. Turn them. From one single viewpoint the cuts meet and the shape is whole.

<a href="https://fedehostel7-sudo.github.io/pleamar/?lang=en"><img src="docs/pleamar.jpg" width="720" alt="A ring of copper and blue metal above a stone platform in the water, at sunset. Its cuts have just met: alignment 100%."></a>

*Pleamar* is Spanish for high tide. I weld iron sculptures, and a sculpture changes with every step you take around it. Here the step is your finger. The pieces exist only in the browser: the scene imagines a coast in Maldonado, Uruguay, and does not reproduce a real installation.

Free, no account, on a phone or a computer. It works with a finger, a mouse or the keyboard, and nothing leaves your device.

## Four rooms

| | |
|---|---|
| ![A cut sculpture that does not yet close](docs/start.jpg) | **[Pleamar](https://fedehostel7-sudo.github.io/pleamar/?lang=en).** Three works: *Órbita*, *Vaivén*, *Resaca*. When all three close you can keep a print of them, 3000 × 1500 pixels. English, Spanish, Portuguese. |
| ![Three prints of the sculptures with a red sun](docs/print.jpg) | **[Print studio](https://fedehostel7-sudo.github.io/pleamar/estampa.html?lang=en).** Choose the angle of each sculpture and the light, morning, sunset or night, and take a triptych, 3600 × 1800 pixels. English, Spanish, Portuguese. |
| ![The classroom, with the button to paint this view](docs/classroom.jpg) | **[Classroom](https://fedehostel7-sudo.github.io/pleamar/aula/?lang=en).** A 30-minute class in pairs: look for the gap between two pieces of metal, paint the gap first, compare. With a two-page guide for teachers to print, which carries the link and a QR code to the class, in [English](aula/guide-en.pdf), [Spanish](aula/guia.pdf) and [Portuguese](aula/guia-pt.pdf), like the class. |
| | **[Taller](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=en).** The oil and pastel studio, from [its own project](https://github.com/fedehostel7-sudo/taller). |

To share the brush choice, open Guide, select the simple brush and copy the address. The class remembers that choice on reload.

**Resuming a class.** Where tab storage is available, reloading offers a local copy of the painting and its reference. This opens in the simple brush as a single layer. Oil texture, undo history and the latest strokes may be lost. Download your work before closing. On a shared device choose **Guide → End class and clear the copy** before the next group.

It has not been tried in a school yet. If you use it, [tell us how it went](https://github.com/fedehostel7-sudo/pleamar/issues/new).

## How it is built

Static files and no dependencies. Every page is a single HTML file.

- Each sculpture is a closed curve cut into three, four or five strips. Every strip sits at its own depth, and its points are pushed along the line of sight of one viewpoint: from there, and only from there, the ends coincide. The function is `vertex`, in [`index.html`](index.html).
- The metal is drawn triangle by triangle on a 2D canvas, with its own depth buffer. It needs no WebGL.
- The alignment is the angle between you and that viewpoint.

```sh
python3 -m http.server 8080   # then open http://localhost:8080
npm test                      # geometry, words, links and privacy
npm run test:browser          # solves the works and gives the class in a real browser (needs Playwright; add -- --webkit for Safari’s engine)
```

`taller.html` is Taller 2.3.2 with one line of its configuration changed (`simple`). Update it by building Taller, not by editing it here. The classroom is one file that works offline: `npm run build` makes it from [`tools/aula.html`](tools/aula.html), [`tools/words.mjs`](tools/words.mjs), Pleamar and the same Taller.

## Credits and licence

Pleamar, its sculptures, prints and class: Federico Rodríguez Páez, La Barra, Uruguay, 2026. Programmed with the help of AI assistants. The oil engine in Taller and in the classroom is [Fluid Paint](https://github.com/dli/paint), by David Li: see [THIRD_PARTY.md](THIRD_PARTY.md).

The code is under the [MIT licence](LICENSE). The teachers’ guide, the images in `docs/` and the names Pleamar and Montepilatus are not: all rights reserved, though the guide may be printed and shared for teaching, free of charge. What you print or paint is yours.

To cite the work, use [CITATION.cff](CITATION.cff). To help, read [CONTRIBUTING.md](CONTRIBUTING.md). Contact: contacto@federicorodriguezpaez.com.

---

## En castellano

Tres esculturas cortadas en pedazos, frente al mar. Giralas. Desde un solo punto de vista los cortes se unen y la forma está entera.

Sueldo esculturas de hierro, y una escultura cambia con cada paso que das alrededor. Acá el paso es el dedo. Las piezas existen solo en el navegador: la escena imagina una costa de Maldonado y no reproduce una instalación física.

Gratis, sin cuenta, en el teléfono o en la computadora. Se usa con el dedo, el mouse o el teclado, y nada sale de tu aparato.

- **[Pleamar](https://fedehostel7-sudo.github.io/pleamar/?lang=es).** Tres obras: *Órbita*, *Vaivén* y *Resaca*. Cuando las tres cierran, te llevás una lámina de 3000 × 1500 píxeles. Castellano, inglés y portugués.
- **[Mesa de grabado](https://fedehostel7-sudo.github.io/pleamar/estampa.html?lang=es).** Elegís el ángulo de cada escultura y la luz, mañana, ocaso o noche, y sale un tríptico de 3600 × 1800 píxeles.
- **[Aula](https://fedehostel7-sudo.github.io/pleamar/aula/?lang=es).** Una clase de 30 minutos en parejas: buscar el hueco entre dos piezas de metal, pintar primero el hueco y comparar. Con [guía de dos páginas para docentes](aula/guia.pdf), que lleva el enlace y un código QR a la clase. La clase y la guía están en castellano, inglés y portugués.
- **[Taller](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=es).** El taller de óleo y pastel, que tiene [su propio proyecto](https://github.com/fedehostel7-sudo/taller).

Para compartir la clase con trazo simple, abrí Guía, marcá esa opción y copiá la dirección. La elección se conserva al recargar.

**Retomar una clase.** Si el navegador permite guardar en la pestaña, al recargar se ofrece la pintura con su modelo. Se retoma en trazo simple, en una sola capa. Se pierde el relieve del óleo y el historial de deshacer. Pueden faltar los últimos trazos. Descargá antes de cerrar. En un equipo compartido elegí **Guía → Terminar clase y borrar la copia** entre grupos.

Todavía no se probó en una escuela. Si la usás, [contanos cómo fue](https://github.com/fedehostel7-sudo/pleamar/issues/new).

**Créditos y licencia.** Pleamar, sus esculturas, láminas y clase: Federico Rodríguez Páez, La Barra, Uruguay, 2026. Programado con ayuda de asistentes de IA. El motor de óleo de Taller y del aula es Fluid Paint, de David Li. El código lleva licencia MIT. La guía docente, las imágenes de `docs/` y los nombres Pleamar y Montepilatus quedan fuera: todos los derechos reservados, y la guía se puede imprimir y repartir para enseñar, sin cobrar. Lo que imprimas o pintes es tuyo.
