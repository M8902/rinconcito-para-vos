# Con amor para vos

De Dante, con cariño. Un sitio con nuestra carta, fotos y seis minijuegos personalizados, con escenarios de noche, sprites pixel art y controles para computadora y celular.

**Sitio:** https://m8902.github.io/rinconcito-para-vos/

## Juegos

| Juego | Qué se hace |
| --- | --- |
| Mano larga simulator | Ella busca a Dante, salta por el mapa y lo agarra del jean. |
| Caga a tiros al novio | Encontrar a los Dantes que se esconden y recoger munición. Nunca atacan al jugador. |
| Desquitate con el novio | Agarrar, lanzar y hacer rebotar un muñeco, con herramientas, burbujas, seis ambientes seleccionables y desafíos. |
| Acaricia al gatito | Pasear por un barrio generado, encontrar gatos y cuidarlos. Un ovillo permite ocho mimos extra; el diario añade encargos, nombres y nuevos barrios. |
| Aventura de a dos | Recorrer el mapa juntos: un personaje lidera y el otro lo sigue. Dante tiene doble salto; Ella puede romper muros y mover cajas. Hay resortes, postales y un álbum por nivel. |
| Spa | Una historia de cinco capítulos, extracciones, mascarilla, skincare, maquillaje, tinte uniforme y tocador libre al terminar. |

Los niveles continúan sin final, con metas de 10, 20, 30 puntos y así sucesivamente. Las arenas empiezan en 8 × 8 sectores, crecen a 10 × 10 al llegar al nivel 4 y a 12 × 12 al llegar al 6. El barrio y el plataformero también se amplían en esos niveles; a partir de ahí mantienen límites de tamaño y generan nuevos recorridos.

## Controles

- Arenas: WASD para caminar, mouse para apuntar, clic para actuar y Espacio para saltar. M amplía el minimapa; Q coloca una Coca. Los paseos opcionales marcan lugares del barrio.
- Aventura de a dos: A/D o flechas para caminar, Espacio para saltar, **E para cambiar quién va adelante** y **X para usar el poder**. El cambio conserva la partida. En celular hay un botón Cambiar.
- Los demás juegos muestran sus herramientas y botones dentro del escenario.
- F solicita pantalla completa del juego; Escape pausa. Si el navegador rechaza la pantalla completa, se ofrece una vista ampliada con un aviso.

Los récords se guardan en el navegador. El botón de WhatsApp prepara el mensaje del récord y permite elegir el chat; el sitio no envía mensajes automáticamente.

## Abrir y editar el proyecto

Es un sitio estático: no necesita servidor de cuentas ni una base de datos. Para probarlo localmente, desde esta carpeta:

```sh
npm run dev
```

Ese comando requiere Python 3. También se puede usar `python3 -m http.server 8000` y abrir `http://localhost:8000`. Las importaciones de JavaScript necesitan un servidor HTTP; abrir `index.html` directamente como archivo no es suficiente.

- `index.html`: portada, carta, fotos y estructura de la página.
- `styles.css` y `night.css`: distribución y estética nocturna.
- `app.js`: navegación, selector, puntajes y apertura de los juegos.
- `js/`: motores de los juegos, progresión, audio y pantalla completa.
- `assets/`: fotografías, personajes, manos y objetos de los escenarios.
- `docs/Verificacion.md`: comprobaciones y límites de las revisiones realizadas.

`npm run check` comprueba la sintaxis de los módulos. `npm run test:games` ejecuta las pruebas de reglas de juego, animaciones, rutas, desafíos y progresión. No sustituye una prueba visual en navegador. GitHub Pages publica los archivos estáticos de la rama principal.
