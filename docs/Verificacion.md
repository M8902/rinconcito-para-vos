# Verificación de esta versión

Fecha de revisión: 19 de diciembre de 2026, Uruguay.

## Mapas ampliados y ambientación nocturna

Los apartados siguientes registran cada ampliación; esta sección describe la configuración más reciente.

| Juego | Inicio, niveles 1–3 | Niveles 4–5 | Nivel 6 en adelante |
| --- | --- | --- | --- |
| Arenas de agarrar y disparar | 8 × 8 sectores | 10 × 10 sectores | 12 × 12 sectores |
| Paseo de gatos | 43 × 43 casillas | 53 × 53 casillas | 63 × 63 casillas |
| Plataformero | 5 tramos, 3.640 px | 7 tramos, 5.000 px | 9 tramos, 6.360 px |

- La arena del muñeco tiene un 22 % más de extensión en cada eje lógico, aproximadamente un 49 % más de superficie para jugar, con las coordenadas de puntero adaptadas. Sus cuatro ambientes recibieron paredes, ventanas, suelos, muebles, vegetación o máquinas recreativas con más detalle. La escena de cuidados faciales mantiene sus blancos y su acercamiento a la nariz, dentro de un ambiente nocturno de azulejos, espejo, luces cálidas y estanterías.
- Una nueva hoja de arte original de 1774 × 887 píxeles contiene ocho objetos con transparencia: árbol iluminado, farol, banco, flores, café, arco, caja y cipreses. Los seis juegos comparten ese arte mediante `world-props.js`; las manos, caras y gatos personalizados se conservan.
- El sitio y los controles usan azul profundo, vino y verde bosque, con texto claro y acentos ámbar. Se revisaron los contrastes del botón para saltar la espera y el enlace para saltar al contenido; los botones táctiles y sus rótulos mantienen su tamaño.
- Gatos: veinticuatro mapas ampliados, con ambos perfiles y niveles 1, 4, 6 y 1000, mantuvieron accesibles todos los gatos y ovillos. Los límites son 3.969 casillas, 144 manzanas y trece gatos; dos gatos aparecen cerca del inicio. Se conservaron las reglas de ocho cuidados y extensión a dieciséis, inventario, pausa, retorno y puntos sobrantes. Pulsaciones de 300 ms entre cuadros siguen moviendo al personaje sin duplicar tiempo.
- Plataformero: veinticuatro recorridos completos con acompañante pasaron sin caídas ni bloqueos. Doscientos cuarenta saltos verificaron que los balcones nuevos se pueden alcanzar con salto normal. Se conservan hasta 72 corazones, nueve muros, nueve cajas y 64 plataformas, además del intercambio, las habilidades, la pausa y la entrada con cuadros lentos.
- Muñeco: se verificaron el puntero convertido al espacio ampliado, catorce articulaciones dentro de límites, los cuatro ambientes, herramientas, combos, desbloqueos, cancelación, pausa y limpieza en escritorio, móvil estrecho y horizontal bajo.
- Spa: la rutina completa y las pausas siguen pasando, con cinco tamaños de pantalla y cuadros de uno y un segundo y medio. La nariz queda dentro del área interactiva y los nuevos adornos no afectan las coordenadas de extracción.
- Arenas: setenta y dos mapas ampliados mantuvieron conectadas y libres 1.524 posiciones de jugadores, personajes y suministros. Las escaleras en cuatro orientaciones y las tres terrazas son transitables con salto simple. Se conservaron las pruebas de disparos, resistencia, doble salto y alcance. Treinta y seis casos del renderizador Canvas cubrieron tres tamaños, cuatro orientaciones y tres inclinaciones de cámara, con el panorama nocturno y la transparencia de los adornos. Los máximos observados fueron 369 obstáculos y 964 objetos de escena.

### Revisión visual de la ambientación nocturna

- Se verificaron en el sitio publicado la portada, la carta completa, las cuatro fotos cargadas sin leyendas y una foto ampliada sin pie. Los fondos oscuros, las luces y los nuevos adornos se vieron en el plataformero, el barrio, el encuentro con un gato, el cuarto del muñeco, el cuarto de cuidados y la arena de agarre.
- El plataformero empezó con Ella, recogió un corazón y cambió a Dante mediante E sin perderlo. En la vista de 320 × 720, se repitió con el botón Cambiar y una pulsación sostenida de movimiento: la partida continuó y sumó un corazón, sin volver al selector. Los controles quedaron dentro de un escenario de 263 × 440, con botones de 46 o 60 px de ancho y 50 px de alto.
- La vista horizontal de 844 × 390 dejó 822 × 314 de juego, con ambos personajes y los controles visibles. El navegador de revisión rechazó la pantalla completa nativa y se comprobó su alternativa ampliada y el aviso; estas vistas no sustituyen una prueba en un teléfono físico.
- El paseo abrió un encuentro con un gato y sumó un mimo; se revisaron el barrio de siete gatos y sus controles en 320 px. El muñeco sumó un punto por arrastre y lanzamiento en el cuarto ampliado. En 320 px, el inventario permitió alcanzar Ordenar y mantuvo el escenario dentro del área de 304 × 567.
- En cuidados faciales, se completaron los dos granitos con teclado y botón sostenido, sumando dos puntos y pasando a Aplicá la mascarilla. La preferencia anterior era Dante y el juego mantuvo correctamente las manos de Ella, sin reiniciarse al usar el botón.
- La revisión de las arenas detectó una demora grave del navegador al dibujar la escena con muchos objetos. Se sustituyó la cadena de recortes por cada cara de pared por una máscara compuesta en un lienzo reutilizable, limitado al tamaño visible; los sprites muy cercanos se recortan antes de ampliarlos. La introducción y la pausa dejan de redibujar la escena continuamente. Siete comprobaciones de píxeles reales con Canvas verificaron unión de paredes superpuestas, huecos transparentes, opacidad, reutilización de la máscara, orden de profundidad y objetos cercanos al plano de cámara; no se apilaron recortes en esos casos.

## Plataformero con los dos personajes, carta y fotos

- Dante y Ella recorren el mapa juntos. El acompañante repite una trayectoria acotada del líder, incluidos los saltos. E, el botón Cambiar y el botón del personaje en el encabezado intercambian sus lugares; X usa el poder del líder. No se reinicia la partida.
- Las pruebas del motor cubren ambos personajes iniciales en áreas de 640 × 430, 263 × 567 y 822 × 314. Cambiar conserva la posición física, la velocidad, los saltos consumidos, la recarga de fuerza, los corazones y el punto de control. Se verificaron teclado, controles simultáneos y un solo intercambio por gesto táctil, sin un segundo cambio provocado por el clic sintetizado.
- Veinticuatro recorridos completos del acompañante, en niveles 1, 4, 6 y 1000 y tres semillas por combinación, llegaron al final sin caídas. El acompañante no recoge objetos ni modifica obstáculos y no se incrusta en muros o cajas. El máximo observado fue de setenta muestras de recorrido y una separación de 88,96 píxeles.
- Se corrigieron dos errores detectados durante esa revisión: un salto que se perdía al cambiar de personaje al mismo tiempo, y una copia de la distancia de un punto viejo del recorrido que podía dejar al acompañante atrás cerca de las cajas.
- Cuatro pruebas adicionales de tiempo, combinando ambos personajes con teclado y puntero, conservaron una pulsación de movimiento de 300 ms sin cuadros intermedios. Los cuadros atrasados no repiten el avance y un toque de salto de 100 ms produce un solo salto. Los cambios de entrada procesan el intervalo transcurrido antes de soltar el control.
- Setenta y dos escenarios del controlador de la página, con fábricas simuladas, conservan el selector inicial y los récords. El nombre, el avatar y la ayuda muestran el líder actual. El récord sigue asociado al personaje con el que empezó la partida; alternar no lo duplica ni lo transfiere. WhatsApp describe la partida como «Jugando con Dante y Ella».
- La prueba real con los controles de pantalla detectó que un clic podía confundirse con una elección del selector, porque el contenedor del juego también anuncia su perfil actual. La selección ahora sólo escucha botones del modal. Se agregaron casos que conservan la partida tras un clic después del intercambio, además de los juegos que fuerzan Ella con una preferencia anterior distinta.
- La carta contiene el texto suministrado por Dante, incluido «>3<», y está disponible desde la navegación. La foto principal y las cuatro fotos de la galería conservan sus imágenes y textos alternativos, sin leyendas visibles debajo ni en la vista ampliada.

### Comprobación en el sitio publicado

- Se inició con Dante, se avanzó con Ella siguiéndolo, se cambió a Ella mediante E y se rompió el primer muro usando X. Al volver a Dante se conservaron los tres puntos; su doble salto mostró cero de dos saltos disponibles y la reacción de impulso extra.
- Escape dejó la partida pausada. El botón del encabezado cambió el líder sin cerrar la pausa ni perder los puntos. El enlace de WhatsApp mostró tres puntos, nivel uno y «Jugando con Dante y Ella»; no se enviaron mensajes.
- La carta mostró el texto completo y «>3<». Las cuatro fotografías aparecen sin leyendas y la fotografía del pancho se abrió con su descripción alternativa, sin texto visible debajo.

## Sacale los puntos negros

- Nuevo juego con siete pasos: dos granitos de la cara, pintura de la mascarilla en la nariz, ventilación, salto de diez minutos, despegado, tres puntos con herramienta y tres con dedos. Cada rutina completa suma diez puntos y el total se conserva entre rutinas y niveles.
- Modelo ejecutado durante cien rutinas: mil puntos exactos, metas de 10 × nivel, sobrantes correctos, orden de etapas y acciones fuera de etapa sin efecto. Los eventos se consumen y los blancos mantienen un tamaño acotado.
- Flujo de aplicación: 62 escenarios con las fábricas de juego simuladas. Este juego usa Ella, no abre el selector, conserva el perfil elegido para los demás juegos y guarda y comparte el récord de Ella.
- Audio: ocho efectos sintetizados, con desbloqueo por gesto, límites de repetición, cancelación al silenciar y limpieza al cerrar. Siete escenas musicales completas de dieciséis compases, con un máximo observado de doce voces simultáneas.
- Controlador con DOM y Canvas simulados: rutina completa mediante gestos, botones y teclado; pausa durante presión, ventilación y cierre de ronda; botón de salto de diez minutos, arrastre largo con pocos eventos, reinicio y destrucción. Se cubrieron cinco tamaños, de 264 × 390 a 1363 × 850, sin coordenadas no finitas.
- Se corrigió la pérdida de tiempo en navegadores con cuadros espaciados: el controlador conserva hasta 1500 ms reales por cuadro y consume eventos entre subpasos. Casos de 1000 y 1500 ms verifican que una presión termina un único granito, la ventilación dura 1,8 segundos y la siguiente rutina espera 2,2 segundos. La pausa sigue congelando ambos tiempos.
- Geometría del retrato: los dos granitos caen en piel de las mejillas. La vista acerca la nariz, mantiene las manos de Ella y reserva botones de 44 × 44 px. Ocho poros propios de la mascarilla desaparecen durante el pelado y quedan visibles sobre la tira retirada.

### Prueba en el sitio publicado

- Se completó la rutina entera en el navegador: dos granitos, pintura de la mascarilla con tres arrastres, ventilación, botón de salto de diez minutos, despegado con un arrastre, tres extracciones con herramienta y tres con dedos. El total final fue de diez puntos.
- La siguiente rutina comenzó automáticamente en nivel 2, con meta de veinte puntos y diez puntos totales conservados. Escape dejó la partida pausada. El enlace de WhatsApp incluyó el juego, diez puntos, nivel 2 y Ella; se inspeccionó sin enviar mensajes.
- La corrección del tiempo se comprobó con presiones de teclado de 1,2 segundos: cada una terminó un único granito. Se probaron también la pintura y el pelado mediante arrastres reales, y la herramienta con presión durante un movimiento corto.
- En una vista de 320 × 720, el juego tuvo 263 px útiles de ancho, botones numerados de 44 × 44 y botón de acción de 48 px de alto, sin recortar la bandeja. En 844 × 390, la vista ampliada dejó 822 × 314 de área de juego y acción de 46 px, también sin recorte.
- El navegador de esta revisión rechazó la pantalla completa nativa y se comprobó la alternativa ampliada con su aviso. La prueba nativa de la versión anterior se conserva abajo. Las vistas pequeñas no sustituyen una prueba en un teléfono físico.

Las comprobaciones de código usan DOM, Canvas o audio simulados donde se indica. La prueba visual e interacción anterior se hizo en el sitio publicado.

## Límites de mimos, poderes y plataformero 2D

- Cada gato admite ocho acciones exitosas de cuidado. Los bonus de puntaje no consumen acciones extra. Un ovillo permite ocho más; se consume una vez por gato, con mochila máxima de tres. La despedida de 1,2 segundos usa el tiempo del juego y se detiene al pausar. Volver manualmente conserva el límite usado y los gatos agotados descansan. Se comprobaron estas reglas con los dos módulos reales de gatos y DOM, Canvas y audio simulados.
- Plataformero 2D: 24 recorridos completos con la física real, para Dante y Ella, niveles 1, 4, 6 y 1000 y tres semillas por combinación. Ambos alcanzaron el portal con puntos suficientes. Dante cruzó muros con doble salto; Ella rompió muros y movió cajas pesadas. Se comprobó una caída recuperada desde una bandera, sin impedir terminar.
- Colisiones del plataformero con pasos de 50 ms: los personajes no atraviesan muros al correr; cada muro roto sólo da un premio; Dante no mueve las cajas pesadas y Ella sí. Una caída mantiene los corazones recogidos. El nivel 1000 conserva límites de 35 corazones, cinco muros y cinco cajas.
- Módulo completo del plataformero con DOM y Canvas simulados: ambos perfiles en 640 × 430, 304 × 567 y 820 × 290. Se verificaron teclado, multitáctil simultáneo, cancelación de puntero, pérdida de foco, pausa, reinicio, rotura con puntos, transición de portal detenida al pausar, sobrantes y destrucción del bucle de animación. Mantener Espacio o flecha arriba no desplaza la página ni repite saltos.
- Arena: el primer blanco del nivel 1 tiene dos puntos de resistencia. Dante necesita dos tiros y Ella uno; con tres de resistencia necesitan tres y dos respectivamente. Las paredes bloquean los disparos de ambos. La trayectoria probada alcanza 2,066 unidades con doble salto frente a 1,076 con salto simple. El alcance extra de Ella permite agarrar desde 2,6 unidades, fuera del alcance de Dante.
- Flujo de selección ampliado al quinto juego: 58 escenarios con fábricas simuladas. La portada no abre el selector; cada juego con dos personajes lo pide al empezar, y Mano larga simulator sigue forzando Ella.
- El nuevo arreglo musical del plataformero se incluyó en los seis ciclos completos de 16 compases del test del programador: un contexto, máximo observado de 12 voces, pausa, silencio, cambios de escena y limpieza.

### Referencia para pantalla completa

La integración usa la API de pantalla completa sobre la zona del juego y escucha sus cambios para sincronizar la distribución y la salida con Escape. Referencias: [requestFullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen) y [exitFullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Document/exitFullscreen). Cuando el navegador no permite esa API, se comunica la limitación y se ofrece la vista ampliada dentro de la página.

El controlador se probó con un documento y promesas simuladas: la solicitud ocurre en el gesto original; entrada, salida con botón, Escape, variante WebKit, falta de API, rechazo, navegación durante una solicitud pendiente, fallo de salida seguido de Escape y destrucción. Se corrigieron un callback tardío después de destruir y la pérdida de la notificación de Escape tras un fallo de salida.

### Prueba de esta ampliación en el sitio publicado

- En el navegador, el juego entró en pantalla completa nativa: `#game-view` coincidió con `:fullscreen`, ocultó la navegación y ocupó toda el área. Escape quitó la pantalla completa y dejó la partida en pausa con el puntaje conservado. También se agregó F como acceso directo desde el juego, para usarlo cuando la arena captura el mouse.
- Al probar F en la arena se detectó que el atajo anterior del motor también disparaba. El control de pantalla completa ahora intercepta F antes de llegar al motor, de modo que no ejecuta la acción del juego ni consume munición.
- Ella rompió el primer muro con E y sumó los puntos de la rotura. Con Dante, el segundo salto activó el impulso, dejó el contador en cero de dos saltos y mostró el mensaje correspondiente.
- El primer gatito volvió automáticamente al mapa al llegar a ocho mimos, manteniendo los ocho puntos. Se recogió un ovillo en el barrio y se usó en otro encuentro: el contador pasó a dieciséis, permitió superar ocho y volvió automáticamente al terminar. La mochila pasó de uno a cero y se conservaron treinta puntos totales, incluidos los bonus.
- A 320 × 720 se revisaron los controles del plataformero y la nueva franja de mimos. El botón del ovillo mide 44 px de alto y el contador cabe sin desbordar. Esta revisión de tamaños se hizo en navegador, no en un teléfono físico.

## Revisión de la ampliación en el sitio publicado

- La portada muestra «Con amor para vos», la frase de bienvenida aprobada y «De Dante, con cariño», sin abrir el selector de personajes.
- Acaricia al gatito: al tocar un gato en el mapa, el personaje se acerca y abre el encuentro individual. Caricia, cepillo, pelotita y premio reaccionan y puntúan. Se alcanzaron 24 puntos, nivel 2 y 14 de 20 en el nivel actual; pausa, continuación y vuelta al barrio conservaron ese resultado y generaron otra cuadra.
- La escena de cuidados muestra la hoja de manos de Ella. Desquitate con el novio mostró la hoja distinta de Dante.
- Muñeco: lanzamiento con mouse, guante por teclado, combo ×2, desbloqueo de pelota a cinco puntos y de martillo a diez. Se observó el paso a nivel 2 con un punto sobrante y la pelota física.
- Mano larga simulator inicia directamente como Ella aunque el perfil guardado sea Dante; no abre el selector, oculta el cambio de personaje y muestra la mano de Ella y el escenario ampliado.
- El enlace de WhatsApp incluye los nombres nuevos y el récord del perfil correcto. Sólo se inspeccionó el enlace; no se enviaron mensajes.
- Revisión de los juegos ampliados en ventanas de 320 × 720 y 844 × 390: el paseo, el encuentro individual y el muñeco caben en el área expandida. A 320 px, los cuidados ocupan 304 px de ancho, los botones de herramientas tienen 55 px y el regreso al paseo conserva 44 px de alto. Una caricia por puntero sumó un punto. El inventario del muñeco se desplaza verticalmente y permite alcanzar «Ordenar»; al cambiar a horizontal, el escenario se reajusta y conserva la partida.

## Interacción en navegador de la versión anterior

- Portada, selección de personaje, navegación y carga de los sprites finales.
- Desquitate con el novio: arrastre con mouse, acciones de teclado, pausa y paso de 10 puntos al nivel 2 con meta de 20.
- Acaricia al gatito: caricia mediante arrastre, ojos cerrados y corazones; paso de 10 mimos al nivel 2 con meta de 20; mano de Ella distinta de la de Dante.
- Récords independientes al cambiar de personaje y conservación tras recargar.
- Enlace de WhatsApp con juego, puntaje, nivel y perfil correctos. La prueba leyó el enlace; no envió mensajes.
- Música y efectos con controles independientes; el indicador de música pasa de activo a pausado al pausar la partida.
- Diseño revisado en escritorio y en ventanas de 320 × 720, 390 × 844 y 844 × 390. En el juego expandido a 320 px, los seis botones de control entran y mantienen 44 px de alto.
- Arena: carga del escenario y sprites, consumo de munición al disparar y pausa con Escape, usando el renderer de compatibilidad.

## Comprobaciones de código

- Sintaxis de todos los módulos mediante `npm run check`.
- Progresión: 6 × 6 hasta el nivel 3, 7 × 7 desde el 4, 8 × 8 desde el 6; metas de 10 × nivel.
- Flujo de personaje: 46 escenarios con el código real de la aplicación y fábricas de juego simuladas. La portada no abre el selector; aparece al iniciar los juegos con dos personajes. Mano larga simulator fuerza Ella al jugar, guardar y compartir. Se verificaron cancelación, pausa, navegación y descarte de cargas antiguas.
- Mapas: 72 distribuciones distintas generadas con las funciones reales; 1.092 posiciones de jugador, objetivos y suministros conectadas y sin colisión. Ella sube los escalones de 0.55 en cuatro orientaciones y las terrazas de 0.75, 1.5 y 2.25 con salto simple.
- Manos: los ocho recortes corresponden al atlas y a hojas distintas por perfil. Se comprobó el reintento de carga y el error explícito después de dos fallos, sin dibujos genéricos de respaldo.
- Registros separados por juego y perfil; una partida menor no reemplaza el mejor resultado.
- Disparos con Three.js real y un blanco quieto: Dante elimina un objetivo de HP 3 con tres impactos; Ella, con dos. La eliminación suma exactamente un punto. Una pared bloquea ambos casos y no duplica puntos al volver a disparar sobre el lugar vacío.
- Simulación de planificación musical de los cinco arreglos: un contexto y un programador, límite de voces, pausa, silencio, cambios de escena y limpieza.
- Efectos: duraciones finitas, límites de repetición, pausa, silencio y liberación de nodos.

## Ampliación de los juegos

- Paseo de gatitos: código real ejecutado con una escena de cuidados simulada para controlar callbacks y cargas pendientes. Todos los gatos resultaron alcanzables desde el inicio en diez mapas generados. Se comprobó la acumulación de 61 puntos como nivel 4 y un punto sobrante, la vuelta al mapa y la regeneración después de subir nivel. Las actualizaciones repetidas y los callbacks viejos no duplican puntos. Pausa durante la carga, reinicio y destrucción descartan la escena que llega tarde.
- Cuidados: cuatro herramientas y cuatro encargos aptos para un único gato. La pelotita y el premio sólo dan puntos cuando el gato los alcanza. Pasaron 75 acciones de pedidos con conservación del total y del sobrante; pausa, cancelación de puntero, teclado enfocado, retorno y limpieza. Los sprites se mantienen en el área jugable a 320 × 390, 850 × 500 y 640 × 300.
- Muñeco: catorce articulaciones finitas y dentro de límites en cuatro escenarios, con pruebas a 600 × 430, 210 × 390 y 220 × 230. Guante y martillo producen fuerzas distintas; pelota, resorte, imán y confeti tienen comportamientos propios. Se comprobó el arranque detenido, pausa de física y mechas, cancelación sin puntos, foco del teclado, desbloqueos persistentes y sobrantes entre niveles. Límites de ocho juguetes, dos resortes, 150 partículas y nueve efectos visuales.
- Nueve sonidos nuevos: se verificaron 25 fuentes de audio con inicio y fin finitos, límites de repetición y liberación al silenciar o cerrar.

Las pruebas anteriores usan DOM, canvas y audio simulados donde se indica. No equivalen a una prueba táctil en un teléfono físico.

## Alcance de la revisión

El navegador de revisión no tiene WebGL habilitado, por lo que el aspecto visual de la arena se comprobó con Canvas 2D. La ruta WebGL comparte la escena y la simulación, pero no se ejecutó visualmente en ese navegador. Las ventanas pequeñas comprueban distribución; no sustituyen una prueba táctil en un teléfono físico. El audio se validó mediante planificación y controles del sitio; no se realizó una evaluación auditiva del balance final en parlantes o auriculares.
