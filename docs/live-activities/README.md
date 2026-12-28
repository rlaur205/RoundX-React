# Live Activities de RoundX para iOS

Duelo coloca los retratos enfrentados alrededor del reloj, el progreso de los asaltos y las cuatro comparativas. En bloqueo, la franja inferior reúne el último resultado y el próximo combate. El ganador aparece en verde y el perdedor usa el color de texto principal del tema al 70 % de opacidad. El resultado indica el método y el asalto con formatos como `SUB · R2` o `UD · R5`. El laboratorio usa datos locales simulados.

[Simulación clara](./propuestas/duel-light.png) · [Simulación oscura](./propuestas/duel-dark.png)

## Revisión visual y capturas

- Las dos láminas son **simulaciones de Chromium**, renderizadas a 3× y revisadas visualmente a escala 1:1. Cada lámina indica las dimensiones en puntos para el iPhone de 393×852 pt y muestra ambos encuadres de bloqueo y las tres presentaciones de Dynamic Island. El generador también prueba el encaje a 393 y 430 pt con el primer, último y único combate, el dato caducado, el descanso, el resultado y un combate pendiente.
- [FightActivityPreviews.swift](../../modules/roundx-live-activities/widget/FightActivityPreviews.swift) ofrece las vistas de WidgetKit para revisar las mismas presentaciones de Duelo en Xcode. Las vistas SwiftUI, el laboratorio y las láminas comparten [datos simulados](../../modules/roundx-live-activities/widget/Assets.xcassets/Demo.dataset/demo.json). La simulación usa los mismos PNG del catálogo de Xcode y reproduce la geometría y la paleta con CSS. La tipografía de sistema y el contorno de Dynamic Island se renderizan según el entorno.
- Para regenerar las láminas, ejecuta `node docs/live-activities/render-proposals.mjs` con Chromium en el PATH, o define `ROUNDX_CHROMIUM` con la ruta a su ejecutable.
- En Linux se verificaron el proyecto Xcode generado, el autolinking, la exportación del bundle JavaScript de iOS y la sintaxis Swift. La compilación nativa y las capturas de iOS requieren Xcode o un entorno de compilación y un simulador o iPhone compatibles.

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

1. Abre RoundX con Metro activo. En Safari del iPhone, abre `mmalive:///live-activity-lab`. La ruta está disponible en Debug. Selecciona **Retratos grandes** o **Retratos compactos**.
2. Pulsa **Iniciar · Próximo**, bloquea el teléfono y toca la tarjeta para volver. Pulsa **Actualizar · En directo**. El reloj debe disminuir por su cuenta al volver a bloquear. **Resincronizar · 1:54** debe saltar a la nueva muestra. **Actualizar · Descanso** inicia su propia cuenta regresiva. Tras unos 63 segundos en descanso, la tarjeta debe indicar que está sin actualizar y sustituir el reloj por un guion.
3. Pulsa **Finalizar · Conservar resultado** para ver el resultado en la pantalla de bloqueo. El sistema retira la actividad de Dynamic Island y conserva la tarjeta hasta 15 minutos. **Finalizar · Retirar de inmediato** sirve para una actividad aún activa.
4. En un iPhone con Dynamic Island, vuelve a Inicio para ver el modo compacto y mantén pulsado para expandirlo. Haz coexistir la actividad de RoundX con otra, como un temporizador de Reloj, para revisar el modo mínimo en los dispositivos que lo muestran. Prueba ambos temas en Ajustes.
5. Para capturas en un simulador iOS, usa `xcrun simctl ui booted appearance light` o `dark` para cambiar el tema y `xcrun simctl io booted screenshot captura.png` para obtener una **captura nativa**.

## Límites técnicos

- **Tamaño.** La pantalla bloqueada ocupa 160 pt con cartelera y 129 pt si el combate carece de vecinos. La isla expandida de la simulación mide 158 pt de alto. La referencia de 393×852 pt reserva 371 pt de ancho tanto para bloqueo como para la isla expandida, con 160 pt como máximo de altura. La isla compacta usa 52.33×36.67 pt por lado en ese dispositivo y la mínima cabe en 36.67–45×36.67 pt. El fondo de Dynamic Island es negro en los dos temas. [Guía de diseño de Apple](https://developer.apple.com/design/human-interface-guidelines/live-activities#Specifications)
- **Reloj y sincronización.** El contrato recibe el instante de medición, segundos restantes, estado del reloj y fecha de caducidad. SwiftUI actualiza el texto dentro del intervalo de la muestra. Al llegar a cero, el cambio de round depende de la siguiente muestra. Pausas, descanso y valores desconocidos viajan en el contrato. El puente rechaza actualizaciones anteriores al último estado aplicado. [Temporizador de SwiftUI](https://developer.apple.com/documentation/swiftui/text/init(timerinterval:pausetime:countsdown:showshours:))
- **Frecuencia.** El laboratorio usa actualizaciones locales. La extensión carece de acceso a red. Una futura integración podría enviar muestras cada 10 s según la frescura del proveedor. Las actualizaciones remotas requieren APNs de ActivityKit y un token o canal. iOS puede limitar la frecuencia y la persona puede desactivar las actualizaciones frecuentes. [Actualizaciones de ActivityKit por APNs](https://developer.apple.com/documentation/activitykit/starting-and-updating-live-activities-with-activitykit-push-notifications)
- **Carga y duración.** ActivityKit admite hasta 4 KB combinados de atributos y estado. El puente valida hasta 3.5 KiB de JSON para dejar margen a los metadatos. Una actividad está activa un máximo de ocho horas. Apple puede conservar el resultado en bloqueo hasta cuatro horas más según la política de retirada. [Restricciones de ActivityKit](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities)

## Archivo

Los prototipos [claro](./prototipo-light.png) y [oscuro](./prototipo-dark.png) de la primera versión se conservan como referencia histórica. Aquellas láminas usaron las fotografías de Wikimedia acreditadas en [assets/fixtures](../../assets/fixtures/README.md).
