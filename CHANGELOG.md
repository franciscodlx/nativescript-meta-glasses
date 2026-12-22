# Changelog

El paquete lleva su historial en `packages/meta-glasses/CHANGELOG.md`; este archivo resume las versiones. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones, [SemVer](https://semver.org/lang/es/).

## Sin publicar

### Agregado

- Vista en vivo: JPEG pequeños del stream de la cámara de los lentes (iOS y Android), probada con lentes reales en iPhone.

## [0.1.0] - Sin publicar

Primera versión de `@franciscodlxdev/nativescript-meta-glasses`.

### Agregado

- Plugin de NativeScript sobre Meta Wearables DAT (iOS 1.1.0 por Swift Package Manager declarado en el plugin, Android 1.1.1): registro con Meta AI, permiso de cámara, sesión, cámara y fotos JPEG con tamaño, calidad y base64 opcional.
- La misma API (`MetaGlasses`) y los mismos códigos de error que rn-meta-glasses, flutter_meta_glasses y capacitor-meta-glasses.
- Puente nativo en Swift (`NSCMetaGlassesBridge`) y Kotlin: una llamada con JSON de ida y vuelta y un aviso de estado.
- El plugin agrega al `Info.plist` los permisos de Bluetooth y red local y los modos en segundo plano, y fija iOS 17.2 y Swift 5.
- Estado en vivo (`addStatusListener`) con un `detail` que explica qué falta.
- Recuperación: sesión en pausa que se reanuda, cámara que se reabre si el stream se cae, sesiones o cámaras colgadas que se cierran y reintentan, y tope de tiempo en cada llamada.
- Permiso de cámara que falla con `NO_DEVICE` (tras esperar hasta 5 s a que aparezcan) cuando la app no ve lentes (otra app del toolkit los usa).
- iOS: cuando los lentes cierran la sesión, el error trae el motivo que anuncia el SDK (por ejemplo `UPDATE_REQUIRED` si la app de los lentes pide actualización) en lugar de un `SESSION_FAILED` genérico; el mensaje de actualización indica Meta AI → Conexiones de apps.
- Ruta de audio (`getAudioRoute`).
- Lentes simulados con MockDeviceKit en builds debug (en Android, el kit solo entra en la app debug).
- La vuelta desde Meta AI la recibe el plugin (delegado de la app en iOS, intent en Android).
- Logs de diagnóstico en Console.app (subsistema `dev.franciscodlx.meta-glasses`) y Logcat (etiqueta `MetaGlasses`).
- Demos de Angular y Vue con prueba de latencia.
