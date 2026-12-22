<template>
  <Frame>
    <Page>
      <ActionBar title="nativescript-meta-glasses · Vue" />

      <ScrollView>
        <StackLayout class="page">
          <Label v-if="!MetaGlasses.supported" class="bad" textWrap="true" text="Solo funciona en iOS y Android." />
          <Label v-if="error" class="bad" textWrap="true" :text="error" />

          <StackLayout v-if="status" class="card">
            <Label
              :class="status.ready ? 'badge ok-bg' : 'badge warn-bg'"
              :text="(status.ready ? 'LISTO' : 'FALTA ALGO') + (status.mock ? ' · SIMULADOS' : '')"
            />
            <GridLayout v-for="row in rows" :key="row[0]" columns="*, auto" class="kv">
              <Label :text="row[0]" />
              <Label col="1" class="v" :text="row[1]" />
            </GridLayout>
            <Label class="note" textWrap="true" :text="status.detail" />
          </StackLayout>
          <ActivityIndicator v-else :busy="true" />
          <Label v-if="busy" class="busy" :text="`${busy}…`" />

          <Label class="section" text="1 · Autorizar" />
          <Button class="btn" text="Conectar con Meta AI" :isEnabled="enabled" @tap="act('Registro', () => MetaGlasses.register())" />
          <Button class="btn" text="Permiso de cámara" :isEnabled="enabled" @tap="permission" />

          <Label class="section" text="2 · Usar" />
          <Button class="btn primary" text="Tomar foto" :isEnabled="enabled" @tap="takePhoto" />
          <Button class="btn" text="Medir 5 fotos" :isEnabled="enabled" @tap="benchmark" />
          <Button class="btn" text="Ruta de audio" :isEnabled="enabled" @tap="audio" />
          <Button class="btn" :text="previewing ? 'Detener vista en vivo' : 'Vista en vivo'" :isEnabled="enabled" @tap="togglePreview" />
          <template v-if="previewing && frame">
            <Image :src="frame.uri.replace(/^file:\/\//, '')" stretch="aspectFit" height="260" class="photo" loadMode="sync" />
            <Label class="note" :text="`${frame.width}×${frame.height} · ${liveFps.toFixed(1)} fps · #${frame.seq}`" />
          </template>

          <Label class="section" text="3 · Cerrar" />
          <Button class="btn" text="Cerrar cámara" :isEnabled="enabled" @tap="act('Cerrar cámara', () => closing(MetaGlasses.stopCamera))" />
          <Button class="btn" text="Desconectar" :isEnabled="enabled" @tap="act('Desconectar', () => closing(MetaGlasses.disconnect))" />
          <Button class="btn" text="Quitar autorización" :isEnabled="enabled" @tap="act('Quitar autorización', () => MetaGlasses.unregister())" />

          <Label class="section" text="Sin lentes (solo debug)" />
          <Button
            class="btn"
            :text="status?.mock ? 'Apagar lentes simulados' : 'Usar lentes simulados'"
            :isEnabled="enabled"
            @tap="act('Lentes simulados', () => (status?.mock ? MetaGlasses.disableMock() : MetaGlasses.enableMock()))"
          />

          <template v-if="photo">
            <Image :src="photo.uri.replace(/^file:\/\//, '')" stretch="aspectFit" height="260" class="photo" />
            <Label
              class="note"
              :text="`${photo.width}×${photo.height} (original ${photo.originalWidth}×${photo.originalHeight}) · ${photo.latencyMs} ms`"
            />
          </template>

          <Label class="section" text="Registro" />
          <Label v-for="(entry, i) in log" :key="i" :class="entry.ok ? 'mono' : 'mono bad'" textWrap="true" :text="entry.text" />
        </StackLayout>
      </ScrollView>
    </Page>
  </Frame>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref } from 'nativescript-vue';
import {
  MetaGlasses,
  MetaGlassesError,
  type GlassesFrame,
  type GlassesPhoto,
  type GlassesStatus,
} from '@franciscodlxdev/nativescript-meta-glasses';

const status = ref<GlassesStatus | null>(null);
const error = ref<string | null>(null);
const busy = ref<string | null>(null);
const photo = ref<GlassesPhoto | null>(null);
const log = ref<Array<{ text: string; ok: boolean }>>([]);

const enabled = computed(() => !busy.value && MetaGlasses.supported);
const rows = computed(() => {
  const s = status.value;
  if (!s) return [];
  return [
    ['Registro', s.registration],
    ['Lentes', `${s.devices} vinculados · ${s.activeDevice ? 'listos' : 'no listos'}`],
    ['Permiso cámara', s.cameraPermission],
    ['Sesión', s.session],
    ['Cámara', s.camera],
    ['Actualización', s.updateRequired],
  ];
});

const describe = (e: unknown) => (e instanceof MetaGlassesError ? `${e.code}: ${e.message}` : String(e));

const write = (text: string, ok = true) => {
  const now = new Date();
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
  log.value = [{ text: `${time} ${text}`, ok }, ...log.value].slice(0, 30);
};

async function act(label: string, fn: () => Promise<string | void>) {
  if (busy.value) return;
  busy.value = label;
  try {
    write(`${label}: ${(await fn()) ?? 'OK'}`);
  } catch (e) {
    write(`${label} → ERROR ${describe(e)}`, false);
  } finally {
    busy.value = null;
  }
}

const permission = () =>
  act('Permiso', async () => ((await MetaGlasses.requestCameraPermission()) ? 'granted' : 'denied'));

const takePhoto = () =>
  act('Tomar foto', async () => {
    const p = await MetaGlasses.capturePhoto({ maxSide: 1024 });
    photo.value = p;
    return `${p.width}×${p.height}, ${Math.round(p.bytes / 1024)} KB, ${p.latencyMs} ms (intento ${p.attempts})`;
  });

const benchmark = () =>
  act('5 fotos', async () => {
    const latencies: number[] = [];
    for (let i = 0; i < 5; i++) {
      const p = await MetaGlasses.capturePhoto({ maxSide: 512 });
      latencies.push(p.latencyMs);
      photo.value = p;
    }
    const sorted = [...latencies].sort((a, b) => a - b);
    const avg = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
    return `prom ${avg} ms · p95 ${sorted[sorted.length - 1]} ms · [${latencies.join(', ')}]`;
  });

const audio = () =>
  act('Ruta de audio', async () => {
    const r = await MetaGlasses.getAudioRoute();
    return r ? `${r.output} (${r.outputName || '—'}) · bluetooth: ${r.bluetooth}` : 'no disponible';
  });

let unsubscribe: (() => void) | null = null;

const frame = ref<GlassesFrame | null>(null);
const previewing = ref(false);
const liveFps = ref(0);
let frameTimes: number[] = [];
// Live preview: every frame replaces the previous one; the measured fps is what really arrives.
const stopFrames = MetaGlasses.addFrameListener((f) => {
  const now = Date.now();
  frameTimes = [...frameTimes, now].filter((t) => now - t < 2000);
  liveFps.value = frameTimes.length / 2;
  frame.value = f;
});

const togglePreview = () =>
  previewing.value
    ? act('Vista en vivo', async () => {
        await MetaGlasses.stopPreview();
        previewing.value = false;
        return 'detenida';
      })
    : act('Vista en vivo', async () => {
        await MetaGlasses.startPreview({ fps: 8 });
        previewing.value = true;
        return '8 fps pedidos';
      });

// stopCamera and disconnect end the preview natively too.
const closing = async (fn: () => Promise<void>) => {
  await fn();
  previewing.value = false;
};

onMounted(() => {
  unsubscribe = MetaGlasses.addStatusListener((s) => (status.value = s));
  MetaGlasses.configure().then(
    (s) => (status.value = s),
    (e: unknown) => (error.value = describe(e))
  );
});

onUnmounted(() => {
  unsubscribe?.();
  stopFrames();
});
</script>
