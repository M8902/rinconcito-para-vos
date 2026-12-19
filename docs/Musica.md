# Música de Con amor para vos

La música está compuesta para este sitio y se sintetiza directamente mediante Web Audio. No utiliza canciones conocidas, archivos de terceros, muestras descargadas ni voces. Comparte una pequeña familia de motivos para que los seis juegos se sientan parte del mismo regalo.

## Variaciones

Cada arreglo tiene **16 compases de 4 tiempos**, con una melodía escrita y variaciones de respuesta en su segunda mitad. No se limita a repetir dos o tres notas durante toda la partida.

| Escena | Nombre | Pulso | Carácter |
| --- | --- | --- | --- |
| Portada | Un lugarcito | 84 BPM | Melodía suave, acordes espaciados y bajo redondo. |
| Mano larga simulator | Pasitos y pavadas | 112 BPM | Pulso juguetón y notas cortitas de onda cuadrada filtrada. |
| Caga a tiros al novio | ¿Dónde se metió? | 120 BPM | Más movimiento, respuestas entre frases y percusión ligera. |
| Desquitate con el novio | Dante de resorte | 102 BPM | Notas saltarinas y un registro un poco más bajo. |
| Acaricia al gatito | Siesta entre mimos | 72 BPM | Más silencio entre notas, timbre suave y acordes largos. |
| Plataformero 2D | Un salto más | 116 BPM | Arreglo más agudo y con pulso para acompañar los saltos. |
| Sacale los puntos negros | Un mimo más | 76 BPM | Melodía propia de 16 compases, pausas amplias, onda triangular suave y acordes largos. |

Los arreglos usan melodía, bajo y acordes sencillos. La onda cuadrada de los juegos tiene menos volumen que las ondas suaves para evitar un sonido áspero. Un filtro pasa bajos atenúa los agudos; en el juego de gatos y en el spa se cierra un poco más. El spa tiene una melodía distinta, sin percusión, que deja espacio a los sonidos de la brocha y el ventilador. No hay golpes fuertes, gritos ni voces.

## Comportamiento

`js/music.js` mantiene un único contexto de audio musical para toda la página. Se crea de forma diferida, después de una interacción del usuario. Cargar o recorrer la página por código no lo crea por sí solo.

La música y los efectos se controlan por separado. El botón **Música** del header y el del juego modifican la misma preferencia, guardada como `rinconcito-music-muted-v1`. El botón **Efectos** conserva su propia preferencia y actúa sobre el motor del juego.

Al pausar, se corta el programador de notas, se desvanecen las voces en unos milisegundos y se suspende el contexto. Ocultar la pestaña hace lo mismo. Cambiar de escena detiene el arreglo anterior antes de comenzar el siguiente, sin dejar pistas superpuestas. Al continuar una partida, la música sigue con su variación correspondiente.

## API

```js
import { createMusic } from './js/music.js';

const music = createMusic({
  muted: false,
  onStateChange: state => { /* actualizar botones */ },
});

// Dentro de un clic u otro gesto real del usuario:
music.unlock();
music.play('cats'); // home, grab, shoot, buddy, cats, platform o spa

music.pause();
music.setMuted(true);
music.getState();
music.dispose();
```

`play()` y `setMuted()` nunca crean un AudioContext. El desbloqueo explícito conserva el requisito del primer gesto. La interfaz puede consultar `muted`, `unlocked`, `playing`, `supported`, `scene`, `bpm` y `bars` mediante `getState()`.

El programador mira sólo 160 ms hacia adelante, se actualiza cada 25 ms y descarta el tiempo atrasado si la página fue detenida. Esto evita reproducir una ráfaga de notas al volver. Hay un máximo de 32 voces, con desconexión de nodos al terminar cada nota; los arreglos actuales alcanzaron un máximo de 12 en la comprobación temporal.

## Ajustes

- `MUSIC_SCENES` define nombre, pulso, transposición y timbre de cada variación.
- `MELODY` contiene los 16 compases. Cada fila tiene ocho posiciones de corchea; `null` es silencio.
- `SPA_MELODY` contiene los 16 compases específicos del minijuego de puntos negros.
- `PROGRESSION` elige los acordes de cada compás.
- El volumen maestro está en la rampa de entrada de `sync()`. Su valor actual es 0,2, aplicado sobre ganancias individuales bajas.

Durante el desarrollo se recorrió un ciclo completo de cada escena con un contexto de audio simulado y se verificaron el requisito del gesto, la pausa, el silencio, los cambios rápidos de tema, la visibilidad y la limpieza. Esa comprobación verifica planificación y recursos; el balance final se puede escuchar con los controles del sitio.
