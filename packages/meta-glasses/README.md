# @franciscodlxdev/nativescript-meta-glasses

Lentes Ray-Ban Meta en NativeScript (Angular, Vue o TypeScript sin framework), en iOS y Android, sobre el [Meta Wearables Device Access Toolkit](https://wearables.developer.meta.com/docs/develop/dat): autorizar la app en Meta AI, permiso de cámara, fotos de lo que ve la persona con recuperación automática, estado en vivo, ruta de audio y lentes simulados para probar sin hardware.

```ts
// main.ts / app.ts: impórtalo antes de arrancar la app (en iOS escucha la vuelta de Meta AI).
import { MetaGlasses } from '@franciscodlxdev/nativescript-meta-glasses';

await MetaGlasses.configure();
await MetaGlasses.register();                 // abre Meta AI y vuelve a tu app
await MetaGlasses.requestCameraPermission();  // se concede dentro de Meta AI
const photo = await MetaGlasses.capturePhoto({ maxSide: 1024 });
image.src = photo.uri.replace('file://', '');
```

Documentación completa en construcción; la API es la misma de [capacitor-meta-glasses](https://github.com/franciscodlx/capacitor-meta-glasses/tree/main/packages/meta-glasses).

Proyecto independiente: no está afiliado a Meta ni respaldado por Meta.
