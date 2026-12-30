# Cuentas de RoundX

RoundX puede usarse como invitado. Ajustes ofrece Google Sign-In nativo y muestra el nombre, la foto y el correo de la cuenta. Firebase mantiene la sesión en el almacenamiento seguro del dispositivo. Los favoritos y preferencias siguen perteneciendo al dispositivo al iniciar sesión, al cerrar sesión y al borrar la cuenta.

## Configurar Firebase y Google Cloud

1. Abre el proyecto [roundx-d330b en Firebase](https://console.firebase.google.com/project/roundx-d330b/authentication/providers). En **Authentication → Sign-in method**, habilita Google y selecciona el correo de asistencia. En la configuración de Authentication, mantén activada la opción de vincular cuentas que usan el mismo correo.
2. En **Configuración del proyecto → Tus aplicaciones**, abre Android `com.roundx.mmalive` y añade las huellas SHA-1 de cada firma que vas a probar. Obtén la de Debug con `./gradlew signingReport` desde `android/`. Cuando prepares un build de Play, registra también la SHA-1 del certificado de **Play App Signing**. Descarga el `google-services.json` actualizado si usas el flujo existente de notificaciones FCM. Para iniciar sesión, RoundX pasa el cliente web explícitamente a Credential Manager.
3. Registra la app de iOS en el mismo proyecto, con el bundle ID `com.roundx.mmalive` o el que hayas definido en `ROUNDX_IOS_BUNDLE_IDENTIFIER`. Descarga `GoogleService-Info.plist` y copia su `CLIENT_ID`. Si el plist aún no contiene el cliente, comprueba en **Google Auth Platform → Clients** que el cliente OAuth de tipo iOS usa ese bundle ID. El plugin de RoundX deriva e instala el esquema invertido y configura la devolución de Google a la app.
4. En **Google Auth Platform → Clients**, copia el ID del cliente OAuth **Web** que está configurado en el proveedor Google de Firebase. Si la audiencia de OAuth está en **Testing**, añade las cuentas de prueba correspondientes. Conserva el secreto de cliente OAuth en Google Cloud y Firebase.
5. Obtén la clave y el ID de la app de Firebase de los archivos de cada plataforma. Android usa `current_key` y `mobilesdk_app_id` en `google-services.json`. iOS usa `API_KEY` y `GOOGLE_APP_ID` en `GoogleService-Info.plist`. Las claves usadas por el SDK JS deben admitir sus peticiones desde la app nativa y las APIs de Identity Toolkit y Secure Token. Para Wrangler usa una clave del mismo proyecto con acceso a Identity Toolkit.

[Google Sign-In en Android](https://firebase.google.com/docs/auth/android/google-signin) · [Google Sign-In en iOS](https://firebase.google.com/docs/auth/ios/google-signin) · [Configuración de Google en Expo](https://docs.expo.dev/guides/google-authentication/) · [Claves de API de Firebase](https://firebase.google.com/docs/projects/api-keys)

Crea `.env.local` en la raíz.

```dotenv
EXPO_PUBLIC_FIREBASE_API_KEY=<apiKey-de-Firebase>
EXPO_PUBLIC_FIREBASE_APP_ID=<mobilesdk_app_id-de-Android>
EXPO_PUBLIC_FIREBASE_IOS_API_KEY=<API_KEY-del-plist>
EXPO_PUBLIC_FIREBASE_IOS_APP_ID=<GOOGLE_APP_ID-del-plist>
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<cliente-web>.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=<cliente-ios>.apps.googleusercontent.com
EXPO_PUBLIC_ROUNDX_ACCOUNTS_API_URL=http://127.0.0.1:8787
EXPO_PUBLIC_ROUNDX_API_URL=http://127.0.0.1:8787
EXPO_PUBLIC_ROUNDX_MOCK_DATA=1
```

Las variables `EXPO_PUBLIC_*` se integran en el bundle. Reconstruye el binario nativo al configurar OAuth o instalar la integración por primera vez. Para iOS, deja disponible `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` durante prebuild y la instalación de Pods. Los builds locales sin credenciales siguen permitiendo el modo invitado.

## Probar cuentas con Wrangler y D1 locales

Crea `backend/.dev.vars.accounts-local` con `FIREBASE_AUTH_API_KEY=<clave-del-proyecto>`. Desde la raíz ejecuta:

```sh
pnpm --dir backend exec wrangler d1 migrations apply ACCOUNTS_DB --env accounts-local --local
pnpm --dir backend exec wrangler dev --env accounts-local --local --ip 127.0.0.1 --port 8787
```

Wrangler usa D1 local y el identificador de base de datos de prueba definido en el repo. Este entorno expone `/health` y `/v1/account`, y bloquea las rutas de datos de peleas. Las sesiones de Google y Firebase sí son reales, así que usa una cuenta de prueba dedicada al probar la eliminación. El Worker no requiere una cuenta de servicio de Firebase.

En Android, conecta el dispositivo o emulador con Google Play services y ejecuta `adb reverse tcp:8787 tcp:8787`. Para regenerar y compilar Android, ejecuta `pnpm exec expo prebuild --platform android --no-install` y después `pnpm android`. [Compilaciones de desarrollo de Expo](https://docs.expo.dev/guides/google-authentication/)

Al cambiar al Mac, copia `.env.local` y `backend/.dev.vars.accounts-local` junto con el proyecto. Git ignora estos archivos y los archivos de Firebase `GoogleService-Info.plist` y `google-services.json`. Instala las dependencias con `pnpm install --frozen-lockfile` en la raíz y `pnpm --dir backend install --frozen-lockfile`. Aplica la migración y arranca el Worker en una terminal del Mac con los comandos anteriores. Los datos de peleas simulados y la URL local impiden solicitudes a Cito durante estas pruebas. El simulador de iOS puede usar `http://127.0.0.1:8787`. Un iPhone físico requiere un endpoint de pruebas HTTPS accesible desde el dispositivo. Desde la raíz del proyecto, en otra terminal con Xcode disponible, ejecuta:

```sh
set -a
source ./.env.local
set +a
pnpm exec expo prebuild --platform ios --no-install
pnpm ios
```

Exportar las variables en la terminal permite que el autolinking de iOS vea el cliente OAuth durante la instalación de Pods. El plugin de Expo registra el esquema de retorno a partir del cliente de iOS. [Autolinking de Expo](https://docs.expo.dev/modules/autolinking/) · [Configuración de Google Sign-In en iOS](https://react-native-nitro-google-sign-in.github.io/docs/setup/ios/)

Comprueba que puedes abrir la app como invitado, guardar un favorito y cambiar un ajuste. Inicia sesión, cierra y abre la app, verifica el perfil, cierra sesión y confirma que el favorito y el ajuste siguen presentes. Repite el inicio de sesión y verifica que D1 devuelve el mismo ID. Prueba la cancelación de Google, los errores de conexión y la confirmación con otra cuenta. Para probar la eliminación, usa una cuenta de prueba y solicita autorización antes de borrar cualquier cuenta real. Comprueba que desaparezca de Firebase Authentication y D1, y que favoritos y preferencias permanezcan en el dispositivo.

## Resultados de las pruebas nativas

Las pruebas de Android se completaron en `emulator-5554` con Firebase Authentication real y D1 local.

- Inicio de sesión con Google y registro de la cuenta en D1.
- Persistencia de la sesión tras reiniciar la aplicación.
- Cierre de sesión y regreso al modo invitado.
- Nuevo inicio de sesión con el mismo identificador de RoundX.
- Prevención de cuentas duplicadas.
- Renovación del token de Firebase.
- Cancelación del inicio de sesión.
- Error de conexión y recuperación al reintentar.
- Reautenticación y eliminación de la cuenta en Firebase Authentication y D1.
- Conservación de favoritos y preferencias locales.

Las pruebas de iOS se realizaron en el simulador iPhone 15 con iOS 27.3, compilación Debug, Firebase Authentication real y Worker y D1 locales. El proyecto local de Xcode utilizó el identificador provisional `com.rlaur205.roundx`, con su propia aplicación registrada en Firebase. La configuración compartida mantiene `com.roundx.mmalive` como identificador predeterminado de iOS. El proyecto local de Xcode y su firma están ignorados por Git.

- En iOS se verificaron el perfil, la validación del token de Firebase y el registro en D1, la renovación forzada del token, la persistencia tras reiniciar, el cierre de sesión y la cancelación del inicio de sesión. Dos solicitudes concurrentes conservaron el mismo ID de RoundX. Las pruebas automatizadas también verificaron el rechazo de sesiones inválidas y de un correo verificado asociado a otro UID.
- Al detener temporalmente el Worker local, la app mostró el error de conexión y conservó la sesión. La acción de reintentar recuperó la misma cuenta. Un favorito simulado y una preferencia se conservaron tras reiniciar, cerrar sesión y eliminar la cuenta. Al finalizar se restauraron los datos locales originales.
- Con autorización expresa se reautenticó y eliminó la cuenta de prueba de iOS. El Worker respondió `204`, Firebase respondió `USER_NOT_FOUND` para la sesión anterior y la fila desapareció de D1 local. La app volvió al modo invitado, también tras reiniciar.
- En el iPhone 13 mini físico se verificó Google Sign-In con el proyecto Firebase del piloto y su Worker HTTPS. RoundX mostró el perfil y la D1 remota pasó de cero a una cuenta con correo verificado. La compilación usó datos de peleas simulados.
- En el mismo iPhone se verificaron la persistencia de sesión tras cerrar y volver a abrir la app, el regreso al modo invitado al cerrar sesión, la cancelación de Google Sign-In y el reingreso con el mismo UUID en D1. Al reabrir sin conexión, RoundX conservó el perfil y mostró **Reintentar**. Tras recuperar Internet y reintentar, volvió a cargar la misma cuenta.
- Se completó el flujo de reautenticación y borrado de la única cuenta de prueba. Firebase Authentication quedó sin usuarios y D1 quedó sin cuentas, con una marca temporal de finalización para ese UID. El favorito y el modo ahorro de datos se conservaron durante las pruebas y después del borrado.
- El servidor de depuración estaba activo al iniciar desde Xcode y dejó de estarlo al abrir RoundX desde su icono. El dispositivo no registró caídas de RoundX durante las comprobaciones. El texto exacto del aviso del depurador quedó sin identificar.
- Pasaron 36 pruebas de frontend, 67 pruebas de backend con Vitest y 6 pruebas adicionales de backend con Node, además de lint y TypeScript. Estas pruebas usaron datos simulados para peleas y no consumieron créditos de Cito.

### Android físico con el piloto HTTPS

Las pruebas se realizaron mediante ADB en el Xiaomi `M2101K7BL`, con el APK Debug ARM64 `com.roundx.mmalive.authpilot`, el proyecto Firebase `roundx-accounts-pilot`, el Worker HTTPS del piloto y datos simulados de peleas.

- Se verificaron Google Sign-In, la persistencia de la sesión tras un arranque en frío, el cierre de sesión y el regreso al modo invitado al cancelar el selector de Google. El reingreso conservó el UUID de RoundX y el UID de Firebase. La D1 remota mantuvo una sola fila.
- Tras desactivar temporalmente el Wi-Fi y reiniciar la app, el perfil local siguió visible y apareció **Reintentar**. Al restaurar el Wi-Fi y reintentar, RoundX recuperó el perfil y retiró el aviso de conexión.
- Se verificó que el perfil activo era la única cuenta de prueba en D1. Con autorización expresa se seleccionó la misma cuenta en el selector de reautenticación de Google y se completó el borrado. La app volvió al modo invitado y D1 quedó con cero cuentas y una marca de finalización para el UID de prueba. La confirmación de Firebase se comprobó a través del flujo del Worker, que devuelve `204` y completa la marca tras confirmar que el usuario se borró o ya estaba ausente en Firebase Authentication.
- Después del borrado y de un arranque en frío, RoundX seguía en modo invitado. La comparación del almacenamiento local confirmó que se conservaron el favorito simulado Tom Aspinall y los cinco campos de preferencias guardados antes del borrado.
- Pasaron 36 pruebas de frontend, 68 de backend con Vitest y 6 adicionales de backend con Node. Pasaron el lint y las comprobaciones TypeScript del frontend y del backend. Las pruebas usaron la infraestructura del piloto y datos simulados, con cero consumo de Cito.

## Identidad y ampliaciones

- `PUT /v1/account` verifica el token de Firebase para `roundx-d330b` y comprueba que la sesión sigue activa. D1 asigna un UUID de RoundX a cada UID de Firebase. Las restricciones de unicidad evitan duplicados bajo concurrencia y rechazan colisiones de correos verificados. El correo sirve para detectar conflictos, y el UID de Firebase vincula la sesión con su cuenta de RoundX.
- `DELETE /v1/account` requiere volver a confirmar la misma cuenta con Google. El Worker elimina el perfil de D1 y borra el usuario de Firebase. Durante el borrado guarda una huella temporal del UID para impedir que una solicitud concurrente vuelva a crear el perfil. Si Firebase falla después del borrado en D1, selecciona **Eliminar cuenta** otra vez para reanudar. Tras la confirmación de Firebase, el Worker retira el UID de la marca, cuya huella vence a las dos horas. La tarea operativa de reconciliación purga las marcas vencidas en lotes. [Operación en producción](authentication-production.md#operación-de-borrados-pendientes)
- Para añadir Sign in with Apple, vincula la credencial al mismo usuario de Firebase desde una sesión autenticada. La vinculación conserva el UID aunque Apple use un correo de retransmisión. Las futuras tablas de sincronización pueden usar `users.id` como clave foránea. RevenueCat puede recibir ese mismo UUID de RoundX como su App User ID.
- El piloto remoto tiene un plan separado con D1, Firebase y Worker propios. Incluye la configuración de HTTPS y las comprobaciones para Android y iPhone físicos. [Plan del piloto en Cloudflare](authentication-cloudflare.md)

[Verificación de tokens de Firebase](https://firebase.google.com/docs/auth/admin/verify-id-tokens) · [Vinculación de proveedores](https://firebase.google.com/docs/auth/android/account-linking) · [Migraciones de D1](https://developers.cloudflare.com/d1/reference/migrations/)
