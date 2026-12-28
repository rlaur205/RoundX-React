# RoundX API

Worker de consulta para UFC y Real American Freestyle (RAF), con rutas opcionales de suscripción para Live Activities de iOS. `src/mma.ts` define el contrato UFC y comparte sus tipos de división, cartelera y estadísticas con la app. El adaptador Cito valida los datos de cada organización antes de guardarlos.

## Rutas

| GET | Datos |
| --- | --- |
| `/health` | Estado del proceso |
| `/v1/home` | Evento destacado, próximo evento, resultados recientes y seguimiento si está disponible |
| `/v1/events?filter=upcoming\|past\|all` | Hasta 12 próximas carteleras y 5 recientes, según el filtro |
| `/v1/events/search?q=ufc%20300` | Hasta 20 coincidencias históricas por nombre, sin incluir los combates |
| `/v1/events/{slug}` | Evento con su cartelera |
| `/v1/events/{slug}/card` | Peleas en orden de cartelera |
| `/v1/events/{slug}/results` | Peleas con resultado publicado |
| `/v1/fights/{id}` | Pelea, resultado, estadísticas disponibles y resumen del evento |
| `/v1/fights/{id}/rounds?round=2` | Estadísticas por asalto. El filtro es opcional |
| `/v1/rankings?division=women_flyweight` | Clasificación del panel de medios. La división es opcional |
| `/v1/fighters?page=1` | Directorio de peleadores activos, 50 por página, con `nextPage` |
| `/v1/fighters/search?q=nombre&division=lightweight` | Hasta 30 coincidencias. La división es opcional y se filtra sobre las coincidencias obtenidas |
| `/v1/fighters/{slug}` | Perfil, récord y estadísticas de carrera si existen |
| `/v1/fighters/{slug}/history` | Hasta 50 registros recientes de carrera y metadatos de cobertura |
| `/v1/live` | Estado compartido, peleas que Cito está siguiendo, reloj y eventual retraso reportado por Cito |

Las respuestas correctas incluyen `data` y `meta`. `meta.fetchedAt` indica cuándo RoundX obtuvo la respuesta y `meta.stale` indica si se sirve una copia que superó su vigencia. En inicio, `meta` informa la vigencia por fuente y expone un código si el seguimiento está temporalmente indisponible. Los errores devuelven `error.code`, `error.message` y, si aplica, `Retry-After`.

Una métrica desconocida o una cartelera sin datos disponibles se representa con `null`. Una lista de asaltos vacía indica que la respuesta carece de filas para la selección. Los eventos y peleadores usan slugs, las peleas usan el ID de la cartelera y el feed en vivo puede usar `liveTrackingId`. La pantalla de detalle puede usar las referencias de peleadores incluidas en cada pelea, y el próximo proveedor HTTP de la app deberá adaptar estos DTO al contrato actual del cliente. La búsqueda de directorio conviene ejecutarla con debounce en ese cliente.

`dateIso` contiene el inicio de la cartelera principal en UTC. `eventTimeZone` identifica la zona IANA usada al mostrar el horario. `prelimsDateIso` y `earlyPrelimsDateIso` se incluyen cuando UFC publica sus instantes de inicio. Los combates incluyen `isMainEvent`, `isCoMainEvent` y `isTitleFight`. La posición se expresa en orden de presentación dentro de cada bloque, con `1001` como estelar y `1002` como coestelar. Las posiciones sin confirmar pueden quedar sin sección u orden.

El Worker consulta la cartelera pública de UFC para verificar horarios, secciones, posiciones y títulos. Une los combates por el identificador numérico y, para cachés anteriores, por la pareja de nombres normalizados cuando la coincidencia es única. Cito sigue proporcionando identidad, resultados y estadísticas. Si UFC está temporalmente indisponible se usa la copia persistente disponible o los campos fiables de Cito. [Calendario de Cito](https://citoapi.com/ufc-schedule-api/) · [Carteleras de UFC](https://www.ufc.com/events)

### Rutas RAF

Todas las rutas de la tabla son `GET` bajo `/v1/raf`. Los modelos usan `organization: "raf"` y `discipline: "freestyle_wrestling"`.

| Ruta | Datos |
| --- | --- |
| `/events?filter=upcoming\|past\|all` | Calendario y archivo de eventos completados. El filtro predeterminado es `all` |
| `/events/{slug}`, `/events/{slug}/card`, `/events/{slug}/results` | Detalle, cartelera y combates con resultado publicado |
| `/bouts/{id}`, `/bouts/{id}/periods` | Método, resultado y puntos por periodo en el orden de los atletas, cuando Cito los publica |
| `/athletes?page=1`, `/athletes/{slug}`, `/athletes/{slug}/history?page=1` | Directorio, perfil e historial paginado |
| `/search?q=nombre`, `/h2h?athlete1=slug&athlete2=slug` | Búsqueda de eventos y atletas y enfrentamientos entre dos atletas |
| `/divisions`, `/divisions/{id}`, `/champions`, `/titles/{id}` | Divisiones, campeones y títulos |
| `/live` | Estado de las carteleras en su ventana de seguimiento y resultados a medida que terminan los combates |

RAF reutiliza las carteleras para servir resultados y detalles de combate con la misma consulta. El archivo usa el índice de cobertura de Cito. Algunas fichas antiguas pueden carecer de campos. El seguimiento se actualiza bajo demanda cada 15 minutos dentro de la ventana del evento. Los retratos conservan el crédito y los metadatos de derechos que publica Cito. El permiso de uso comercial de las fotos queda pendiente. [Referencia RAF de Cito](https://docs.citoapi.com/docs/api/raf/)

## Caché y cuota

Un Durable Object SQLite coordina caché persistente, solicitudes simultáneas para la misma clave y consumo de Cito. Es compatible con Workers Free. Las carteleras se piden junto al listado y se reutilizan para detalle, cartelera y resultados mientras están vigentes. Los asaltos y el resultado comparten el detalle de pelea. Las búsquedas se normalizan antes de almacenar y los filtros por división o asalto se aplican sobre datos ya almacenados. El rate limit público es de 120 GET por IP y minuto en cada ubicación de Cloudflare. [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) · [Rate limit de Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)

| Datos | Vigencia antes de consultar de nuevo bajo demanda |
| --- | --- |
| Próximos eventos | Hasta 12 h. Durante la ventana de un evento, 30 min |
| Eventos recientes | 12 h |
| Detalle de evento | 15 min dentro de la ventana, hasta 1 h fuera de ella y 2 días tras el cierre |
| Detalle y asaltos de pelea | 30 min por defecto, 7 días con asaltos definitivos y 1 día para resultados antiguos sin asaltos |
| Rankings y búsquedas (incluidos eventos) | 1 día |
| Directorio, perfiles e historial | 7 días |
| Seguimiento | 6 min, ajustables mediante `LIVE_REFRESH_SECONDS` |
| Identificadores que devuelven 404 | 6 h |
| Metadatos de la cartelera pública de UFC | 1 h para próximos y recientes, 30 días para carteleras finalizadas hace más de dos días |

`CITO_MONTHLY_BUDGET` fija el presupuesto compartido de UFC y RAF, con un máximo de 500. El Worker registra cada intento antes de enviarlo, incluye los créditos adicionales que reporta Cito y reduce el saldo utilizable con las cabeceras del proveedor. Ajusta el corte al ciclo de la clave y usa un período local de 30 días si faltan esas cabeceras. Envía hasta 10 peticiones por minuto, en serie. UFC conserva sus límites de 25 % para detalle y 60 % para seguimiento. RAF puede usar hasta 100 créditos con el presupuesto de 500, con un máximo de 40 para seguimiento y cuatro peticiones por minuto. Los últimos 100 créditos del saldo conocido quedan reservados para UFC. [Cuotas y cabeceras de Cito](https://citoapi.com/docs/rate-limits/)

El Worker puede solicitar `/ufc/live` desde 30 minutos antes del primer bloque publicado hasta 8 horas después del inicio de la cartelera principal. Fuera de la ventana usa el calendario y omite la consulta de seguimiento. Una cartelera seguida durante seis horas a intervalos de seis minutos supone unas 60 consultas de seguimiento, más las lecturas del catálogo. La edad que ve el usuario depende de la disponibilidad y el retraso de Cito, del intervalo de RoundX y del momento en que refresca el cliente. El plan gratuito limita el historial detallado y, según la clave, el acceso al feed de seguimiento. Si una consulta falla, RoundX puede servir su copia anterior con `stale: true` durante un plazo acotado. [UFC Live](https://citoapi.com/docs/api/ufc/live/) · [Planes de Cito](https://www.citoapi.com/pricing/)

## Comprobaciones locales

Ejecuta desde la raíz del repositorio.

```sh
pnpm --dir backend test --run
pnpm --dir backend exec tsc --noEmit
pnpm --dir backend exec tsc -p test/tsconfig.json --noEmit
pnpm exec eslint 'backend/src/**/*.ts' 'backend/test/**/*.ts' 'backend/vitest.config.mts'
pnpm run lint
pnpm exec tsc --noEmit
```

Las pruebas arrancan un Worker y un Durable Object locales con respuestas simuladas. El script `pnpm --dir backend dev` permite comprobar `/health` en local. El resto de las rutas usa `CITO_API_KEY` desde el entorno del Worker. Para probarlas manualmente contra Cito en local, configura únicamente la clave que quieras utilizar en `backend/.dev.vars`, que está ignorado por Git. En Cloudflare ya existe el secreto del Worker.

La cobertura inicial incluye las carteleras y el directorio UFC, con las apariciones de otras promociones que Cito devuelve en el historial de carrera. La interfaz `MmaProvider` ofrece el punto de integración para otro proveedor. Los enlaces de referencia corresponden a los cuerpos y rutas revisados antes de la implementación. [OpenAPI de Cito](https://api.citoapi.com/v1/openapi.json) · [Referencia UFC](https://citoapi.com/docs/api/ufc/)

## Verificación en producción

El 22 de diciembre de 2026 se desplegó `roundx-api` en la versión `179c913e-3c33-4f59-84d4-8002edbca590`. La migración `v1` creó `MmaDataStore` en SQLite. Cloudflare confirmó `CITO_API_KEY` como `secret_text` y el despliegue exige que exista. `/health` respondió con HTTP 200. [Worker en producción](https://roundx-api.r2volk.workers.dev/health)

La prueba utilizó 13 llamadas HTTP reales a Cito. Ocho rutas que necesitaban actualizar datos y una consulta de seguimiento consumieron 9 créditos. Cuatro lecturas de `/api/v1/health` de Cito consumieron 0 créditos. El saldo pasó de 497 a 488. Una lectura intermedia mostró 494 después de que el feed ya había reportado 488, por lo que la comprobación de duplicados se basó en los registros por petición y en las marcas `fetchedAt`. Las 14 consultas repetidas generaron 0 llamadas adicionales a Cito. Los resultados de dos rutas conservaron su fecha de caché después del despliegue final. [Cuotas y cabeceras de Cito](https://citoapi.com/docs/rate-limits/)

La clave `FREE` permitió consultar eventos, carteleras, resultados y estadísticas por asalto de UFC 335, los 13 rankings de medios, directorio, búsqueda y perfil. El historial de Islam Makhachev devolvió 0 peleas dentro de la ventana de 30 días. El feed REST de seguimiento respondió con HTTP 200 y 0 peleas activas fuera de una cartelera. La comprobación temporal se retiró y su ruta devuelve HTTP 404 en la versión final. [Documentación UFC de Cito](https://citoapi.com/docs/api/ufc/)

### Rankings oficiales de RAF en pruebas privadas

Para habilitar la lectura directa en un Worker local, ejecuta desde la raíz:

```bash
pnpm --dir backend exec wrangler dev --local --var RAF_RANKINGS_PRIVATE:1
```

Consulta `/v1/raf/rankings`. El Worker lee la página pública de RAF sin descargar retratos y guarda una sola publicación validada en el Durable Object. Programa la próxima lectura a las doce horas y conserva la publicación anterior, marcada como desactualizada, si la fuente falla. Activa esta opción únicamente en un entorno privado. El cliente usa el directorio de Cito para asociar perfiles y sus fotografías cuando coinciden el identificador y el nombre. La interfaz conserva el crédito de las fotografías disponibles.

## Live Activities de iOS

El Worker usa la caché y el presupuesto compartidos de Cito y mantiene un estado por evento para enviarlo por APNs. El entorno `activity-lab` sirve muestras simuladas y aísla las rutas de Cito. Consulta la [configuración y prueba en iPhone](../docs/live-activities/README.md#prueba-remota-en-el-iphone-16). `pnpm --dir backend test run` ejecuta los proyectos de Vitest `api` y `activity-lab` en workerd con respuestas simuladas y las salidas externas bloqueadas. Desde la raíz, `node --experimental-transform-types --test backend/test/live-activities.node.mjs` prueba el contrato y la firma ES256 con una clave de prueba.
