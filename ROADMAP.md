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
