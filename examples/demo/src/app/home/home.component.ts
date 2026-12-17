import {
  Component,
  NO_ERRORS_SCHEMA,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { NativeScriptCommonModule } from '@nativescript/angular';
import {
  MetaGlasses,
  MetaGlassesError,
  type GlassesPhoto,
  type GlassesStatus,
} from '@franciscodlxdev/nativescript-meta-glasses';

interface LogEntry {
  at: Date;
  text: string;
  ok: boolean;
}

const percentile = (values: number[], p: number) => {
  const sorted = [...values].sort((a, b) => a - b);
  return (
    sorted[
      Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)
    ] ?? 0
  );
};

@Component({
  selector: 'ns-home',
  templateUrl: './home.component.html',
  imports: [NativeScriptCommonModule, DatePipe],
  schemas: [NO_ERRORS_SCHEMA],
})
export class HomeComponent implements OnInit, OnDestroy {
  readonly supported = MetaGlasses.supported;
  readonly status = signal<GlassesStatus | null>(null);
  readonly error = signal<string | null>(null);
  readonly busy = signal<string | null>(null);
  readonly photo = signal<GlassesPhoto | null>(null);
  readonly log = signal<LogEntry[]>([]);
  private unsubscribe: (() => void) | null = null;

  ngOnInit(): void {
    // Zoneless: signals update the view wherever the native callback lands.
    this.unsubscribe = MetaGlasses.addStatusListener((s) => this.status.set(s));
    MetaGlasses.configure().then(
      (s) => this.status.set(s),
      (e: unknown) => this.error.set(this.describe(e))
    );
  }

  ngOnDestroy(): void {
    this.unsubscribe?.();
  }

  /** file:// URI → path for <Image src>. */
  src(photo: GlassesPhoto): string {
    return photo.uri.replace(/^file:\/\//, '');
  }

  private describe(e: unknown): string {
    return e instanceof MetaGlassesError ? `${e.code}: ${e.message}` : String(e);
  }

  private write(text: string, ok = true): void {
    this.log.update((l) => [{ at: new Date(), text, ok }, ...l].slice(0, 30));
  }

  async act(label: string, fn: () => Promise<string | void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(label);
    try {
      this.write(`${label}: ${(await fn()) ?? 'OK'}`);
    } catch (e) {
      this.write(`${label} → ERROR ${this.describe(e)}`, false);
    } finally {
      this.busy.set(null);
    }
  }

  register = () => this.act('Registro', () => MetaGlasses.register());
  permission = () =>
    this.act('Permiso', async () =>
      (await MetaGlasses.requestCameraPermission()) ? 'granted' : 'denied'
    );

  takePhoto = () =>
    this.act('Tomar foto', async () => {
      const p = await MetaGlasses.capturePhoto({ maxSide: 1024 });
      this.photo.set(p);
      return `${p.width}×${p.height}, ${Math.round(p.bytes / 1024)} KB, ${p.latencyMs} ms (intento ${p.attempts})`;
    });

  benchmark = () =>
    this.act('5 fotos', async () => {
      const latencies: number[] = [];
      for (let i = 0; i < 5; i++) {
        const p = await MetaGlasses.capturePhoto({ maxSide: 512 });
        latencies.push(p.latencyMs);
        this.photo.set(p);
      }
      const avg = Math.round(
        latencies.reduce((a, b) => a + b, 0) / latencies.length
      );
      return `prom ${avg} ms · p95 ${percentile(latencies, 95)} ms · [${latencies.join(', ')}]`;
    });

  audio = () =>
    this.act('Ruta de audio', async () => {
      const r = await MetaGlasses.getAudioRoute();
      return r
        ? `${r.output} (${r.outputName || '—'}) · bluetooth: ${r.bluetooth}`
        : 'no disponible';
    });

  stopCamera = () => this.act('Cerrar cámara', () => MetaGlasses.stopCamera());
  disconnect = () => this.act('Desconectar', () => MetaGlasses.disconnect());
  unregister = () =>
    this.act('Quitar autorización', () => MetaGlasses.unregister());
  toggleMock = () =>
    this.act('Lentes simulados', () =>
      this.status()?.mock ? MetaGlasses.disableMock() : MetaGlasses.enableMock()
    );
}
