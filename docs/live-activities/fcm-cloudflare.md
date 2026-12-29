# Piloto y despliegue de FCM en Cloudflare

El entorno `android-activity-pilot` prepara el Worker independiente `roundx-api-android-activity-pilot`. Su única cartelera es `roundx-lab-event-android`, tiene Durable Objects y un límite de frecuencia propios y admite hasta cinco instalaciones simultáneas. El acceso a las rutas del piloto requiere que Cloudflare informe una IP autorizada. Los controles `status`, `advance` y `reset` también requieren la clave del laboratorio. La ruta `/health` es pública. [Entornos de Wrangler](https://developers.cloudflare.com/workers/wrangler/environments/) · [Cabeceras de Cloudflare](https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-connecting-ip)

## Resultado del piloto

El 29 de diciembre de 2026 se completaron los 12 pasos simulados con FCM real en un emulador Android 17, API 37, y RoundX Debug 1.0.0. Se confirmó la recepción en primer plano, segundo plano y con el proceso fuera de memoria, en sesiones sucesivas. La última secuencia, ejecutada en primer plano con Rounds, registró una latencia desde la solicitud de avance hasta la recepción de 0,96 a 2,60 segundos, con mediana de 2,28 segundos. Son mediciones de un emulador y una red.

Se verificaron Esquinas y Rounds, el cronómetro, estadísticas, transición entre combates, resultado final y cancelación. Repetir pasos conservó la revisión y una sola tarjeta. En una segunda sesión, la cancelación retiró la suscripción y el servidor rechazó el avance sin seguidores. La promoción de Rounds depende de la capacidad y los ajustes de Android. El cierre del evento vuelve a la tarjeta estándar.

La última ejecución registró 54 invocaciones del Worker, 45,8 ms de CPU y cero errores de ejecución. El Durable Object registró 15 alarmas, 239 filas leídas y 59 escritas en la ventana medida. Las métricas de Cloudflare pueden llegar con retraso y son específicas de esta prueba. El piloto quedó desactivado, con previews desactivadas y cero suscripciones. Android 13–15 y los eventos reales siguen pendientes de pruebas en dispositivos y datos reales.

Al cambiar la URL de Metro, inicia Android en frío. Reabrir la pantalla puede conservar el bundle anterior. La comprobación del origen en el laboratorio evita iniciar el alta cuando se proporciona un origen esperado distinto. Tras reactivar `workers.dev`, espera la propagación y verifica de nuevo los controles autenticados y sin credenciales.

## Secretos

| Worker | Secretos |
| --- | --- |
| Piloto | `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY`, `LIVE_ACTIVITIES_DEMO_KEY`, `FCM_PILOT_ALLOWED_IPS` |
| Eventos reales, tras su aprobación | `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY`, junto con los secretos ya vigentes del Worker principal |

Usa un proyecto Firebase Spark dedicado al piloto y una cuenta de servicio con permiso `cloudmessaging.messages.create` en ese proyecto. La compilación Debug de prueba debe usar el `google-services.json` de ese mismo proyecto. La lista del piloto contiene IP públicas exactas separadas por comas. Incluye la salida del dispositivo de prueba y la del operador. Si la red usa IPv4 e IPv6, registra las direcciones efectivas que ve Cloudflare. [Autenticación de FCM HTTP v1](https://firebase.google.com/docs/cloud-messaging/send/v1-api)

Carga las credenciales como secretos cifrados de Workers. Guarda el archivo de carga y la clave de la cuenta de servicio fuera del repositorio con permisos `600`. El APK solo usa la configuración de cliente de Firebase. Para rotar la cuenta de servicio, crea una clave nueva, comprueba la entrega con una versión que use esa clave y revoca la anterior. `wrangler secret put` activa inmediatamente una nueva versión. `wrangler versions upload --secrets-file` permite preparar una versión para activarla después. [Secretos de Cloudflare](https://developers.cloudflare.com/workers/configuration/secrets/)

## Prueba alojada después de la autorización

1. Verifica el estado actual del Worker principal y registra su versión activa. Confirma que el nombre y las vinculaciones del piloto son independientes. Usa una clave aleatoria de 64 caracteres hexadecimales para los controles.
2. Despliega solo `android-activity-pilot` con `pnpm --dir backend exec wrangler deploy --env android-activity-pilot --secrets-file <archivo-privado>`. Comprueba que la versión declara los cinco secretos del piloto, la URL HTTPS y el modo `demo`. Mantén el proyecto de Firebase y el APK en el grupo de pruebas.
3. Cierra cualquier seguimiento FCM activo del laboratorio anterior. Inicia Metro para el APK Debug con `EXPO_PUBLIC_ROUNDX_MOCK_DATA=1` y con `EXPO_PUBLIC_ROUNDX_API_URL` y `EXPO_PUBLIC_ROUNDX_ANDROID_ACTIVITY_LAB_URL` apuntando a la URL del piloto. Expo incluye las variables públicas en el bundle y Android conserva ese bundle cuando solo se reabre la pantalla. Detén el proceso de la app y vuelve a abrir el laboratorio con el origen HTTPS esperado. Antes de tocar «Iniciar prueba remota FCM», confirma que «Destino FCM» muestra la URL autorizada completa. El parámetro `origin` solo comprueba el destino compilado. Desde una IP ajena, confirma el `404` del snapshot y del alta. Desde una IP permitida, comprueba `401` en el control de avance sin la clave y `404` en las rutas de eventos reales y en el laboratorio APNs. [Variables de entorno de Expo](https://docs.expo.dev/guides/environment-variables/)

   ```sh
   adb shell am force-stop com.roundx.mmalive
   adb shell am start -a android.intent.action.VIEW \
     -d 'mmalive:///android-live-update-lab?origin=https%3A%2F%2Froundx-api-android-activity-pilot.r2volk.workers.dev' \
     -p com.roundx.mmalive
   ```

4. Completa los 12 pasos con al menos 15 segundos entre ellos. Registra la aceptación de FCM y la entrega en Android por separado. Verifica primer plano, segundo plano y proceso fuera de memoria, Esquinas, Rounds, reloj, estadísticas, cambio de combate y resultado final. Repite un paso y compara la tarjeta y la revisión. En una segunda sesión, cancela un seguimiento activo y comprueba cero suscriptores y cero tarjetas.
5. Comprueba la cuota y las métricas de la cuenta, los tiempos de entrega y los errores. Si falla la prueba, detén los avances y desactiva la URL del Worker del piloto. Cuando termine, cierra los seguimientos, verifica cero suscripciones y desactiva el acceso al piloto.

El Worker principal tiene un interruptor independiente, `LIVE_ACTIVITIES_ANDROID_ENABLED`, desactivado por defecto. Su activación para eventos reales requiere una autorización separada. Antes de activarlo, verifica que los secretos vigentes se conservan, revisa las migraciones y el volumen concurrente previsto, y prueba un grupo pequeño con entrega medida. El estado de suscripción reside en un Durable Object compartido por evento. Mantén el interruptor apagado como mecanismo de reversión y registra la versión anterior. [Versiones y despliegues de Workers](https://developers.cloudflare.com/workers/versions-and-deployments/gradual-deployments/)

## Activación futura de eventos reales

La activación requiere autorización específica y una ventana de prueba. El piloto simulado no confirma la calidad ni la frecuencia del feed real de Cito.

1. Revisa la versión activa, las vinculaciones, las migraciones y los secretos existentes del Worker principal. Confirma el presupuesto de Cito y la cuota disponible de Cloudflare. Registra la versión anterior y mantén `LIVE_ACTIVITIES_ANDROID_ENABLED=0` durante la preparación.
2. Configura `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL` y `FCM_PRIVATE_KEY` como secretos del Worker principal, conservando sus demás secretos. Verifica el proyecto Firebase y el paquete de la compilación Android. La carga de secretos puede activar una nueva versión, por lo que debe formar parte del despliegue autorizado.
3. Despliega la versión revisada con `LIVE_ACTIVITIES_MODE=cito` y `LIVE_ACTIVITIES_ANDROID_ENABLED=1`. Prepara la app con `EXPO_PUBLIC_ROUNDX_LIVE_ACTIVITIES=1` y la URL HTTPS del Worker principal. Verifica las rutas, las credenciales FCM y la compatibilidad iOS sin requerir credenciales APNs para Android.
4. Con un grupo reducido, inicia el seguimiento desde la cartelera durante un evento real. Mide aceptación y entrega por separado, frescura de muestras, reloj, estadísticas, transiciones, renovación de tokens, cancelación, caducidad y consumo de Cito y Cloudflare. Comprueba primer plano, segundo plano y proceso fuera de memoria. Amplía solo tras revisar los resultados y el volumen.
5. Para revertir, desactiva `LIVE_ACTIVITIES_ANDROID_ENABLED` o restaura la versión anterior según el incidente. Confirma que cesan las altas Android y revisa las suscripciones y alarmas existentes. Conserva las credenciales y la configuración necesarias para las demás funciones del Worker.

## Seguridad y capacidad

- Workers firma solicitudes OAuth con una cuenta de servicio y reutiliza el token de acceso hasta el último minuto de su vigencia. Una respuesta HTTP `401` invalida el token en caché. FCM HTTP v1 envía datos al FID con restricción del paquete Android. Los secretos, tokens y FID quedan fuera de los registros del piloto. [HTTP v1 de Firebase](https://firebase.google.com/docs/cloud-messaging/send/v1-api)
- La instalación guarda su credencial fuera de las copias de seguridad. El servidor guarda su huella, verifica versiones y limita la suscripción a ocho horas. El cambio de FID sustituye el destino. La baja, la expiración y la respuesta `UNREGISTERED` retiran el FID activo. La deduplicación combina la revisión en Android y el progreso de envío en SQLite. Una alarma puede repetirse, por lo que la revisión evita que una entrega repetida retroceda el estado o genere otra tarjeta. [Gestión de registros de FCM](https://firebase.google.com/docs/cloud-messaging/manage-tokens) · [Alarmas de Durable Objects](https://developers.cloudflare.com/durable-objects/api/alarms/)
- Antes de abrir las altas a usuarios reales, evalúa una prueba de legitimidad de la app y un límite estricto de altas por evento. La credencial de una instalación autentica sus cambios de suscripción. Por sí sola no acredita el origen de la instalación. Los límites por IP e instalación del Worker son aproximados por ubicación. [Rate Limiting de Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- El cronómetro se dibuja en el dispositivo. El servidor evita publicar estados equivalentes y agrupa el envío en lotes de 24 con cuatro solicitudes concurrentes. Cada FID requiere una solicitud a FCM y una actualización de SQLite. Con 10.000 seguidores, un solo estado necesita 417 lotes. Solo el intervalo mínimo entre alarmas supera seis minutos, frente a una vigencia habitual máxima de cinco minutos para una actualización. A esa escala, mide y rediseña la distribución antes de abrir el acceso. [Límites de Workers](https://developers.cloudflare.com/workers/platform/limits/) · [Cuotas de FCM](https://firebase.google.com/docs/cloud-messaging/throttling-and-quotas)

## Coste estimado

Una ejecución del piloto supone hasta 60 envíos con cinco dispositivos y 12 pasos. FCM cuesta US$0. El Worker también puede quedar en US$0 si la cuenta tiene margen en las cuotas gratuitas. [Tarifas de Firebase](https://firebase.google.com/pricing) · [Tarifas de Workers](https://developers.cloudflare.com/workers/platform/pricing/)

La estimación para eventos reales usa cuatro carteleras mensuales, 40 publicaciones por cartelera y seis solicitudes al Worker por seguidor y cartelera. Los envíos se estiman suponiendo que todos siguen todos los pasos. Las solicitudes internas, las alarmas y las operaciones de SQLite se miden aparte.

| Seguidores simultáneos | Solicitudes al Worker al mes | Envíos FCM al mes | Presupuesto mensual de Cloudflare y FCM |
| ---: | ---: | ---: | --- |
| 100 | 2.400 | 16.000 | US$0 si hay margen en Free |
| 1.000 | 24.000 | 160.000 | US$0 si las mediciones caben en Free, US$5 de base en Paid |
| 10.000 | 240.000 | 1.600.000 | Desde US$5 en Paid, con distribución por validar |

Workers Free tiene 100.000 solicitudes diarias. Durable Objects Free incluye cinco millones de filas leídas y 100.000 escritas al día, compartidas por la cuenta. Con 10.000 seguidores y 40 publicaciones se escribirían al menos 400.000 filas de entrega en un día de cartelera. Con 1.000, además de unas 40.000 escrituras de entrega, los recorridos de la tabla y el resto del tráfico pueden agotar la cuota de lecturas. La cifra de Paid es la base si las mediciones se mantienen dentro de lo incluido. Las estimaciones excluyen Cito, Apple e impuestos. [Tarifas de Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) · [Tarifas de Workers](https://developers.cloudflare.com/workers/platform/pricing/)
