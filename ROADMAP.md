# Hoja de ruta de Rebufo 3D

## Hecho

- **Repetición 3D completa** con datos de OpenF1 y panel de análisis (ritmo, posiciones, estrategia, telemetría, carrera).
- **Nivel visual 1: pista reconstruida con datos.**
  - El ancho de cada tramo sale de la dispersión real de los coches.
  - Los pianos y la grava se ponen donde los pilotos de verdad usan el borde.
  - La trazada de la vuelta rápida se pinta por aceleración: rojo frena, amarillo mantiene, verde acelera.
  - Muros, edificio de boxes y tribuna procedurales, cielo en degradado y torres de luz en las carreras nocturnas.
  - Calidad adaptativa: baja la resolución y luego las sombras si caen los cuadros por segundo.
- **Nivel visual 2: mapa real.**
  - Se descarga el entorno de OpenStreetMap vía Overpass (edificios con su altura, tribunas, agua y bosques con árboles instanciados).
  - El trazado de OSM se alinea con la pista de F1 por ICP de similitud: giro, escala y traslado.
  - Una textura satelital de Esri World Imagery hace de suelo.

- **Fase visual 1 del nivel máximo:** motor Three.js r170, postproceso (MSAA, bloom, ACES), cielo físico y reflejos, relieve real, coches detallados por equipo, partículas y modo Ultra.

## Pendiente: en vivo

Ver la sección "Hoja de ruta hacia el en vivo" del README: desplegar el relay, probarlo en una sesión real y llevar el análisis al modo en vivo.

## Futuro: nivel visual 3 (fotorrealista)

Objetivo: ver el circuito y su entorno con geometría y texturas reales en 3D, no solo la foto satelital plana. Hoy no se hace por costo, peso en el celular y licencias. Estas son las alternativas a evaluar, de menor a mayor esfuerzo:

| Opción | Qué da | Costo y requisitos | Notas |
|---|---|---|---|
| Relieve del terreno (AWS Terrain Tiles / Mapzen Terrarium) | Colinas y desniveles reales bajo el satélite | Gratis, sin clave | Es el paso más barato con más efecto en circuitos como Spa, Austin o Suzuka |
| OSM Buildings / techos con forma (`roof:shape`) | Edificios con techos inclinados y alturas más fieles | Gratis | Depende de lo mapeado en cada circuito |
| Mapbox (satélite de alta resolución + terreno) | Imagen más nítida y relieve | Token; capa gratis con límite mensual | Revisar términos para uso en WebGL propio |
| Cesium ion | Terreno mundial, edificios OSM 3D y, a través de Cesium, las 3D Tiles de Google | Cuenta gratis con cuota | Se integra en Three.js con `3d-tiles-renderer` |
| Google Photorealistic 3D Tiles (Map Tiles API) | Malla fotogramétrica del lugar real | API key con facturación (SKU Enterprise) y atribución obligatoria | El más vistoso y el más pesado; usar solo en calidad alta y fuera del celular |
| Modelos propios por circuito (glTF) | Tribunas, boxes y puentes icónicos a medida | Tiempo de modelado | Se pueden hacer solo para los circuitos favoritos |

Criterios para elegir:
1. Que no baje de 50 fps en un portátil común ni de 30 en el celular, con la calidad adaptativa activa.
2. Que se pueda apagar desde la capa **Mapa**.
3. Que respete la licencia y la atribución de cada proveedor.

El relieve con Terrarium ya está hecho. Lo siguiente del nivel 3 es Google Photorealistic 3D Tiles con `3d-tiles-renderer`, que ya es compatible con el motor actual (r170).

## Futuro: detalles de pista inspirados en imágenes de referencia

Objetivo: que cada circuito se parezca más al real (pianos, muros, escapatorias, tribunas, publicidad y relieve) tomando como referencia imágenes de transmisiones, onboards o fotos.

**Principio:** las imágenes son solo inspiración. Nunca se incrustan, se usan como textura ni se publican. De ellas se sacan datos descriptivos, como colores, patrones, tipos de elemento, posiciones y alturas aproximadas, y con eso se generan los elementos 3D propios de Rebufo.

Técnicas, de la más útil a la más ambiciosa:

1. **Onboard sincronizado con la telemetría.** OpenF1 da la posición del coche en cada instante, así que un video onboard se puede alinear con el metro de pista que muestra cada cuadro. De ahí sale, tramo a tramo:
   - el patrón y los colores de los pianos;
   - el tipo de borde (muro, valla, grava o asfalto);
   - dónde empiezan y terminan las tribunas y la publicidad.

   El resultado es un archivo de datos por circuito (por ejemplo `tracks/monza.json`) que la app usa para colocar sus propios pianos, muros y tribunas en el lugar real.
2. **Segmentación de imágenes.** Un modelo de IA marca en cada cuadro qué es asfalto, piano, grava, pasto, muro o tribuna, y alimenta automáticamente el paso 1 sin hacerlo a mano.
3. **Profundidad desde una sola imagen** (por ejemplo Depth Anything). Estima peraltes, desniveles y la altura de los muros para corregir el relieve en las zonas donde Terrarium no tiene detalle.
4. **Gaussian Splatting o fotogrametría.** Solo con imágenes propias o con licencia libre (Wikimedia Commons, Mapillary CC BY-SA, fotos tomadas en el circuito). Sirve como referencia de forma para modelar edificios icónicos, no como escena publicada. Conviene empezar por un circuito urbano con buena cobertura en Mapillary.

Pasos para arrancar:
1. Definir el formato `tracks/<circuito>.json`, con tramos por distancia y, para cada uno, el tipo de borde, el patrón de piano, las tribunas y la publicidad.
2. Hacer una herramienta local (fuera de la app) que reciba un video de referencia y una sesión de OpenF1, los sincronice y proponga los tramos, para revisarlos a mano.
3. Llenar primero Monza y Spa, y comparar el resultado con la reconstrucción automática actual.
