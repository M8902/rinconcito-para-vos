# Verificación de esta versión

Fecha de revisión: 18 de diciembre de 2026, Uruguay.

## Interacción en navegador

- Portada, selección de personaje, navegación y carga de los sprites finales.
- Dante de goma: arrastre con mouse, acciones de teclado, pausa y paso de 10 puntos al nivel 2 con meta de 20.
- Mimos a los michis: caricia mediante arrastre, ojos cerrados y corazones; paso de 10 mimos al nivel 2 con meta de 20; mano de Ella distinta de la de Dante.
- Récords independientes al cambiar de personaje y conservación tras recargar.
- Enlace de WhatsApp con juego, puntaje, nivel y perfil correctos. La prueba leyó el enlace; no envió mensajes.
- Música y efectos con controles independientes; el indicador de música pasa de activo a pausado al pausar la partida.
- Diseño revisado en escritorio y en ventanas de 320 × 720, 390 × 844 y 844 × 390. En el juego expandido a 320 px, los seis botones de control entran y mantienen 44 px de alto.
- Arena: carga del escenario y sprites, consumo de munición al disparar y pausa con Escape, usando el renderer de compatibilidad.

## Comprobaciones de código

- Sintaxis de todos los módulos mediante `npm run check`.
- Progresión: 4 × 4 hasta el nivel 3, 5 × 5 desde el 4, 6 × 6 desde el 6; metas de 10 × nivel.
- Registros separados por juego y perfil; una partida menor no reemplaza el mejor resultado.
- Disparos con Three.js real y un blanco quieto: Dante elimina un objetivo de HP 3 con tres impactos; Ella, con dos. La eliminación suma exactamente un punto. Una pared bloquea ambos casos y no duplica puntos al volver a disparar sobre el lugar vacío.
- Simulación de planificación musical de los cinco arreglos: un contexto y un programador, límite de voces, pausa, silencio, cambios de escena y limpieza.
- Efectos: duraciones finitas, límites de repetición, pausa, silencio y liberación de nodos.

## Alcance de la revisión

El navegador de revisión no tiene WebGL habilitado, por lo que el aspecto visual de la arena se comprobó con Canvas 2D. La ruta WebGL comparte la escena y la simulación, pero no se ejecutó visualmente en ese navegador. Las ventanas pequeñas comprueban distribución; no sustituyen una prueba táctil en un teléfono físico. El audio se validó mediante planificación y controles del sitio; no se realizó una evaluación auditiva del balance final en parlantes o auriculares.
