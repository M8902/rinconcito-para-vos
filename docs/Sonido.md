# Efectos de sonido

Los seis juegos usan efectos originales sintetizados con Web Audio. No hay voces grabadas, imitaciones habladas ni archivos de audio externos. La música se controla por separado.

## Carácter

Los efectos son breves y de volumen contenido, con tonos suaves de arcade. Los disparos son un «piu» de juguete; el agarre tiene un rebote elástico; los impactos del muñeco son golpes de dibujo animado. El juego de gatitos tiene una señal delicada por caricia y un ronroneo bajo, sin exigir rapidez.

| Evento | Sonido |
| --- | --- |
| `grab` | Rebote corto al agarrar a Dante |
| `miss` | Soplo suave cuando la mano no llega |
| `shoot` | Disparo arcade breve |
| `hit` | Pequeño impacto agudo |
| `defeat` | Tres notas descendentes de derrota cómica |
| `jump`, `doublejump` | Salto ascendente; el segundo es más agudo |
| `land` | Apoyo corto y grave al aterrizar |
| `pickup` | Tres notas ascendentes al recoger cualquier Coca o Nix |
| `ammo` | Dos clics ligeros al recoger munición |
| `alert` | Aviso ascendente al detectar a la jugadora o al jugador |
| `notice`, `sip` | Pistas suaves de un Dante escondido o tomando bebida |
| `empty` | Clic al intentar disparar sin munición |
| `level` | Fanfarria corta al pasar de nivel |
| `tap`, `glove`, `hammer` | Tres materiales distintos para las herramientas de «Desquitate con el novio» |
| `cuddle` | Acorde suave al darle mimos al muñeco |
| `pet` | Brillo y roce leve al acariciar un gato |
| `purr` | Ronroneo sintetizado de 1,1 segundos |
| `brush`, `toy`, `snack` | Roce de cepillo, cascabel y dos crujiditos suaves para las nuevas acciones con gatitos |
| `meow` | Miau breve sintetizado con tonos, sin grabaciones |
| `spring`, `ball` | Rebote de resorte y pelota de goma, con alturas y materiales distintos |
| `magnet` | Zumbido corto que asciende al atraer al muñeco |
| `confetti` | Pop de juguete con pequeñas campanitas |
| `combo` | Arpegio breve para una buena racha |

Las alertas de los Dantes se desplazan entre el canal izquierdo y el derecho según su posición respecto a la cámara. La distancia reduce su volumen. Esto ayuda a encontrarlos sin agregar indicadores debajo de la pantalla. Las tres bebidas tienen exactamente la misma señal positiva.

## Integración

```js
import { createEffects } from './sound-effects.js';

const effects = createEffects({ muted: false });
// Dentro del clic o toque que empieza la partida:
await effects.unlock();
effects.play('pet', { pan: 0.2, intensity: 1 });

// Al pausar, cortar los efectos; al continuar, restaurar la preferencia.
effects.setMuted(true);
// Al salir del juego:
effects.dispose();
```

`unlock()` devuelve una promesa de booleano y sólo crea o reanuda audio durante una interacción del usuario. `play()` devuelve si pudo reproducir el evento. Cambiar a silencio no crea audio; volver a activarlo requiere el gesto del botón o de continuar partida.

El motor permite hasta ocho efectos simultáneos, limita la repetición de las alertas y del ronroneo y libera los nodos al terminar cada sonido. Una compresión suave contiene las sumas de efectos. Al cerrar un juego se cierra también su contexto de efectos.

Los parámetros opcionales son `pan` (posición estéreo de −1 a 1), `intensity` (de 0 a 1,5) y `pitch` (de 0,6 a 1,8). Los valores se limitan antes de usarse. La música conserva su propio control de volumen y silencio.

## Sacale los puntos negros

`js/spa-audio.js` contiene una paleta propia para las siete etapas de la rutina. Los pops son pequeñas burbujas de arcade; no se usan sonidos realistas de extracción.

| Evento | Sonido |
| --- | --- |
| `pop` | Bloop breve al terminar un granito o punto negro. |
| `brush` | Roce liviano al aplicar la mascarilla. |
| `fan` | Dos soplos filtrados al ventilar. |
| `skip` | Seis tics que se aceleran y una campanita al saltar los diez minutos. |
| `peel` | Roce descendente al despegar la mascarilla seca. |
| `stage` | Dos notas suaves al completar una etapa. |
| `complete` | Cuatro campanitas al terminar la rutina. |
| `tap` | Clic suave al seleccionar. |

```js
import { createSpaAudio } from './spa-audio.js';
const effects = createSpaAudio({ muted: false });
await effects.unlock(); // Sólo en un clic o toque real.
effects.play('brush');
effects.setMuted(true); // También corta inmediatamente las voces al pausar.
effects.dispose();
```

La instancia del spa usa un único contexto de efectos y ningún temporizador. Cada sonido programa su final en el reloj de audio; los eventos repetidos tienen límites de frecuencia y se mantienen como máximo seis grupos sonoros activos. Un filtro atenúa los agudos y un compresor suave contiene la suma de efectos. Silenciar o salir libera también los sonidos programados para más adelante, incluido el pequeño reloj. Desactivar el silencio por sí solo no crea ni reanuda un contexto.
