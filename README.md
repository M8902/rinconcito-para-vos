# Un rinconcito para vos

Un sitio de Dante para compartir recuerdos, una cartita y cuatro minijuegos con personajes en pixel art. Incluye un selector para jugar como **Dante** o como **Ella**.

Es un proyecto estático: HTML, CSS, JavaScript, imágenes y una copia local de Three.js. No necesita una base de datos, un servidor de aplicación ni una cuenta para jugar. Los juegos en primera persona usan WebGL cuando está disponible y tienen un renderizador Canvas 2D de compatibilidad que conserva el mismo mundo, cámara y físicas. Dante de goma y los gatitos usan Canvas 2D.

El proyecto está preparado para alojarse en GitHub Pages. La sección de publicación explica cómo habilitar el link público desde la configuración del repositorio.

## Los cuatro juegos

| Juego | Qué hacer | Cómo suma puntos |
| --- | --- | --- |
| Operación Cachete | Recorrer el mapa, acercarse a los Dantes con jean y agarrarlos por atrás. | Una agarrada válida suma un punto. |
| Dante a la fuga | Encontrar a los Dantes que se distraen, detectan al jugador y se esconden o salen corriendo. Hay variantes más resistentes y munición para recoger. | Cada Dante derrotado suma un punto; un disparo que no lo derrota todavía no completa ese objetivo. |
| Dante de goma | Tocar o arrastrar un muñeco articulado con la cara de Dante, usando dedito, guante o martillo de juguete. | Un toque válido o un arrastre terminado suma un punto. Mimos acomoda al muñeco y no suma puntos. |
| Mimos a los michis | Acariciar gatitos en un jardín tranquilo; se ponen contentos, cierran los ojos y aparecen corazones. | Cada caricia válida suma un mimo. No hay reloj ni forma de perder. |

Los objetivos cómicos de los primeros tres juegos siguen siendo Dante con cualquiera de los dos perfiles seleccionados. Los Dantes de los mapas no atacan al jugador. En los gatitos, cada perfil usa su propia mano y las mismas caricias suaves.

### Habilidades de cada perfil

| Habilidad | Dante | Ella |
| --- | --- | --- |
| Saltos en los mapas | Doble salto: hasta dos saltos antes de volver al suelo. | Salto simple. |
| Fuerza de los disparos | Normal, 1 punto de daño. | Doble, 2 puntos de daño. |
| Alcance para agarrar | Normal. | Un 25 % más de alcance. |
| Fuerza en Dante de goma | Normal. | Doble impulso de golpe, dentro de los límites físicos del muñeco. |

La fuerza extra no multiplica los puntos. Ambas opciones presentan Coca y Nix como bebidas que les gustan.

### Niveles y mapas

La meta de cada nivel es **10 × el número de nivel**: 10, 20, 30, 40… Al completarla, el juego pasa automáticamente al siguiente nivel. El contador del nivel vuelve a cero y el puntaje acumulado continúa.

Los dos juegos de mapas usan esta progresión:

| Niveles | Tamaño de la cuadrícula |
| --- | --- |
| 1, 2 y 3 | 4 × 4 |
| 4 y 5 | 5 × 5 |
| 6 en adelante | 6 × 6 |

Son cuadrículas de sectores del escenario, no medidas en metros. La disposición se genera al preparar cada nivel. Dante de goma comparte las metas de puntos, pero conserva su cuarto de juego. Mimos a los michis tiene su propio jardín: empieza con tres gatitos, pasa a cuatro desde el nivel 4 y a cinco desde el nivel 6. Los jardines alternan colores y orden de los gatitos.

## Controles

En computadora, los mapas usan **WASD o flechas** para moverse, **mouse** para mirar, **clic** para actuar y **Espacio** para saltar. Con Dante, una segunda pulsación de Espacio permite el doble salto. **Esc** libera el mouse y pausa la partida.

Si el navegador no permite capturar el mouse, se puede **arrastrar con el mouse para mirar**, hacer clic o pulsar **F** para actuar, y seguir usando WASD o las flechas para caminar. El juego muestra esta alternativa cuando hace falta.

En celular aparecen joystick, zona para mirar arrastrando el dedo y botones de acción y salto. La mano o la pistola corresponden al perfil seleccionado.

En Dante de goma se puede tocar o arrastrar cualquier parte del muñeco. Las herramientas están al costado. Con el lienzo enfocado, **Enter o Espacio** dan un toque y **M** activa Mimos. También hay controles de pausa, reinicio y sonido en la interfaz.

En Mimos a los michis se mantiene el mouse o el dedo apoyado y se desliza sobre un gatito. También se puede tocar para una caricia breve. Con teclado, las **flechas** eligen el gato y **Enter** lo acaricia.

## Música y efectos

El sitio usa **efectos sintetizados y música chiptune original, sin voces grabadas**. Los efectos acompañan las acciones y la música tiene una variación de 16 compases para la portada y para cada juego; la de los gatitos es más lenta y tranquila.

- **Música** tiene su propio botón en el header y dentro de los juegos, disponible también al expandirlos.
- **Efectos** controla sólo los sonidos de las acciones. Se puede dejar la música apagada y seguir escuchando tiros arcade, agarres o ronroneos.
- Ambas preferencias se recuerdan en el navegador. El sonido empieza después de una interacción, como elegir personaje o tocar A jugar; no se intenta reproducir música al cargar la página.
- La música se corta al pausar una partida, abrir el selector de personaje o esconder la pestaña. Al continuar se usa un solo acompañamiento, sin capas superpuestas.

Las decisiones de composición y la API están en `docs/Musica.md`; los efectos están documentados en `docs/Sonido.md`.

## Récords y WhatsApp

Los récords se guardan mediante `localStorage`, separados por **perfil y juego**: hay un resultado independiente para cada una de las ocho combinaciones. Se conserva el mejor puntaje acumulado y su nivel, no una copia completa de la partida ni la posición de los personajes.

Los datos pertenecen a ese navegador y a esa dirección del sitio. No se sincronizan entre dispositivos; borrar los datos del sitio puede eliminar los récords. Si el navegador no permite guardar, el juego sigue funcionando y conserva el resultado en memoria durante esa sesión.

El botón de compartir abre WhatsApp con un mensaje preparado. **La persona elige el chat, revisa y envía el mensaje manualmente.** El sitio no envía mensajes por su cuenta y no publica ningún número de teléfono en su código.

## Abrir el proyecto en una computadora

Se necesita **Python 3**. Para usar el comando de npm también hacen falta Node.js y npm. No hay paquetes que instalar ni una compilación previa: no hace falta ejecutar `npm install`.

Abrir una terminal dentro de la carpeta que contiene `package.json` y ejecutar:

```bash
npm run dev
```

Después abrir [http://127.0.0.1:3000](http://127.0.0.1:3000) en el navegador. El comando usa `python3 scripts/serve.py`. Si la instalación de Windows reconoce Python mediante `py`, se puede iniciar directamente así:

```bash
py -3 scripts/serve.py
```

Para elegir otro puerto:

```bash
npm run dev -- --port 3001
```

No abrir `index.html` con doble clic ni mediante una dirección `file://`: los módulos JavaScript y la carga de recursos necesitan que el proyecto se sirva por HTTP.

Como comprobación de sintaxis, con Node.js instalado:

```bash
npm run check
```

Ese comando revisa que los módulos puedan interpretarse; no sustituye una prueba de juego en el navegador.

## Publicar en GitHub Pages

1. Crear el repositorio de GitHub y subir **el contenido de esta carpeta** a la raíz de la rama `main`. `index.html`, `app.js`, `styles.css`, `assets`, `js`, `vendor` y `.nojekyll` deben conservar sus nombres y ubicaciones.
2. En el repositorio, abrir **Settings → Pages**.
3. En **Build and deployment → Source**, elegir **Deploy from a branch**.
4. Elegir la rama **main** y la carpeta **/(root)**, y guardar.
5. Esperar a que GitHub termine la publicación y usar la dirección que muestra Pages.

El sitio utiliza rutas relativas, por lo que puede funcionar bajo la subcarpeta de un repositorio, por ejemplo `https://USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`. Esa dirección es un ejemplo de formato, no un enlace ya publicado.

La galería incluye fotos personales seleccionadas; al publicar, el sitio y esas fotos serán accesibles públicamente. No se incluye el archivo completo de referencias fotográficas en este proyecto.

Referencia oficial: [Configurar la fuente de publicación de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Dónde editar cada cosa

| Archivo o carpeta | Contenido |
| --- | --- |
| `index.html` | Inicio, galería, carta, tarjetas de juegos y estructura de la interfaz. |
| `styles.css` | Colores, tipografía, distribución y adaptación a celular. |
| `app.js` | Navegación, selector de perfil, interfaz y conexión con los juegos. |
| `js/arena.js` | Los dos juegos en primera persona: agarrar y disparar. |
| `js/buddy.js` | Muñeco articulado, herramientas, mimos y física de los golpes. |
| `js/cats.js` | Jardín de gatitos, caricias, corazones y progresión de mimos. |
| `js/software-renderer.js` | Dibujo de compatibilidad para los mapas cuando no hay WebGL. |
| `js/progress.js` | Récords, metas por nivel, tamaños de mapa y enlace de WhatsApp. |
| `js/music.js` | Composición y reproducción de las cinco variaciones musicales. |
| `js/sound-effects.js` | Efectos de sonido sintetizados de los juegos. |
| `assets/` | Sprites, ilustración y fotos seleccionadas para la galería. |
| `assets/atlas.json` | Coordenadas y puntos de apoyo de los sprites. |
| `docs/Musica.md` y `docs/Sonido.md` | Música, efectos y detalles para ajustar el audio. |
| `vendor/` | Copia local de Three.js y su licencia. |
| `scripts/serve.py` | Servidor local para desarrollo. |

### Sprites y atlas

Las coordenadas del atlas están expresadas en píxeles de la imagen original, con el origen arriba a la izquierda. Cada `frame` indica `x`, `y`, `w` y `h`; el `pivot` define el punto de apoyo normalizado dentro de ese recorte.

- La hoja `caras` es una cuadrícula de **3 × 2**, con celdas de **512 × 512**. Orden: distraído, mirando, sorprendido, gritando, mareado y sonriendo.
- Las poses de `personajes` y otras hojas tienen rectángulos de tamaños diferentes. Usar sus coordenadas del atlas, especialmente para el cuerpo caído: no dividir todas las hojas en celdas iguales.
- La hoja `eliminado` contiene una cara y un cuerpo, con recortes independientes. El muñeco de goma toma solamente la cara; sus coordenadas ajustadas están también en `BONK_FACE_FRAME`, dentro de `js/buddy.js`.
- Conservar la transparencia y el filtrado de vecino más cercano al renderizar los sprites. Mantener sus proporciones evita caras ensanchadas o cuerpos estirados.

Si se reemplaza una hoja por otra distribución, actualizar el atlas y cualquier recorte directo que la use. La ilustración de la pareja con el pancho es una imagen de la página, no una hoja de animación.

