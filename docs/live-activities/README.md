# Live Activities de RoundX para iOS

Esquinas presenta a los peleadores alrededor del temporizador y los indicadores de asalto. En bloqueo y en la isla expandida muestra golpes significativos, derribos y knockdowns con barras por esquina. La isla compacta muestra el reloj y los indicadores de asalto. La pantalla de bloqueo incluye el resultado anterior y el próximo combate cuando existen.

Al finalizar un combate, el ganador aparece en verde y una flecha sobre «FINAL» señala su esquina junto al método y, cuando corresponde, el round. Los empates y combates sin resultado no señalan ganador. Los colores se adaptan al modo claro u oscuro y las imágenes conservan sus proporciones, tanto en el formato grande como en el compacto.

Las vistas nativas de Xcode están en [FightActivityPreviews.swift](../../modules/roundx-live-activities/widget/FightActivityPreviews.swift). El diseño y el comportamiento fueron aprobados tras la prueba en un iPhone 16 físico. El laboratorio utiliza datos locales simulados.

## Ciclo de vida del evento

Una actividad corresponde al evento completo y se identifica por su ID estable. El resultado, los peleadores y las estadísticas del combate terminado permanecen visibles hasta el inicio confirmado del siguiente combate. Entonces se actualiza la misma actividad y el combate anterior pasa a la sección inferior izquierda. Si no existe un siguiente combate, se omite esa sección. Al confirmar el fin del evento, iOS conserva temporalmente el último resultado en bloqueo durante un máximo de 15 minutos.

El reloj descuenta localmente hasta cero, incluso con la aplicación en segundo plano. Un round solo avanza tras la confirmación de la campana. Durante el descanso se muestra el siguiente round con el reloj detenido en la duración reglamentaria. Una interrupción oficial congela el tiempo restante y colorea el reloj de naranja. La reanudación continúa desde la muestra confirmada. El puente descarta muestras antiguas y conserva las estadísticas acumuladas.

## Retratos

Las fotos son los **mismos recursos UFC que mostraba RoundX en las tarjetas** de las capturas locales del proyecto. Se recuperaron del caché de imágenes de la compilación de revisión y se empaquetaron en PNG con su transparencia original. Se ajustaron el encuadre y la escala sin estirar los retratos. Moreno y Johnson usan las tomas de pie. Topuria y Makhachev usan los bustos en el encuadre compacto. En SwiftUI, si cualquiera de los dos carece de un retrato de pie apto, ambos pasan al encuadre compacto.

Las tomas de pie del caché tenían 185 píxeles de ancho y los bustos 256×160 px. Las variantes @3x reescalan esos originales para el tamaño lógico del widget. Los datos y las imágenes son para revisión local.

## Instalación local en macOS

Necesitas un Mac con Xcode compatible con Expo SDK 58, sus herramientas de línea de comandos, Node.js, pnpm, CocoaPods y una cuenta de Apple añadida en Xcode. Usa un iPhone con iOS 16.4 o posterior y activa el modo de desarrollador cuando iOS lo solicite. Para Dynamic Island, usa un iPhone compatible.

Descarga la rama y prepara el proyecto desde una terminal:

```bash
git clone --branch feature/live-activities --single-branch https://github.com/rlaur205/RoundX-React.git
cd RoundX-React
pnpm install --frozen-lockfile
```

Si ya tienes el repositorio, descarga la rama con `git fetch origin feature/live-activities` y cámbiate con `git switch feature/live-activities`.

Elige un identificador único que tu equipo de Apple pueda firmar y sustitúyelo en el siguiente comando. La extensión utiliza ese identificador seguido de `.LiveActivity`.

```bash
export ROUNDX_IOS_BUNDLE_IDENTIFIER=com.tuempresa.roundx
pnpm exec expo prebuild --platform ios
open ios/*.xcworkspace
```

En Xcode, abre el proyecto **RoundX** y selecciona el target de la aplicación. En **Signing & Capabilities**, activa **Automatically manage signing** y elige tu equipo. Repite la configuración para el target **RoundXLiveActivity** con el mismo equipo. Comprueba que los identificadores de ambos targets coincidan con el identificador elegido y su sufijo `.LiveActivity`. Xcode debe poder registrar ambos identificadores y crear los perfiles de desarrollo.

Conecta el iPhone, confía en el Mac si se solicita y selecciónalo como destino del esquema de RoundX. Selecciona la configuración **Debug** y pulsa **Run** en Xcode para compilar e instalar la aplicación. Acepta en el teléfono las solicitudes de confianza y modo desarrollador que aparezcan. Mantén el teléfono y el Mac conectados a la misma red y arranca Metro desde otra terminal en la carpeta del proyecto:

```bash
pnpm exec expo start
```

La compilación Debug usa Metro y el módulo nativo local. Si cambias el identificador o los archivos de configuración nativa, vuelve a generar el proyecto con `pnpm exec expo prebuild --platform ios --clean`. Este comando regenera `ios/` y descarta los cambios manuales que hubiera en ese directorio. Después vuelve a seleccionar el equipo de firma en Xcode.

## Prueba con datos simulados

1. En una compilación Debug con Metro activo, abre `mmalive:///live-activity-lab`. Pulsa **Iniciar evento de prueba** y **Confirmar inicio del combate**.
2. **Resincronizar · 0:05** acerca el reloj a cero. Bloquea el iPhone y comprueba que se detiene ahí. Al recibir **Confirmar fin del round**, la actividad muestra el asalto siguiente con el reloj inmóvil en su duración reglamentaria. **Confirmar inicio del siguiente round** lo pone en marcha.
3. **Interrumpir combate** congela una muestra simulada del tiempo restante y muestra el reloj en naranja. Puedes corregirla con **Resincronizar pausa · 1:54** y continuar desde ese valor con **Reanudar combate**. **Enviar muestra antigua** comprueba el rechazo por orden temporal.
4. **Confirmar victoria por sumisión** conserva los retratos grandes, las estadísticas y el resultado. **Confirmar inicio del siguiente combate** coloca los retratos compactos en la misma actividad. Para simular una decisión, confirma el fin del último asalto y pulsa **Confirmar decisión**.
5. **Confirmar fin del evento** termina la actividad en Dynamic Island y conserva el último resultado en bloqueo durante un máximo de 15 minutos. **Retirar actividad** permite cerrar manualmente una prueba activa.

## Contrato del proveedor

- Identifica la actividad mediante el ID estable del evento. La identidad, la secuencia de aparición y los peleadores del combate actual viajan en el estado mutable. Usa tiempos de la fuente, en milisegundos Unix, para ordenar las muestras. El reloj recibe **segundos restantes**, nunca texto de reloj ni segundos transcurridos.
- Cito documenta el estado del combate, el asalto y la lectura del reloj, con estadísticas cuando están disponibles. Un reloj ausente se mantiene ausente. Cito también documenta webhooks de inicio y cierre de combate, asalto y evento, con tiempos estimados para las campanas y avisos que pueden no llegar. En los webhooks de inicio, `clock` es tiempo transcurrido. Confirma la semántica del campo de cada transporte antes de convertirla. [API en vivo](https://www.citoapi.com/docs/api/ufc/live/) · [Webhooks de UFC](https://docs.citoapi.com/docs/api/ufc/webhooks/)
- Un cierre por campana autoriza mostrar el asalto siguiente con el reloj detenido en su duración reglamentaria. El inicio observado autoriza descontarlo. Un cierre por finalización del combate no autoriza avanzar. Las cifras al cerrar un asalto pueden ser provisionales. Los totales oficiales pueden llegar en `ufc.fight.stats_ready`. El estado de RoundX admite una pausa explícita con tiempo restante oficial y una reanudación, pero Cito no documenta señales específicas para piquetes de ojo, golpes bajos o revisiones. Una lectura idéntica o ausente no confirma una pausa.
- El Worker usa la cartelera compartida y las muestras nuevas de Cito. La ausencia de un combate en una respuesta no confirma su final ni una pausa. Si Cito confirma el final del evento, RoundX conserva el resultado y deja hasta 15 minutos para que se publiquen los totales del último combate antes de enviar el cierre.

## Límites técnicos

- **Presentación.** Dynamic Island usa fondo negro en ambos temas. La pantalla de bloqueo adapta su fondo y sus colores al aspecto efectivo. Las vistas de Xcode permiten comprobar el espacio disponible. [Guía de diseño de Apple](https://developer.apple.com/design/human-interface-guidelines/live-activities#Specifications)
- **Reloj y sincronización.** El contrato recibe el instante de medición, segundos restantes, estado del reloj y fecha de caducidad. SwiftUI actualiza el texto dentro del intervalo de la muestra. Al llegar a cero, el cambio de round depende de la siguiente muestra. Pausas, descanso y valores desconocidos viajan en el contrato. El puente rechaza actualizaciones anteriores al último estado aplicado. [Temporizador de SwiftUI](https://developer.apple.com/documentation/swiftui/text/init(timerinterval:pausetime:countsdown:showshours:))
- **Frecuencia.** El laboratorio admite actualizaciones locales y remotas. El Worker envía actualizaciones de rutina con prioridad APNs 5 y reserva la prioridad 10 para transiciones importantes, como máximo una cada dos minutos por evento. iOS conserva el control sobre los tiempos de entrega. [Actualizaciones de ActivityKit por APNs](https://developer.apple.com/documentation/activitykit/starting-and-updating-live-activities-with-activitykit-push-notifications)
- **Carga y duración.** ActivityKit admite hasta 4 KB combinados de atributos y estado. El puente valida hasta 3.5 KiB de JSON para dejar margen a los metadatos. Una actividad está activa un máximo de ocho horas. Apple puede conservar el resultado en bloqueo hasta cuatro horas más según la política de retirada. [Restricciones de ActivityKit](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities)

## Validación actual

El laboratorio está validado localmente con Wrangler y con Vitest sobre el runtime de Cloudflare. La suite recorre los doce pasos, verifica los cambios de contenido y el cierre, y comprueba el registro, la rotación, la caducidad, la cancelación y el control de acceso. Las pruebas de transporte usan una clave de firma generada para pruebas y respuestas simuladas de APNs. También cubren el rechazo de redirecciones, la invalidación de tokens y el reintento tras una limitación de APNs.

En el entorno `activity-lab`, el test completo comprueba que las rutas de Cito devuelven 404, que todas las solicitudes salientes van al APNs simulado y que el contador de Cito queda vacío. En el modo de datos reales, otro test usa respuestas simuladas para comprobar que un token rechazado no activa el sondeo y que dos dispositivos aceptados comparten una sola consulta al feed.

**Pendiente hasta contar con la membresía de Apple Developer.** Falta habilitar Push Notifications para el App ID, firmar con un perfil que incluya `aps-environment`, provisionar la clave sandbox y comprobar la aceptación y la entrega reales de APNs en el iPhone 16 bloqueado o con la app suspendida. El despliegue del Worker de pruebas requiere autorización por separado. La semántica del reloj y la cobertura del feed real de Cito también quedan por confirmar durante un evento.

## Prueba remota en el iPhone 16

### Firma y credenciales de Apple

1. En **Apple Developer → Certificates, Identifiers & Profiles → Identifiers**, abre el App ID del target principal de RoundX, habilita **Push Notifications** y guarda. Usa el identificador exacto que firmas en Xcode. La extensión con sufijo `.LiveActivity` permanece firmada por el mismo equipo.
2. En **Keys**, reutiliza una clave APNs compatible con sandbox y con ese App ID si ya tienes una. Si necesitas crearla, pulsa **+**, activa **Apple Push Notification service (APNs)**, pulsa **Configure** y elige **Sandbox** y **Topic Specific** para el App ID principal. Registra y descarga el archivo `.p8`. Guarda el archivo de forma privada y anota el **Key ID** y el **Team ID** de tu membresía. [Crear una clave privada](https://developer.apple.com/help/account/keys/create-a-private-key)
3. Regenera la configuración del proyecto con `pnpm exec expo prebuild --platform ios` usando el mismo `ROUNDX_IOS_BUNDLE_IDENTIFIER` que firmaste. En el target principal de Xcode comprueba **Signing & Capabilities → Push Notifications** y que el perfil de desarrollo se haya actualizado. Compila en **Debug** para el iPhone 16. La firma debe incluir `aps-environment=development`. ActivityKit genera el token de actualización de cada actividad sin solicitar permiso para alertas convencionales. [Registro APNs](https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns)

### Worker de pruebas

El entorno `activity-lab` de [wrangler.jsonc](../../backend/wrangler.jsonc) usa el Worker `roundx-api-activity-lab`, un almacén aparte y APNs sandbox. Las rutas de Cito quedan deshabilitadas en ese entorno.

1. Tras autorizar su creación y despliegue, prepara ese Worker en **Cloudflare → Workers & Pages**. En **Settings → Variables and Secrets**, añade como secretos `APNS_PRIVATE_KEY` con el contenido completo del `.p8`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID` con el identificador de la app principal y `LIVE_ACTIVITIES_DEMO_KEY` con 32 bytes aleatorios en hexadecimal. Puedes generar esta última con `openssl rand -hex 32` y guardarla en tu gestor de contraseñas. El Worker ya fija `APNS_ENVIRONMENT=sandbox`. [Secretos de Cloudflare Workers](https://developers.cloudflare.com/workers/configuration/secrets/)
2. Con Wrangler ya disponible en el backend, ejecuta `pnpm --dir backend exec wrangler deploy --env activity-lab` únicamente después de la autorización. Obtén la URL HTTPS del entorno. El entorno local de Wrangler sirve para probar lógica con respuestas simuladas. Para esta prueba física se usa la salida HTTP/2 del Worker desplegado que requiere APNs. [Conexión de APNs](https://developer.apple.com/documentation/usernotifications/establishing-a-connection-to-apns) · [HTTP/2 en Workers](https://github.com/cloudflare/workerd/issues/4841)
3. En la terminal de Metro, ejecuta `EXPO_PUBLIC_ROUNDX_MOCK_DATA=1 EXPO_PUBLIC_ROUNDX_ACTIVITY_LAB_URL=https://TU-WORKER pnpm exec expo start`. Usa la URL pública del laboratorio. Abre `mmalive:///live-activity-lab` y pulsa **Iniciar prueba remota APNs**. Espera a ver **Token registrado** y bloquea el iPhone.
4. En el Mac, carga la clave del laboratorio sin poner su valor en el historial. Usa Zsh y reemplaza el host de ejemplo. Esta clave controla la simulación. El `.p8` permanece en Cloudflare.

   ```zsh
   export ROUNDX_LAB_URL=https://TU-WORKER/v1/live-activities/roundx-lab-event
   read -rs 'ROUNDX_LAB_KEY?Clave del laboratorio: '
   roundx_lab() {
     local action="$1"
     shift
     curl -fsS --config - "$@" "$ROUNDX_LAB_URL/$action" <<EOF
   header = "Authorization: Bearer $ROUNDX_LAB_KEY"
   EOF
   }
   roundx_lab advance -H 'Content-Type: application/json' --data '{"step":1}'
   roundx_lab status
   ```

5. Envía los pasos en orden con al menos 15 segundos entre cada envío. El estado `accepted` indica que APNs aceptó la solicitud. Comprueba la entrega y el contenido en bloqueo o Dynamic Island. Volver a enviar el último paso es idempotente. `roundx_lab reset -X POST` permite empezar otra sesión cuando el servidor ya no tenga suscripciones activas.

| Paso | Estado esperado |
| --- | --- |
| 1 | Inicio del combate, reloj local en marcha |
| 2 | Resincronización a cinco segundos y estadísticas de prueba |
| 3–4 | Descanso y comienzo del segundo asalto |
| 5–7 | Pausa, corrección del reloj detenido y reanudación |
| 8–9 | Resultado del primer combate y transición al segundo en la misma actividad |
| 10–12 | Estadísticas, resultado final y cierre remoto |

### Datos reales y presupuesto

El modo real se habilita en el Worker principal con `LIVE_ACTIVITIES_MODE=cito` y credenciales APNs del entorno de la compilación. La app muestra el control en la cartelera si se compila con `EXPO_PUBLIC_ROUNDX_LIVE_ACTIVITIES=1`. El servidor admite eventos de la cartelera cacheada dentro de su ventana de seguimiento. Usa un Durable Object por evento para el último estado y las suscripciones. Cada instalación usa un secreto aleatorio de Keychain y el backend guarda su huella. El token de actualización caduca a las ocho horas como máximo desde su registro. Durante la ventana de aceptación de solicitudes, se conserva la versión de una cancelación sin guardar el token, para impedir que un registro retrasado vuelva a activar la suscripción. En el modo real, el Worker envía una primera muestra cacheada a APNs y espera a que al menos un token quede confirmado antes de iniciar el sondeo de Cito. El estado compartido y la interfaz de transporte admiten futuros adaptadores. APNs usa el token de ActivityKit y el topic del bundle principal.

La fuente reutiliza `MmaDataStore`, su deduplicación y sus límites de Cito. El feed UFC se relee cada seis minutos de forma predeterminada, con una caché de cartelera de 15 minutos durante el evento. Esto puede perder cambios breves entre muestras. Los valores de reloj ausentes o de semántica no verificada quedan vacíos. Activa `CITO_LIVE_CLOCK_MODE=remaining` después de confirmar que el feed de tu clave devuelve tiempo restante durante una cartelera. Los cambios explícitos de fase y los datos acumulados se muestran si la fuente los entrega. `CITO_LIVE_BOUT_DETAILS=1` permite enriquecer una muestra con una consulta compartida al combate activo si faltan sus estadísticas en el tablero. Consume créditos del mismo cupo de seguimiento y queda desactivada por defecto. [Live REST de Cito](https://dashboard.citoapi.com/docs/api/ufc/live/) · [Límites de Cito](https://citoapi.com/docs/rate-limits/)

## Archivo

Los prototipos [claro](./prototipo-light.png) y [oscuro](./prototipo-dark.png) de la primera versión se conservan como referencia histórica. Aquellas láminas usaron las fotografías de Wikimedia acreditadas en [assets/fixtures](../../assets/fixtures/README.md).
