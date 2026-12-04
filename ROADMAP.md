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

- **Colores por equipo sin patrocinadores**, clima y sol reales en las repeticiones (posición solar por ubicación y hora UTC, lluvia según OpenF1), nubes y optimizaciones de render.

- **Entorno liviano y estilizado.** Fondo en capas con parallax, sombras horneadas y resolución dinámica con nitidez.
- **Estilos de render del entorno.** Solo cambian tribunas, edificios, boxes, árboles, vallas, publicidad, terreno y fondo. La pista, los pianos, los coches y el clima siguen en 3D tal cual. Se elige en la barra inferior y se recuerda en el navegador.
  - `PBR`: materiales físicos (realista).
  - `Cel shading` (por defecto): sombreado en dos bandas (toon ramp), color posterizado y saturado, contorno de tinta por casco invertido (inverted hull, grosor constante en pantalla) y texturas con ruido muestreadas borrosas. En calidad baja se apagan los contornos.

- **Entorno con piezas modulares (fase A) y luz de animación (fase C).** Tribunas por bloques con gradas escalonadas, techo en voladizo con alero de color, columnas, tirantes, baranda, pasillo, muros laterales y banderas. Público dibujado como personas. Edificio de boxes con piso superior vidriado, terraza, alero y torre de control con banderas. Árboles de copa redonda con variación de verde. En Cel shading: luz cálida y sombra fría.
- **Fases B, D y E.** Pinceladas por código sobre pasto y terreno (Cel y Painterly). Estilo `Painterly`: filtro Kuwahara solo sobre el entorno, con máscara por capa (coches, pista, pianos y cielo quedan nítidos); requiere calidad alta o ultra. Puente peatonal con publicidad sobre la recta más larga de cada circuito y podio de Monza en voladizo sobre la pista.
- **Alta fidelidad sin pasto, nubes ni sombras nuevas (decisión de Juan).** Público cercano con personas animadas (sprites que se mueven y a veces levantan los brazos) y textura lejos (LOD por tribuna). Árboles por bloques de 300 m con copa de 7 bolas cerca y versión de pocos polígonos lejos. Edificios con zócalo, cornisa y equipos en la azotea. Pincelada triplanar en todas las superficies del entorno. Painterly con 25 muestras espaciadas (más fuerte y más barato).
- **Pendiente visual.** Piezas propias de más circuitos; textura pintada para asfalto (se dejó real a propósito); pasto con hojas solo cerca de la cámara.

## Futuro: más estilos de render del entorno

| Estilo | Técnica | Costo |
|---|---|---|
| `Ink + grain` | Contorno grueso por detección de bordes (profundidad y normales), paleta apagada tipo acuarela, grano de película y viñeta. | Medio |

## Prioridades acordadas

1. Apartado visual completo y optimizado (en curso).
2. Telemetría lo más cercana posible a los datos reales (ver abajo).
3. En vivo, al final. Al activarlo, el clima y el sol se sincronizan con el tema `WeatherData` del feed y con la hora real del circuito, con la misma lógica que ya usan las repeticiones (`applyReal`).

## Futuro: telemetría derivada por física

Cuando OpenF1 no trae un dato, o llega a pocas muestras por segundo, se puede estimar con estas relaciones:

| Dato | Operación | Entrada |
|---|---|---|
| Velocidad | v = Δs / Δt sobre la posición suavizada (o fusión con `speed` mediante un filtro de Kalman) | location, car_data |
| Aceleración longitudinal | a = Δv / Δt, restando la componente de la pendiente g·sin θ | velocidad, z |
| Aceleración lateral (fuerza G) | a_lat = v² / R = v·ω, con R por la curvatura de la trayectoria y ω = Δrumbo/Δt | location |
| G total | √(a_long² + a_lat²) / 9.81 | lo anterior |
| Distancia en la vuelta | s = ∫ v dt | velocidad |
| Delta entre pilotos | diferencia de tiempos a igual distancia | distancia y tiempo |
| Marcha (si falta) | relación = (rpm · 2π · r_rueda) / (60 · v), agrupada en 8 valores | rpm, velocidad |
| Zonas de freno y acelerador | signo y magnitud de a_long (frenada < −8 m/s²) | aceleración |
| Densidad del aire | ρ = p / (R_d · T), con corrección por humedad | clima (presión, temperatura, humedad) |
| Arrastre y potencia | F_d = ½ ρ C_d A v², P = F·v; C_d·A se ajusta con la velocidad punta en recta | velocidad, ρ |
| Efecto del DRS | Δv en recta con DRS abierto frente a cerrado | car_data (drs) |
| Despliegue de energía (estimado) | potencia necesaria según el modelo de arrastre y aceleración, menos la del motor térmico | lo anterior |
| Efecto del combustible | pendiente del tiempo de vuelta frente al número de vuelta | vueltas |
| Degradación de neumáticos | regresión del tiempo por stint, corregida por combustible | vueltas, stints |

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

## Arquitectura futura (todo en Vercel)

- **App y 3D:** JavaScript, como hoy.
- **Cálculos pesados** (telemetría derivada, filtros de Kalman, modelos de estrategia): primero JavaScript en un Web Worker; si no alcanza, Rust compilado a WebAssembly, servido como archivo estático y ejecutado en el navegador.
- **Análisis científico** que necesite NumPy o SciPy: funciones de Python en `api/` (runtime oficial de Vercel), con caché de los resultados.
- **En vivo:** evaluar mover el relay a Vercel Functions con WebSocket nativo (beta) en lugar de Render, para tener un solo despliegue.
