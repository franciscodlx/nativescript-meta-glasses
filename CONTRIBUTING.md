# Contribuir

## Preparar el entorno

Requiere Node 24, pnpm 12, Xcode y Android SDK con JDK 21.

```sh
pnpm install
pnpm build       # compila el plugin (las demos usan dist/)
pnpm test        # pruebas unitarias (vitest)
pnpm typecheck
pnpm lint
```

El plugin trae su código nativo en `packages/meta-glasses/platforms`:

- **iOS** (`platforms/ios/src`): el controlador Swift compartido con las otras librerías y `MetaGlassesBridge.swift`, la clase que ve JavaScript (`NSCMetaGlassesBridge`). El SDK de Meta llega por Swift Package Manager: lo declara `packages/meta-glasses/nativescript.config.ts` y el CLI lo agrega al proyecto de la app. `build.xcconfig` fija iOS 17.2, Swift 5 y `DEBUG` en Swift para debug; `Info.plist` agrega Bluetooth, red local y modos en segundo plano.
- **Android** (`platforms/android`): el controlador Kotlin compartido y `MetaGlassesBridge.kt`. El CLI compila la carpeta como un AAR en release con las dependencias de `include.gradle` (no escribas la palabra clave del bloque de dependencias en sus comentarios: el CLI la busca a ciegas). MockDeviceKit es `compileOnly` en el plugin y `debugImplementation` en la app.

El controlador nativo (`GlassesController.swift` / `.kt`) es el mismo de [rn-meta-glasses](https://github.com/franciscodlx/rn-meta-glasses), [flutter_meta_glasses](https://github.com/franciscodlx/flutter_meta_glasses) y [capacitor-meta-glasses](https://github.com/franciscodlx/capacitor-meta-glasses), probado con lentes reales. Si lo cambias aquí, cámbialo también allá.


> **Si cambias el código nativo del plugin** (`platforms/`), el CLI puede reutilizar el AAR anterior y la app falla en tiempo de ejecución (por ejemplo `MetaGlassesBridge.FrameListener is not a constructor`). Limpia y reinstala: `pnpm exec ns clean` en la demo y `pnpm install --force` en la raíz (`ns clean` borra también `node_modules`).

## Correr las demos

```sh
pnpm build
cd examples/demo        # o examples/demo-vue
pnpm exec ns run android   # o ios
```

Si el emulador tiene poco espacio, compila solo su arquitectura: `ns build android --gradleArgs="-Pabis=arm64-v8a"`.

Sin lentes, toca «Usar lentes simulados» (solo debug). Con lentes reales: activa el modo desarrollador en Meta AI (Ajustes → tus lentes → Developer Mode; se apaga tras actualizar el firmware), deja **una sola** app del toolkit autorizada a la vez y prueba en **release**: al transmitir, los lentes pasan el teléfono a su red Wi-Fi.

```sh
cd examples/demo
pnpm exec ns build ios --for-device --release --team-id <TEAM>
xcrun devicectl device install app --device <UDID> platforms/ios/build/Release-iphoneos/demo.app
# Consola con los logs de la librería:
DEVICECTL_CHILD_OS_ACTIVITY_DT_MODE=YES xcrun devicectl device process launch --console --device <UDID> dev.franciscodlx.metaglasses.nsdemo
```

## Antes de enviar

```sh
pnpm lint && pnpm typecheck && pnpm test
pnpm changeset
```

- Commits con [Conventional Commits](https://www.conventionalcommits.org/): `feat(meta-glasses): …`.
- Código y comentarios en inglés; documentación en español.
- Un cambio de comportamiento lleva su prueba.
