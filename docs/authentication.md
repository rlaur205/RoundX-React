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

- Android: Google Sign-In se validó en la sesión de desarrollo anterior. La información disponible confirma el inicio de sesión, sin detallar cada caso ejecutado.
- iOS: se probó en el simulador iPhone 15 con iOS 27.3, compilación Debug, Firebase Authentication real y Worker y D1 locales. El proyecto local de Xcode utilizó el identificador provisional `com.rlaur205.roundx`, con su propia aplicación registrada en Firebase. La configuración compartida mantiene `com.roundx.mmalive` como identificador predeterminado de iOS. El proyecto local de Xcode y su firma están ignorados por Git.
- En iOS se verificaron el perfil, la validación del token de Firebase y el registro en D1, la renovación forzada del token, la persistencia tras reiniciar, el cierre de sesión y la cancelación del inicio de sesión. Dos solicitudes concurrentes conservaron el mismo ID de RoundX. Las pruebas automatizadas también verificaron el rechazo de sesiones inválidas y de un correo verificado asociado a otro UID.
- Al detener temporalmente el Worker local, la app mostró el error de conexión y conservó la sesión. La acción de reintentar recuperó la misma cuenta. Un favorito simulado y una preferencia se conservaron tras reiniciar, cerrar sesión y eliminar la cuenta. Al finalizar se restauraron los datos locales originales.
- Con autorización expresa se reautenticó y eliminó la cuenta de prueba de iOS. El Worker respondió `204`, Firebase respondió `USER_NOT_FOUND` para la sesión anterior y la fila desapareció de D1 local. La app volvió al modo invitado, también tras reiniciar.
- Pasaron 36 pruebas de frontend, 67 pruebas de backend con Vitest y 6 pruebas adicionales de backend con Node, además de lint y TypeScript. Estas pruebas usaron datos simulados para peleas y no consumieron créditos de Cito. La prueba nativa de Google Sign-In en un iPhone físico queda pendiente.

## Identidad y ampliaciones

- `PUT /v1/account` verifica el token de Firebase para `roundx-d330b` y comprueba que la sesión sigue activa. D1 asigna un UUID de RoundX a cada UID de Firebase. Las restricciones de unicidad evitan duplicados bajo concurrencia y rechazan colisiones de correos verificados. El correo sirve para detectar conflictos, y el UID de Firebase vincula la sesión con su cuenta de RoundX.
- `DELETE /v1/account` requiere volver a confirmar la misma cuenta con Google. El Worker elimina el perfil de D1 y borra el usuario de Firebase. Durante el borrado guarda una huella temporal del UID para impedir que una solicitud concurrente vuelva a crear el perfil. Si Firebase falla después del borrado en D1, selecciona **Eliminar cuenta** otra vez para reanudar. Tras la confirmación de Firebase, la huella vence a las dos horas y se limpia en la siguiente operación de cuentas.
- Para añadir Sign in with Apple, vincula la credencial al mismo usuario de Firebase desde una sesión autenticada. La vinculación conserva el UID aunque Apple use un correo de retransmisión. Las futuras tablas de sincronización pueden usar `users.id` como clave foránea. RevenueCat puede recibir ese mismo UUID de RoundX como su App User ID.
- Cuando se autorice un entorno remoto, crea su base D1, añade el binding `ACCOUNTS_DB` con su ID real, aplica la migración a esa base y configura `FIREBASE_AUTH_API_KEY`. La app usa `EXPO_PUBLIC_ROUNDX_ACCOUNTS_API_URL` o, en su ausencia, `EXPO_PUBLIC_ROUNDX_API_URL`. Usa HTTPS para entornos remotos.

[Verificación de tokens de Firebase](https://firebase.google.com/docs/auth/admin/verify-id-tokens) · [Vinculación de proveedores](https://firebase.google.com/docs/auth/android/account-linking) · [Migraciones de D1](https://developers.cloudflare.com/d1/reference/migrations/)
