# @franciscodlxdev/nativescript-meta-glasses

<p align="center"><img src="https://raw.githubusercontent.com/franciscodlx/nativescript-meta-glasses/main/.github/assets/demo.gif" width="260" alt="Demo: lentes simulados, estado LISTO y una foto"></p>

Lentes Ray-Ban Meta en NativeScript (Angular, Vue o TypeScript sin framework), en iOS y Android, con una sola API tipada sobre el [Meta Wearables Device Access Toolkit](https://wearables.developer.meta.com/docs/develop/dat): autorizar la app en Meta AI, permiso de cámara, fotos de lo que ve la persona, ruta de audio y lentes simulados para probar sin hardware.

```ts
import { MetaGlasses } from '@franciscodlxdev/nativescript-meta-glasses';

await MetaGlasses.configure();
await MetaGlasses.register();                 // abre Meta AI y vuelve a tu app
await MetaGlasses.requestCameraPermission();  // se concede dentro de Meta AI
const photo = await MetaGlasses.capturePhoto({ maxSide: 1024 });
image.src = photo.uri.replace('file://', '');
```

`capturePhoto()` abre la sesión y la cámara si no lo están, las deja abiertas para la siguiente foto y se recupera sola si los lentes se desconectan, se pliegan o se pausan.

## Compatibilidad

| Paquete | NativeScript | iOS | Android |
| ------- | ------------ | --- | ------- |
| 0.1.x | ≥ 9 (demos probadas con 9.1) | ≥ 17.2 | ≥ 12 (API 31) |

SDK de Meta: iOS 1.1.0 y Android 1.1.1. Necesitas la app **Meta AI** con los lentes vinculados.

Probado:

- **iOS**: iPhone 17 Pro con Ray-Ban Meta reales (build release, demo de Angular): registro, permiso, fotos (262 ms de promedio con la cámara abierta; la primera, unos 13 s), desconectar y volver a autorizar.
- **Android**: emulador con Android 16 y lentes simulados, en Angular y en Vue. Aún no se ha probado con lentes reales en Android.

El código nativo es el mismo de [rn-meta-glasses](https://github.com/franciscodlx/rn-meta-glasses), [flutter_meta_glasses](https://github.com/franciscodlx/flutter_meta_glasses) y [capacitor-meta-glasses](https://github.com/franciscodlx/capacitor-meta-glasses).

## Instalación

```sh
ns plugin add @franciscodlxdev/nativescript-meta-glasses
```

**Impórtalo antes de que arranque la app**, en `main.ts` (Angular) o `app.ts` (Vue, TypeScript). En iOS el plugin escucha ahí el `openURL` del delegado de la app, por donde Meta AI regresa:

```ts
import '@franciscodlxdev/nativescript-meta-glasses';
```

**iOS**: el SDK de Meta llega por Swift Package Manager: el plugin lo declara y el CLI lo agrega a tu proyecto de Xcode, sin Podfile. El plugin también fija iOS 17.2 y agrega al `Info.plist` los permisos de Bluetooth y red local y los modos en segundo plano. **Android**: el SDK llega por Maven Central (`com.meta.wearable`).

### iOS

`App_Resources/iOS/Info.plist`, con tu esquema:

```xml
<key>MWDAT</key>
<dict>
  <key>AppLinkURLScheme</key><string>miapp://</string>
  <key>MetaAppID</key><string></string>     <!-- vacío = modo desarrollador -->
  <key>ClientToken</key><string></string>
  <key>TeamID</key><string>$(DEVELOPMENT_TEAM)</string>
</dict>
<key>CFBundleURLTypes</key>
<array><dict><key>CFBundleURLSchemes</key><array><string>miapp</string></array></dict></array>
```

Los textos de Bluetooth y red local los pone el plugin; para cambiarlos, declara `NSBluetoothAlwaysUsageDescription` o `NSLocalNetworkUsageDescription` en tu `Info.plist`.

`App_Resources/iOS/app.entitlements` (el CLI lo aplica solo; requieren un App ID explícito, así que compila con `--team-id`):

```xml
<key>com.apple.developer.networking.HotspotConfiguration</key><true/>
<key>com.apple.developer.networking.wifi-info</key><true/>
```

El plugin compila su Swift con **Swift 5** (`SWIFT_VERSION = 5.0` en su `build.xcconfig`): la plantilla de NativeScript usa 4.2 y el `Logger` de Apple no compila ahí.

### Android

`App_Resources/Android/app.gradle`:

```groovy
android {
  defaultConfig {
    minSdkVersion 31
    manifestPlaceholders = [mwdat_application_id: "0", mwdat_client_token: "0"]  // "0" = modo desarrollador
  }
}
```

`App_Resources/Android/src/main/AndroidManifest.xml`, dentro de `<application>` y de `com.tns.NativeScriptActivity`:

```xml
<meta-data android:name="com.meta.wearable.mwdat.APPLICATION_ID" android:value="${mwdat_application_id}" />
<meta-data android:name="com.meta.wearable.mwdat.CLIENT_TOKEN" android:value="${mwdat_client_token}" />

<activity android:name="com.tns.NativeScriptActivity" …>
  <intent-filter>
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="miapp" />
  </intent-filter>
</activity>
```

Los permisos `BLUETOOTH`, `BLUETOOTH_CONNECT` e `INTERNET` los agrega el plugin. `configure()` pide **Dispositivos cercanos** antes de iniciar el SDK, como exige Meta. Compila con **JDK 21**.

### Modo desarrollador y producción

Para desarrollar basta el **modo desarrollador**: Meta AI → Ajustes → tus lentes → Developer Mode. Se activa por cada par de lentes y se apaga solo cuando los lentes actualizan su firmware. Para publicar, registra la app en el [Wearables Developer Center](https://wearables.developer.meta.com/) y usa su `MetaAppID` y `ClientToken`.

## API

| Método | Qué hace |
| --- | --- |
| `configure()` | Inicia el SDK una vez y devuelve el estado. En Android pide Bluetooth primero. |
| `getStatus()` / `addStatusListener(fn)` | Estado actual / aviso con cada cambio; devuelve la función para dejar de escuchar. |
| `register()` / `unregister()` | Abre Meta AI para autorizar (o quitar la autorización de) tu app. |
| `requestCameraPermission()` | `true` si la persona concede la cámara en Meta AI. |
| `capturePhoto(options?)` | JPEG de lo que ve la persona. Abre sesión y cámara si hace falta. |
| `connect()` / `startCamera(options?)` | Abrir antes de tiempo (la primera foto tarda menos). Opcional. |
| `startPreview(opciones)` / `stopPreview()` | Vista en vivo: JPEG pequeños del stream de la cámara (ver abajo). |
| `addFrameListener(fn)` | Cada frame de la vista en vivo; devuelve la función para desuscribirse. |
| `stopCamera()` / `disconnect()` | Cerrar la cámara (ahorra batería y calor en los lentes) / la sesión. También detienen la vista en vivo. |
| `getAudioRoute()` | Por dónde suena y escucha el teléfono. |
| `enableMock(options?)` / `disableMock()` | Lentes simulados, solo en builds debug. |
| `supported` | `false` fuera de iOS y Android (pruebas unitarias, web). |

Todos los avisos y respuestas llegan en el hilo principal, donde corre JavaScript.

### Angular

Con signals no hace falta `NgZone` (las demos usan `provideZonelessChangeDetection`):

```ts
export class HomeComponent implements OnInit, OnDestroy {
  readonly status = signal<GlassesStatus | null>(null);
  private stop?: () => void;

  ngOnInit() {
    this.stop = MetaGlasses.addStatusListener((s) => this.status.set(s));
    MetaGlasses.configure().then((s) => this.status.set(s));
  }

  ngOnDestroy() {
    this.stop?.();
  }
}
```

Con zone.js, el aviso de estado llega fuera de la zona de Angular: envuélvelo en `NgZone.run`.

### Vue

```vue
<script lang="ts" setup>
import { onMounted, onUnmounted, ref } from 'nativescript-vue';
import { MetaGlasses, type GlassesStatus } from '@franciscodlxdev/nativescript-meta-glasses';

const status = ref<GlassesStatus | null>(null);
let stop: (() => void) | undefined;

onMounted(() => {
  stop = MetaGlasses.addStatusListener((s) => (status.value = s));
  MetaGlasses.configure().then((s) => (status.value = s));
});
onUnmounted(() => stop?.());
</script>
```

### Opciones y resultados

Opciones de `capturePhoto` (todas opcionales):

| Opción | Por defecto | |
| --- | --- | --- |
| `maxSide` | `1024` | Lado mayor del JPEG devuelto en px; los lentes entregan 1080×1440. |
| `jpegQuality` | `0.7` | 0–1. |
| `includeBase64` | `false` | Devuelve también `base64` (para mandarlo a un modelo de visión). |
| `retries` | `1` | Reintentos si los lentes pierden la foto. |
| `quality` / `frameRate` | `'medium'` / `15` | Del stream de la cámara (lo usa la vista previa, no la foto). |
| `timeoutMs` | `20000` | Por paso (sesión, cámara). |

`GlassesPhoto` trae `uri` (`file://`; para `<Image src>` quítale el prefijo), `width`, `height`, `bytes`, `originalWidth`, `originalHeight`, `latencyMs` (medido en nativo, incluye abrir la cámara), `timestamp`, `attempts` y `base64` si lo pediste.

`GlassesStatus` trae `ready` (registrada + permiso + lentes listos + sin actualizaciones), `registration`, `devices`, `activeDevice`, `session`, `camera`, `cameraPermission`, `updateRequired`, `mock` y `detail`: qué falta, en una frase que la persona puede resolver.

`getAudioRoute()` solo informa: con los lentes conectados verás `BluetoothA2DPOutput` (sonido por las bocinas de los lentes) o `BluetoothHFP` en una llamada o app de voz, cuando también se usa su micrófono.

### Vista en vivo

```ts
const stop = MetaGlasses.addFrameListener((f) => frame.set(f));
await MetaGlasses.startPreview({ fps: 8 });
// <Image [src]="frame.uri.replace('file://', '')" loadMode="sync">
await MetaGlasses.stopPreview();
```

Los frames se descartan, nunca se encolan: si tu app no alcanza a pintarlos, recibes menos, no con retraso. Puedes tomar fotos sin detenerla, y si la cámara se reabre (por ejemplo, tras reconectar) sigue sola. Cada frame trae `uri` (archivo temporal; se conservan los últimos 30), `width`, `height`, `bytes`, `seq` y `timestamp` (y `base64` si lo pediste). Con lentes reales en un iPhone 17 Pro, 8 fps pedidos llegan como 6.5–7 fps de 270×480 y ~15–17 KB. Es una vista previa en JPEG, no video: para grabar o mostrar video a 30 fps hace falta decodificar el stream nativo.

Opciones: `fps` (1–15, por defecto 5), `maxSide` (480), `jpegQuality` (0.5), `includeBase64` (false), y las del stream de `capturePhoto` (`quality`, `frameRate`, `timeout`).

### Errores

Todo rechaza con `MetaGlassesError` y su `code`:

| Código | Cuándo | Qué hacer |
| --- | --- | --- |
| `NOT_SUPPORTED` | Fuera de iOS y Android (`configure()` y `getStatus()` no fallan: devuelven un estado sin soporte) | Revisa `MetaGlasses.supported` |
| `NOT_CONFIGURED` | Falta el bloque `MWDAT` | Revisa la configuración |
| `BLUETOOTH_DENIED` | Android: negaron Dispositivos cercanos | Vuelve a llamar `configure()` |
| `NOT_REGISTERED` / `REGISTRATION_FAILED` | La app no está autorizada en Meta AI | `register()` |
| `PERMISSION_DENIED` | Sin permiso de cámara | `requestCameraPermission()` |
| `NO_DEVICE` | Lentes apagados, plegados, sin enlace o usados por otra app | Muestra `status.detail` |
| `UPDATE_REQUIRED` | Firmware, app de los lentes o SDK desactualizado | Ver `status.updateRequired` |
| `DEVICE_HEALTH` | Lentes calientes o sin batería | Espera y reintenta |
| `SESSION_FAILED` / `CAMERA_FAILED` / `CAPTURE_FAILED` | El SDK no pudo abrir o entregar | Reintenta; `message` trae el detalle del SDK |
| `TIMEOUT` | No hubo respuesta a tiempo | Reintenta |
| `BUSY` | Ya hay una foto o una solicitud de permiso en curso | Espera |
| `NO_ACTIVITY` | Android sin pantalla en primer plano | Llama desde la UI |
| `MOCK_UNAVAILABLE` | `enableMock()` fuera de debug | Solo en debug |

Ninguna llamada se queda esperando para siempre: además de los límites nativos, cada una tiene un tope en JavaScript que rechaza con `TIMEOUT`.

## Lentes simulados

En builds debug, `enableMock()` empareja unos Ray-Ban Meta virtuales del MockDeviceKit de Meta, ya registrados y con permiso de cámara. La foto es una imagen de muestra (o la tuya: `enableMock({ imageUri: 'file:///…' })`). Funciona en el simulador de iOS y en el emulador de Android. En release, `enableMock()` rechaza con `MOCK_UNAVAILABLE`.

Cómo queda fuera de release: en **Android**, MockDeviceKit es `debugImplementation` de tu app (el CLI compila el plugin siempre en release, así que el plugin comprueba en tiempo de ejecución que la app sea debug y que el kit exista); la foto y el video de muestra (66 KB) sí viajan en el AAR. En **iOS**, el código que lo usa se compila solo en debug, pero el framework `MWDATMockDevice` sigue embebido en el build release, como en las otras librerías.

## Cosas que conviene saber

Lo aprendido al probar con lentes reales:

- **Una sola app a la vez.** Solo una app que use el toolkit puede usar los lentes ([documentado por Meta](https://github.com/meta/meta-wearables-dat-ios/tree/main/samples/BirdSpotter)). Si otra está autorizada o abierta, la tuya verá 0 lentes y el permiso no se podrá pedir: `requestCameraPermission()` espera hasta 5 s a que aparezcan y, si no, falla con `NO_DEVICE` y `detail` lo explica. Cierra la otra app o quítale la autorización.
- **Tras autorizar, Meta AI tarda unos segundos en mostrar los lentes.** Por eso `requestCameraPermission()` espera hasta 5 s a que `status.devices` sea mayor que 0 antes de fallar con `NO_DEVICE`.
- **La cámara usa la red Wi-Fi de los lentes.** Al transmitir, el teléfono se cambia a esa red: `ns run` (debug con LiveSync) pierde la conexión con tu Mac. Prueba con lentes reales en **release** (o con lentes simulados en debug).
- **La primera foto tarda**: abre sesión, cámara y la red de los lentes. Llama `startCamera()` antes si sabes que vas a necesitar fotos.
- **Cierra la cámara** cuando no la uses (`stopCamera()`): mantenerla abierta gasta batería y calienta los lentes.
- **Quitar la autorización también quita el permiso de cámara**: tras `register()` hay que volver a `requestCameraPermission()`.
- **Si algo no cuadra, mira la consola.** El plugin registra cada error (con el detalle del SDK) y cada cambio de registro, sesión y cámara: en iOS con el subsistema `dev.franciscodlx.meta-glasses` (Console.app, o `xcrun devicectl device process launch --console` con `DEVICECTL_CHILD_OS_ACTIVITY_DT_MODE=YES`), en Android con la etiqueta `MetaGlasses` de Logcat.

## Licencia

MIT. Los frameworks y artefactos de Meta Wearables DAT tienen su propia licencia ([iOS](https://github.com/meta/meta-wearables-dat-ios/blob/main/LICENSE), [Android](https://github.com/meta/meta-wearables-dat-android/blob/main/LICENSE)); este paquete no los redistribuye.

Proyecto independiente: no está afiliado a Meta ni respaldado por Meta. "Ray-Ban Meta" y "Meta AI" son marcas de sus dueños.
