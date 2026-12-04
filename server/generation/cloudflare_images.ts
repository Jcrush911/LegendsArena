// Cloudflare Workers AI image generation. This provider intentionally
// implements only the 2D side: 3D reconstruction, rigging and animation
// still require a separate provider such as Tripo.
import { randomUUID } from 'node:crypto';
import {
  CLIP_ROLES,
  type ClipChoice,
  type ClipRole,
  GenerationError,
  type GenerationProvider,
  type ProviderAsset,
  type RigType,
  type WeaponFamily,
} from './provider';

const MODEL = '@cf/black-forest-labs/flux-1-schnell';
const API = 'https://api.cloudflare.com/client/v4/accounts';

export interface CloudflareImagesOptions {
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export class CloudflareImages implements GenerationProvider {
  readonly id = 'cloudflare-workers-ai';
  readonly editsImages = false;
  private readonly http: typeof fetch;
  private readonly now: () => number;

  constructor(
    private readonly accountId: string,
    private readonly apiToken: string,
    options: CloudflareImagesOptions = {},
  ) {
    this.http = options.fetchImpl ?? fetch;
    this.now = options.now ?? Date.now;
  }

  async generate2D(req: { prompt: string; image?: string | { data: Uint8Array; name: string }; tPose?: boolean }): Promise<ProviderAsset> {
    const response = await this.http(`${API}/${encodeURIComponent(this.accountId)}/ai/run/${MODEL}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.apiToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ prompt: req.prompt.slice(0, 2048), steps: 4 }),
    });
    const body = await response.text();
    if (!response.ok) {
      throw new GenerationError(`Cloudflare image generation failed (${response.status}): ${body.slice(0, 240)}`);
    }
    let parsed: { success?: boolean; result?: { image?: string }; errors?: { message?: string }[] };
    try {
      parsed = JSON.parse(body);
    } catch {
      throw new GenerationError('Cloudflare returned an invalid image response');
    }
    const encoded = parsed.result?.image;
    if (!encoded) {
      const reason = parsed.errors?.map((e) => e.message).filter(Boolean).join('; ');
      throw new GenerationError(reason || 'Cloudflare returned no image');
    }
    const at = this.now();
    const taskId = `cf-${at}-${randomUUID()}`;
    return {
      taskId,
      url: `data:image/jpeg;base64,${encoded}`,
      provenance: { provider: this.id, model: MODEL, at, taskId },
    };
  }

  async imageTo3D(): Promise<ProviderAsset> {
    throw new GenerationError('3D generation needs a separate Tripo API key');
  }

  async rig(_req: { modelTaskId: string; rigType: RigType }): Promise<ProviderAsset> {
    throw new GenerationError('3D rigging needs a separate Tripo API key');
  }

  clipChoices(): Readonly<Record<ClipRole, readonly ClipChoice[]>> {
    return Object.fromEntries(CLIP_ROLES.map((role) => [role, []])) as Record<ClipRole, ClipChoice[]>;
  }

  clipDefaults(_family: WeaponFamily): Readonly<Record<ClipRole, string>> {
    return Object.fromEntries(CLIP_ROLES.map((role) => [role, role])) as Record<ClipRole, string>;
  }

  async animate(): Promise<ProviderAsset> {
    throw new GenerationError('3D animation needs a separate Tripo API key');
  }
}
