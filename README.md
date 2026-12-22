# nativescript-meta-glasses

<p align="center">
  <img src=".github/assets/demo.gif" width="280" alt="Demo en Android: lentes simulados, estado LISTO y una foto">
</p>

<p align="center">

[![npm](https://img.shields.io/npm/v/@franciscodlxdev/nativescript-meta-glasses?label=npm&color=cb3837)](https://www.npmjs.com/package/@franciscodlxdev/nativescript-meta-glasses) [![CI](https://github.com/franciscodlx/nativescript-meta-glasses/actions/workflows/ci.yml/badge.svg)](https://github.com/franciscodlx/nativescript-meta-glasses/actions/workflows/ci.yml) [![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)

</p>

**Lentes Ray-Ban Meta en tu app de NativeScript (Angular, Vue o TypeScript sin framework) con una sola API tipada: autoriza con Meta AI, pide la cámara y toma fotos de lo que ve la persona, en iOS y Android.**

Envuelve el [Meta Wearables Device Access Toolkit](https://wearables.developer.meta.com/docs/develop/dat) de iOS y Android. Se encarga de lo que el SDK deja de tu lado: abrir y cerrar sesión y cámara en el orden correcto, recuperarse cuando los lentes se desconectan, se pliegan o se pausan, explicar qué falta en una frase que la persona entiende y no dejar ninguna llamada esperando para siempre.

## Instalación

```sh
ns plugin add @franciscodlxdev/nativescript-meta-glasses
```

Impórtalo en `main.ts` / `app.ts` antes de arrancar la app. En iOS el SDK de Meta llega por Swift Package Manager (lo declara el plugin) y el plugin agrega los permisos de Bluetooth y red local; tu app pone el bloque `MWDAT`, su esquema y los entitlements de Wi-Fi. En Android: `minSdkVersion 31` y dos `meta-data`. Todo está en [`packages/meta-glasses`](packages/meta-glasses).

## Ejemplo mínimo

```ts
import { MetaGlasses, MetaGlassesError } from '@franciscodlxdev/nativescript-meta-glasses';

const status = await MetaGlasses.configure();
if (status.registration !== 'registered') await MetaGlasses.register();
else if (status.cameraPermission !== 'granted') await MetaGlasses.requestCameraPermission();
else {
  try {
    const photo = await MetaGlasses.capturePhoto({ maxSide: 1024 });
    image.src = photo.uri.replace('file://', '');
  } catch (e) {
    if (e instanceof MetaGlassesError) console.warn(e.code, (await MetaGlasses.getStatus()).detail);
  }
}
```

Sin lentes: `MetaGlasses.enableMock()` empareja unos Ray-Ban Meta simulados en builds debug, en el simulador de iOS o el emulador de Android.

<sub>El GIF: `examples/demo` (Angular) en el emulador de Android con lentes simulados. También probado con Ray-Ban Meta reales en un iPhone 17 Pro. Android con lentes reales aún sin probar.</sub>

## Qué hay aquí

| Carpeta | Qué es |
| --- | --- |
| [`packages/meta-glasses`](packages/meta-glasses) | El plugin: Swift sobre Meta Wearables DAT 1.1.0 y Kotlin sobre DAT 1.1.1 (en `platforms/`), API en TypeScript |
| [`examples/demo`](examples/demo) | App de NativeScript + Angular para probar con lentes reales o simulados |
| [`examples/demo-vue`](examples/demo-vue) | La misma app en NativeScript-Vue |

El código nativo es el mismo de [rn-meta-glasses](https://github.com/franciscodlx/rn-meta-glasses), probado ahí con lentes reales. NativeScript no puede llamar directo al SDK (Swift con `async` y corrutinas de Kotlin), así que el plugin agrega un puente pequeño: una llamada con JSON de ida y vuelta.

## Desarrollo

Requiere Node 24, pnpm 12, Xcode y Android SDK con JDK 21.

```sh
pnpm install
pnpm build         # compila el plugin (las demos usan dist/)
pnpm test          # pruebas unitarias (vitest)
pnpm typecheck
pnpm lint
```

Correr las demos, probar con lentes reales (build release: al transmitir, los lentes pasan el teléfono a su Wi-Fi) y cómo se arma el código nativo: [CONTRIBUTING.md](CONTRIBUTING.md). Vulnerabilidades: [SECURITY.md](SECURITY.md).

## La familia

La misma API y los mismos códigos de error en cada plataforma:

| Plataforma | Repositorio |
| ---------- | ----------- |
| React Native (y Expo) | [rn-meta-glasses](https://github.com/franciscodlx/rn-meta-glasses) |
| Flutter | [flutter_meta_glasses](https://github.com/franciscodlx/flutter_meta_glasses) |
| Capacitor / Ionic | [capacitor-meta-glasses](https://github.com/franciscodlx/capacitor-meta-glasses) |
| NativeScript (Angular y Vue) | **este repo** |
| NativePHP Mobile | [nativephp-meta-glasses](https://github.com/franciscodlx/nativephp-meta-glasses) |
| Vue Native (vue-native.dev) | [vue-native-meta-glasses](https://github.com/franciscodlx/vue-native-meta-glasses) |

## Licencia

MIT. El SDK de Meta tiene su propia licencia y no se redistribuye aquí.

Proyecto independiente: no está afiliado a Meta ni respaldado por Meta. "Ray-Ban Meta" y "Meta AI" son marcas de sus dueños.
