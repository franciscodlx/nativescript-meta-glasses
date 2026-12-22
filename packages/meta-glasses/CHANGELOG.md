# @franciscodlxdev/nativescript-meta-glasses

## Sin publicar

- Vista en vivo: `startPreview()` / `stopPreview()` / `addFrameListener()` mandan JPEG pequeños del stream de la cámara (fps acotados, frames descartados en vez de encolados, base64 opcional). Probada con lentes reales en iPhone y en el emulador de Android.
- Android: el puente agrega `FrameListener`; tras cambiar el código nativo, `ns clean` evita que el CLI reutilice el AAR viejo del plugin.

## 0.1.0

- Primera versión: lentes Ray-Ban Meta en NativeScript (Angular, Vue o TypeScript) sobre Meta Wearables Device Access Toolkit (iOS 1.1.0 por Swift Package Manager, Android 1.1.1), con la misma API y códigos de error que rn-meta-glasses, flutter_meta_glasses y capacitor-meta-glasses.
- Registro con Meta AI, permiso de cámara, fotos con recuperación automática, estado en vivo, ruta de audio, lentes simulados en debug y logs de diagnóstico.
