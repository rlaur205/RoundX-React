# Live Updates de Android

RoundX conserva una sola notificación por ID de evento. La actualización del round, la pausa, el resultado y el paso al siguiente combate reutilizan su identificador. El módulo Kotlin recibe el mismo contrato de datos y el laboratorio usa las mismas muestras simuladas que la versión de iOS. La fuente local de esta etapa es el laboratorio.

Android 16 y posteriores pueden promover la notificación cuando el dispositivo y los ajustes lo permiten. La plantilla del sistema muestra el enfrentamiento, el reloj, los retratos disponibles y el resumen que cabe. Android controla el chip, el color aplicado por el sistema y el número de líneas visibles. Se muestra una notificación estándar antes del comienzo y después del fin del evento. [Live Updates y requisitos de promoción](https://developer.android.com/develop/ui/views/notifications/live-update)

Android 13–15 y los dispositivos que tienen desactivada la promoción usan una notificación persistente expandible. En la vista expandida, Esquinas muestra los retratos, el color por esquina, el reloj naranja en una interrupción, los indicadores de round, las estadísticas disponibles y los combates anterior y siguiente. Los recursos de colores se adaptan al modo claro u oscuro. Una notificación persistente sigue sujeta a los controles de borrado y a los ajustes de privacidad de Android. [Notificaciones personalizadas](https://developer.android.com/develop/ui/views/notifications/custom-notification) · [Controles de Android 14](https://developer.android.com/about/versions/14/behavior-changes-all#non-dismissable-notifications)

El cronómetro lo dibuja Android sin actualizaciones por segundo de JavaScript. RoundX fija el tiempo en cero cuando procesa el vencimiento y espera la confirmación para cambiar de round. Al suspender profundamente el proceso, Android puede retrasar la actualización de la tarjeta estándar al cero. El chip promovido deja de mostrar el cronómetro cuando el tiempo ya no es positivo. RoundX no solicita permisos de alarmas exactas. [Reloj en Live Updates](https://developer.android.com/develop/ui/views/notifications/live-update#status-chips) · [Alarmas inexactas](https://developer.android.com/develop/background-work/services/alarms#set_an_inexact_alarm)

## Laboratorio local

Con una compilación nativa Debug, inicia Metro con datos simulados y abre `mmalive:///android-live-update-lab`. El comando `EXPO_PUBLIC_ROUNDX_MOCK_DATA=1 pnpm android` compila y abre la aplicación cuando el SDK y las herramientas de Gradle del proyecto están disponibles. [Compilaciones nativas con Expo](https://docs.expo.dev/workflow/continuous-native-generation/)

1. Pulsa **Iniciar evento de prueba**, concede el permiso de notificaciones y confirma el inicio. Abre el panel o bloquea el dispositivo. Puedes cambiar de estilo con el evento en marcha desde **Ajustes → Estilo de seguimiento en vivo**.
2. Prueba **Resincronizar · 0:05**, el fin del round y el inicio del siguiente. Interrumpe el combate, corrige el tiempo detenido y reanúdalo. **Dejar caducar la muestra** hace visible el estado sin actualizar.
3. Confirma la victoria por sumisión e inicia el segundo combate. Completa los tres rounds para probar el estado en espera de decisión. El laboratorio permite confirmar una decisión o simular un empate y un combate sin resultado.
4. Pulsa **Confirmar fin del evento**. Android retira la presentación promovida y conserva el último resultado hasta 15 minutos. La acción **Dejar de seguir** permite retirar la notificación desde el panel.

La implementación de Android usa datos locales. El modo simulado de Metro evita solicitudes a Cito desde el resto de la app durante estas pruebas. El transporte remoto por FCM queda para la etapa siguiente.

## Alcance de la verificación

La compilación Debug completa de RoundX se instaló en el Pixel 7a con API 37. El laboratorio cargó por Metro con datos simulados y el sistema confirmó una notificación `PROMOTED_ONGOING` emitida por `com.roundx.mmalive` desde una acción de React Native. Se verificó que el reloj llegaba a cero tras resincronizarlo, que el segundo combate conservaba el resultado anterior y que el fin del evento retiraba la promoción. En modo compatible, el sistema confirmó la tarjeta personalizada persistente durante una interrupción y el laboratorio retiró la actividad al terminar la prueba. La verificación en Android 13–15 está pendiente de una imagen compatible.

Gradle resolvió `org.gradle.toolchains.foojay-resolver-convention:1.0.0` en la versión declarada por React Native y aprovisionó JDK 17 en su caché. La compilación local usó el NDK `27.1.12297006`, CMake `3.30.5` y los Build Tools `36.0.0` ya instalados, con `compileSdk=37` y `targetSdk=36`. El módulo Expo local declara su propia versión para que el autolinking lo incluya en el APK. Las versiones de las dependencias y el Java global permanecieron iguales.

## Estilo de seguimiento en vivo

**Detallado** usa Esquinas por defecto, con retratos por esquina, reloj central, barras y el contexto de cartelera en la tarjeta expandida. En pausa conserva el reloj naranja. El resultado sustituye el reloj por FINAL y muestra el método junto a una flecha hacia el ganador. Cuando el resultado es un empate o un combate sin resultado la flecha se omite.

**Nativo del sistema** usa Rounds con `ProgressStyle`, retrato doble y cronómetro del sistema. Está disponible a partir de Android 16 si Android permite la promoción. Esquinas se usa cuando falta la capacidad de promoción o el estado del evento requiere una notificación estándar. Los cambios de estilo se guardan en Android y vuelven a publicar la misma notificación, conservando ID de evento, muestra, round y cronómetro.

Android muestra la Live Update promovida expandida y no permite contraerla. La tarjeta Esquinas conserva la diferencia entre las vistas contraída y expandida, con el encabezado y fondo administrados por Android. La pantalla de bloqueo queda sujeta a los controles de privacidad y a la política del dispositivo. [Requisitos de Live Updates](https://developer.android.com/develop/ui/views/notifications/live-update) · [Notificaciones personalizadas](https://developer.android.com/develop/ui/views/notifications/custom-notification)

En el Pixel 7a con API 37 se cambió el estilo durante el seguimiento sin crear una segunda notificación. Se desactivó y restauró la promoción desde los ajustes de Android para comprobar el retorno automático a Esquinas. Para revisar ambas tarjetas con el dispositivo bloqueado, se activaron temporalmente el bloqueo por deslizamiento y la lista completa con notificaciones silenciosas. Las capturas están en la carpeta `RoundX` del escritorio.

## Cierre de diseño

La tarjeta contraída usa 10 sp para ambos nombres. Cada combate nuevo conserva el resultado anterior y muestra `—` en cada estadística aún sin confirmar. La tarjeta nativa recibe el idioma seleccionado en RoundX y se vuelve a publicar sin alterar la muestra al cambiarlo. Los textos del sistema, como el diálogo de permisos, siguen el idioma de Android.

La revisión estática usó `api-versions.xml` del SDK local. `DecoratedCustomViewStyle`, las vistas personalizadas y el cronómetro regresivo existen desde API 24. El método de `RemoteViews` que aplica colores existe desde API 31. Esquinas usa estas APIs en Android 13, 14 y 15 y conserva la solicitud de permiso de notificaciones de API 33. Rounds comprueba API 36 y la capacidad de promoción. Las imágenes locales son API 36.1 y 37. La ejecución en Android 13, 14 y 15 queda pendiente. [Permiso de notificaciones](https://developer.android.com/develop/ui/views/notifications/notification-permission) · [Referencia de RemoteViews](https://developer.android.com/reference/android/widget/RemoteViews)

En API 37 se verificó la transición entre combates con estadísticas conocidas y desconocidas, y se comprobaron las traducciones visibles del laboratorio y la notificación en inglés, francés y español. La prueba de cambio de estilo en ambos sentidos confirmó una sola notificación activa y la misma muestra y referencia temporal.
