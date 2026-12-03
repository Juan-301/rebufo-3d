# Rebufo 3D

Repeticiones 3D y análisis de sesiones de Fórmula 1 en el navegador, con datos reales de [OpenF1](https://openf1.org) (2023 en adelante). El objetivo final es verlas en vivo; hoy el modo principal es la repetición.

App: https://rebufo-beta.vercel.app

## Modos

| Modo | Estado | Datos |
|---|---|---|
| Simulada | Estable | Carrera inventada, generada en el navegador |
| Repetición | Estable | OpenF1, gratis, cualquier sesión terminada desde 2023 |
| En vivo | Beta | Feed de tiempos de F1 a través del relay propio (`relay/`) |

OpenF1 bloquea su acceso gratis, incluidas las sesiones pasadas, desde 30 minutos antes hasta 30 minutos después de cada sesión en vivo. En ese rato la app lo avisa.

## Qué hace

**Repetición 3D**
- Pista construida con las posiciones reales (promedio de varias vueltas), carril de boxes y números de curva.
- Seis cámaras: pista, órbita, persecución, T-cam, helicóptero y director automático.
- Torre con intervalo, diferencia con el líder o vuelta, neumático actual y aviso de PIT.
- Telemetría del coche enfocado: velocidad, marcha, acelerador, freno, RPM y DRS.
- Línea de tiempo con safety car, safety car virtual, bandera roja y las paradas del piloto enfocado.
- Mensajes de dirección de carrera mientras se reproduce.
- Ambientes de día, atardecer, noche y lluvia.

**Visual**
- Pista reconstruida con los datos: ancho por tramo, pianos y grava donde se usan, y la trazada de la vuelta rápida coloreada por aceleración.
- Muros, edificio de boxes y tribuna; torres de luz en las carreras nocturnas.
- Entorno real de OpenStreetMap (edificios, tribunas, agua, bosques) y suelo satelital, alineados con la pista.
- Relieve real del terreno (Terrarium) con la foto satelital encima y la pista hundida en él.
- Coche modelado (LC25 Prototype de shunqi, CC BY 4.0, vía LibreCorsa) con dos niveles de detalle, pintado con los colores de cada equipo y con franja del compuesto en las ruedas.
- Pista con aire de transmisión: parrilla pintada, semáforo de salida, garajes con los colores de los equipos, muro de boxes, publicidad en los muros, vallas, tribunas con techo y público, postes de luz, pasto cortado en franjas y la goma de la trazada en el asfalto.
- Cielo físico con sol, estrellas de noche, reflejos del entorno en la pintura, bloom en luces y tone mapping de cine.
- Chispas a alta velocidad, agua levantada en lluvia y humo al bloquear rueda.
- Capas que se pueden apagar (trazada, entorno, mapa, etiquetas) y calidad auto, ultra, alta, media o baja.
- Estilo de render del entorno: `PBR` o `Cel shading` (bandas de luz, color posterizado y contorno de tinta). La pista, los coches y el clima no cambian.

**Panel de análisis**
- Ritmo: tiempo por vuelta de los pilotos elegidos, con mejor vuelta, media limpia y última.
- Posiciones: evolución vuelta a vuelta y posiciones ganadas o perdidas.
- Estrategia: stints por compuesto y tabla de paradas en boxes.
- Telemetría: dos pilotos (o dos vueltas) comparados por distancia: velocidad, diferencia acumulada, acelerador, freno y marcha.
- Carrera: clima, neutralizaciones y mensajes de dirección de carrera filtrables.

Tocar un punto, un stint o un mensaje lleva la repetición a ese momento.

## Arquitectura

```
index.html          App completa (Three.js r170 por import map desde jsDelivr, sin build)
api/openf1.js       Proxy de OpenF1 en Vercel: evita CORS, reintenta errores 5xx,
                    compacta location/car_data (c=1) y cachea en el CDN
api/circuit.js      Proxy de MultiViewer para el trazado y los números de curva
api/osm.js          Proxy de Overpass (OpenStreetMap) para el entorno del circuito, con caché de 30 días
relay/server.js     Relay del feed en vivo de F1 (Node + ws), para Render u otro host
render.yaml         Blueprint de Render para el relay
```

Todas las fuentes llenan el mismo modelo de datos, así que la escena 3D, la torre y el HUD no saben de dónde viene cada coche:

```
D = {
  title, track, corners, pit, maxLap, duration,
  cars: [{ num, code, team, color,
           t[], x[], y[], z[],        // recorrido (ms desde el inicio, metros)
           laps[{n,t}], pos[{t,p}], gap[{t,g,i}],
           tel{t[],spd[],thr[],brk[],gear[],rpm[],drs[]},
           lapInfo, stints, pits }],
  rc[], wx[],                          // dirección de carrera y clima
  real | live | isDemo                 // de dónde vienen los datos
}
```

- `makeDemo()` genera `D` simulando la carrera.
- `loadReal()` lo arma desde OpenF1 (unas 28 peticiones para una carrera completa).
- `startLive()` lo va llenando con lo que manda el relay; los arreglos crecen en tiempo real.

## Hoja de ruta hacia el en vivo

1. Desplegar el relay: en Render, **New → Blueprint** con este repo (plan gratis, carpeta `relay`).
2. Probarlo en una sesión real y confirmar si el feed de F1 entrega `Position.z` y `CarData.z` sin cuenta de F1 TV. Si exige autenticación, agregar el token como variable de entorno del relay.
3. Llevar el panel de análisis al modo en vivo, con los arreglos que va llenando `startLive()`.
4. Guardar cada sesión que llegue por el relay, para repetirla aunque OpenF1 esté bloqueado.

Más adelante, el nivel visual 3 (fotorrealista) está descrito en [ROADMAP.md](ROADMAP.md).

## Desarrollo local

```bash
npx serve .                          # la app; sin proxy, llama directo a OpenF1
cd relay && npm install && npm start # el relay, en ws://localhost:8080
```

## Aviso

Carrocería del coche: shunqi (CC BY 4.0), ver [models/README.md](models/README.md). Imágenes satelitales © Esri y sus proveedores; mapa © colaboradores de OpenStreetMap (ODbL). Proyecto personal de fans, no oficial, sin relación con Formula 1 ni con la FIA. El feed en vivo no es una API pública y puede cambiar o cerrarse en cualquier momento.
