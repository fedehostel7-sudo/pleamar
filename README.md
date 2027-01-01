# Pleamar

**[Open it](https://fedehostel7-sudo.github.io/pleamar/?lang=en)** · **[Abrirla](https://fedehostel7-sudo.github.io/pleamar/?lang=es)** · **[Abrir em português](https://fedehostel7-sudo.github.io/pleamar/?lang=pt)** · [Leer en castellano](#en-castellano)

Turn the sculpture. Leave one gap. **Pass the gap** gives the next person your angle. Can they close it?

[![An open ring of copper and blue metal against the sea. / Un anillo abierto frente al mar.](docs/pleamar-social.jpg)](https://fedehostel7-sudo.github.io/pleamar/?lang=en#vista=1,4900,1500)

**30 min · Aula** &nbsp; [EN](https://fedehostel7-sudo.github.io/pleamar/aula/index.html?lang=en) · [ES](https://fedehostel7-sudo.github.io/pleamar/aula/index.html?lang=es) · [PT](https://fedehostel7-sudo.github.io/pleamar/aula/index.html?lang=pt) &nbsp; / &nbsp; [Save the class offline · Descargar el Aula](https://github.com/fedehostel7-sudo/pleamar/releases/latest/download/aula.html) · [Guide](aula/guide-en.pdf) · [Guía](aula/guia.pdf) · [Guia](aula/guia-pt.pdf) · [Ler em português](#em-português)

[Download the class with all three PDFs · Aula y guías · Aula e guias (ZIP)](https://github.com/fedehostel7-sudo/pleamar/archive/refs/heads/main.zip)

Unzip and open `aula/index.html`. The print guides are separate files in the same folder. *Descomprimí y abrí `aula/index.html`. Las guías están en esa carpeta. Descompacte e abra `aula/index.html`. Os guias ficam na mesma pasta.*

Save the HTML before leaving the network. Open it in a desktop browser. Each pair paints the air between two pieces. One screen is enough. The angle link works on the website and carries the piece, two angles and the language.

*Antes de ir a la escuela, bajá el HTML. Abrilo en una computadora sin conexión. Una pantalla por pareja. Pinten primero el aire.*

*Gire a peça até as pontas se encontrarem. Para a aula sem internet, baixe o HTML acima e abra o arquivo no computador. Em dupla, pintem primeiro o vazio.*

*Pleamar* is Spanish for high tide. I weld iron sculptures, and a sculpture changes with every step you take around it. Here the step is your finger. The pieces exist only in the browser: the scene imagines a coast in Maldonado, Uruguay, and does not reproduce a real installation.

Free, no account, on a phone or a computer. It works with a finger, a mouse or the keyboard, with no tracking.


**Reload the same tab.** Your steps and angle return in that history entry when the browser supports it. A friend opening your link starts with the angle you sent and no completed pieces. The triptych unlocks after three distinct pieces. Add `shared=1` for a device used in turns.

*Al recargar, la misma entrada del historial conserva el giro y las piezas resueltas si el navegador lo permite. Otra persona abre el enlace en el ángulo elegido y empieza su propio recorrido. El tríptico llega al completar tres piezas distintas.*

## Four rooms

| | |
|---|---|
| ![A cut sculpture that does not yet close](docs/start.jpg) | **[Pleamar](https://fedehostel7-sudo.github.io/pleamar/?lang=en).** Three works: *Órbita*, *Vaivén*, *Resaca*. When all three close you can keep a print of them, 3000 × 1500 pixels. English, Spanish, Portuguese. |
| ![Three prints of the sculptures with a red sun](docs/print.jpg) | **[Print studio](https://fedehostel7-sudo.github.io/pleamar/estampa.html?lang=en).** Choose the angle of each sculpture and the light, morning, sunset or night, and take a triptych, 3600 × 1800 pixels. English, Spanish, Portuguese. |
| ![The classroom, with the button to paint this view](docs/classroom.jpg) | **[Classroom](https://fedehostel7-sudo.github.io/pleamar/aula/?lang=en).** A 30-minute class in pairs: look for the gap between two pieces of metal, paint the gap first, compare. With a two-page guide for teachers to print, which carries the link and a QR code to the class, in [English](aula/guide-en.pdf), [Spanish](aula/guia.pdf) and [Portuguese](aula/guia-pt.pdf), like the class. |
| | **[Taller](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=en).** The oil and pastel studio, from [its own project](https://github.com/fedehostel7-sudo/taller). |

To share the brush choice, open Guide, select the simple brush and copy the address. The class remembers that choice on reload.

**[Shared tablet · Tableta compartida · Tablet compartilhado](https://fedehostel7-sudo.github.io/pleamar/aula/index.html?lang=es&shared=1)** · This link skips tab copies. Download the work, close other tabs and reload between pairs. *Con este enlace no se guarda ni se abre una copia. Descargá el trabajo y recargá entre parejas. Neste modo a aula não guarda cópias. Baixe o trabalho e recarregue entre as duplas.*

**Resuming a class.** Reload the same tab to choose whether to reopen its last completed copy. With WebGL, local compression and space, you can continue mixing the paint, undo and redo. The reference, relief, signature and brush return. A short history or a flat copy is labelled. Older copies and devices without WebGL use the simple brush. If storage is blocked or full, download the picture before leaving. A stroke still being saved can be lost. Choose **Guide → End class and clear the copy** between groups.

It has not been tried in a school yet. If you use it, [tell us how it went](https://github.com/fedehostel7-sudo/pleamar/issues/new).

## How it is built

Static files and no dependencies. Every page is a single HTML file.

- Each sculpture is a closed curve cut into three, four or five strips. Every strip sits at its own depth, and its points are pushed along the line of sight of one viewpoint: from there, and only from there, the ends coincide. The function is `vertex`, in [`index.html`](index.html).
- The metal is drawn triangle by triangle on a 2D canvas, with its own depth buffer. It needs no WebGL.
- The alignment is the angle between you and that viewpoint.

```sh
python3 -m http.server 8080   # then open http://localhost:8080
npm run build                 # rebuild the classroom
npm test                      # geometry, words, links and privacy
npm run test:browser          # solves the works and gives the class in a real browser (needs Playwright; add -- --webkit for Safari’s engine)
```

`taller.html` is Taller 2.5.0 with one line of its configuration changed (`simple`). Update it by building Taller, not by editing it here. The classroom is one file that works offline: `npm run build` makes it from [`tools/aula.html`](tools/aula.html), [`tools/words.mjs`](tools/words.mjs), Pleamar and the same Taller.

## Credits and licence

Pleamar, its sculptures, prints and class: Federico Rodríguez Páez, La Barra, Uruguay, 2026. Programmed with the help of AI assistants. The oil engine in Taller and in the classroom is [Fluid Paint](https://github.com/dli/paint), by David Li: see [THIRD_PARTY.md](THIRD_PARTY.md).

The code is under the [MIT licence](LICENSE). The teachers’ guide, the images in `docs/` and the names Pleamar and Montepilatus are not: all rights reserved, though the guide may be printed and shared for teaching, free of charge. What you print or paint is yours.

To cite the work, use [CITATION.cff](CITATION.cff). To help, read [CONTRIBUTING.md](CONTRIBUTING.md). Contact: contacto@federicorodriguezpaez.com.

---

## En castellano

Tres esculturas cortadas en pedazos, frente al mar. Giralas. Cuando los cortes coinciden, la forma está entera. Con **Pasá el hueco** le dejás a otra persona el ángulo que elegiste. El enlace lleva la pieza, los dos ángulos y el idioma.

Sueldo esculturas de hierro, y una escultura cambia con cada paso que das alrededor. Acá el paso es el dedo. Las piezas existen solo en el navegador: la escena imagina una costa de Maldonado y no reproduce una instalación física.

Gratis, sin cuenta, en el teléfono o en la computadora. Se usa con el dedo, el mouse o el teclado, sin seguimiento.

- **[Pleamar](https://fedehostel7-sudo.github.io/pleamar/?lang=es).** Tres obras: *Órbita*, *Vaivén* y *Resaca*. Cuando las tres cierran, te llevás una lámina de 3000 × 1500 píxeles. Castellano, inglés y portugués.
- **[Mesa de grabado](https://fedehostel7-sudo.github.io/pleamar/estampa.html?lang=es).** Elegís el ángulo de cada escultura y la luz, mañana, ocaso o noche, y sale un tríptico de 3600 × 1800 píxeles.
- **[Aula](https://fedehostel7-sudo.github.io/pleamar/aula/?lang=es).** Una clase de 30 minutos en parejas: buscar el hueco entre dos piezas de metal, pintar primero el hueco y comparar. Con [guía de dos páginas para docentes](aula/guia.pdf), que lleva el enlace y un código QR a la clase. La clase y la guía están en castellano, inglés y portugués.
- **[Taller](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=es).** Grabá en [hierro](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=es&metal=1) o pintá al óleo y al pastel. Taller tiene [su propio proyecto](https://github.com/fedehostel7-sudo/taller).

Para compartir la clase con trazo simple, abrí Guía, marcá esa opción y copiá la dirección. La elección se conserva al recargar.

**Retomar una clase.** Al recargar la misma pestaña, podés abrir la última copia terminada. Con WebGL, compresión local y espacio, volvés a mezclar la pintura, deshacer y rehacer. Se recuperan el modelo, el relieve, la firma y el pincel. Si se acorta el historial o queda una copia plana, el Aula avisa. Las copias viejas y los equipos sin WebGL abren en trazo simple. El trazo que se esté guardando puede faltar. Descargá el cuadro antes de salir y elegí **Guía → Terminar clase y borrar la copia** entre grupos.

Todavía no se probó en una escuela. Si la usás, [contanos cómo fue](https://github.com/fedehostel7-sudo/pleamar/issues/new).

**Créditos y licencia.** Pleamar, sus esculturas, láminas y clase: Federico Rodríguez Páez, La Barra, Uruguay, 2026. Programado con ayuda de asistentes de IA. El motor de óleo de Taller y del aula es Fluid Paint, de David Li. El código lleva licencia MIT. La guía docente, las imágenes de `docs/` y los nombres Pleamar y Montepilatus quedan fuera: todos los derechos reservados, y la guía se puede imprimir y repartir para enseñar, sin cobrar. Lo que imprimas o pintes es tuyo.

## Em português

Em espanhol, *pleamar* é a maré alta. Faço esculturas de ferro em Maldonado, no Uruguai. Quando dou um passo em volta da peça, muda o vazio que vejo entre as partes. Aqui o passo é dado com o dedo.

**[Gire a primeira peça](https://fedehostel7-sudo.github.io/pleamar/?lang=pt)** com o dedo, o mouse ou as setas. Experimente deixar um vão pequeno. Com **Passe o vão**, outra pessoa começa daquele ângulo. O link leva a peça, a posição e o idioma. A pessoa precisa fechar as três formas para ganhar o tríptico de 3000 × 1500. A partida continua na mesma entrada do histórico se o navegador permitir.

### Para fazer em dupla

1. Abra a [aula de 30 minutos](https://fedehostel7-sudo.github.io/pleamar/aula/index.html?lang=pt) e o [guia de duas páginas](aula/guia-pt.pdf). Escolham uma vista em que ainda haja um vão.
2. Pinte primeiro o vazio. Compare com a escultura e salve as duas imagens lado a lado em 2400 × 1500. Use o traço simples quando o aparelho não tiver WebGL.
3. Para trabalhar sem internet, leve a pasta `aula` e abra `index.html` no computador. No [tablet compartilhado](https://fedehostel7-sudo.github.io/pleamar/aula/index.html?lang=pt&shared=1), cada dupla deve baixar a imagem e recarregar antes de passar o aparelho. Assim, a aula não lê nem guarda a cópia da aba.

**Retomar a aula.** Na mesma aba, reabra a última cópia concluída. Com WebGL, compressão e espaço, ela mantém a textura, o pincel, a assinatura e os passos para desfazer e refazer. Se faltar espaço, o histórico pode ser reduzido. Sem WebGL, use a cópia plana. Baixe a imagem antes de fechar. A última pincelada ainda pode estar sendo salva.

Na [mesa de gravura](https://fedehostel7-sudo.github.io/pleamar/estampa.html?lang=pt), escolha o ângulo de cada peça e uma luz para as três. Salve o tríptico de 3600 × 1800. Em [Taller](https://fedehostel7-sudo.github.io/pleamar/taller.html?lang=pt&metal=1), faça sulcos no ferro ou passe à pintura a óleo e pastel.

**Créditos.** Federico Rodríguez Páez, La Barra, Uruguai, 2026. Programação com assistência de IA. O motor de óleo usa Fluid Paint, de David Li. A [licença MIT](LICENSE) vale para o código. As imagens de `docs/`, os nomes Pleamar e Montepilatus e o guia têm direitos reservados. Você pode imprimir e distribuir o guia para ensinar gratuitamente. A sua pintura é sua.

Se tiver usado a aula, conte o que conseguiu fazer sem ajuda e em que momento precisou parar. Inclua o aparelho, o navegador e o idioma. Evite dados de alunos. Contato em contacto@federicorodriguezpaez.com.
