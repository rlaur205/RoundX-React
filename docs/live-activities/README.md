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
- El laboratorio pasa muestras locales al puente y prueba la cuenta regresiva incluso con la app suspendida. La entrega de muestras nuevas de un evento real en segundo plano necesita integrar una fuente confiable y las actualizaciones de ActivityKit mediante APNs. Ese transporte aún no está conectado. Si las estadísticas finales llegan después del resultado, deben enviarse antes de cerrar el evento para que queden en la tarjeta final.

## Límites técnicos

- **Presentación.** Dynamic Island usa fondo negro en ambos temas. La pantalla de bloqueo adapta su fondo y sus colores al aspecto efectivo. Las vistas de Xcode permiten comprobar el espacio disponible. [Guía de diseño de Apple](https://developer.apple.com/design/human-interface-guidelines/live-activities#Specifications)
- **Reloj y sincronización.** El contrato recibe el instante de medición, segundos restantes, estado del reloj y fecha de caducidad. SwiftUI actualiza el texto dentro del intervalo de la muestra. Al llegar a cero, el cambio de round depende de la siguiente muestra. Pausas, descanso y valores desconocidos viajan en el contrato. El puente rechaza actualizaciones anteriores al último estado aplicado. [Temporizador de SwiftUI](https://developer.apple.com/documentation/swiftui/text/init(timerinterval:pausetime:countsdown:showshours:))
- **Frecuencia.** El laboratorio usa actualizaciones locales. La extensión carece de acceso a red. Una futura integración podría enviar muestras cada 10 s según la frescura del proveedor. Las actualizaciones remotas requieren APNs de ActivityKit y un token o canal. iOS puede limitar la frecuencia y la persona puede desactivar las actualizaciones frecuentes. [Actualizaciones de ActivityKit por APNs](https://developer.apple.com/documentation/activitykit/starting-and-updating-live-activities-with-activitykit-push-notifications)
- **Carga y duración.** ActivityKit admite hasta 4 KB combinados de atributos y estado. El puente valida hasta 3.5 KiB de JSON para dejar margen a los metadatos. Una actividad está activa un máximo de ocho horas. Apple puede conservar el resultado en bloqueo hasta cuatro horas más según la política de retirada. [Restricciones de ActivityKit](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities)

## Archivo

Los prototipos [claro](./prototipo-light.png) y [oscuro](./prototipo-dark.png) de la primera versión se conservan como referencia histórica. Aquellas láminas usaron las fotografías de Wikimedia acreditadas en [assets/fixtures](../../assets/fixtures/README.md).
