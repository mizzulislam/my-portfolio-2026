export interface CrtMediaSource {
  id: string;
  url: string;
  isVideo?: boolean;
}

export interface CrtCardDraw {
  id: string;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  opacity: number;
}

interface TextureRecord {
  url: string;
  texture: WebGLTexture | null;
  aspect: number;
  ready: boolean;
  failed: boolean;
  videoEl?: HTMLVideoElement;
  cancelled?: boolean;
}

const VERTEX_BODY_SRC = `
  attribute vec2 aPos;
  uniform vec2 uStageSize;
  uniform vec2 uCardCenter;
  uniform vec2 uCardSize;
  varying vec2 vLocal;

  void main() {
    vec2 pixelPos = uCardCenter + aPos * (uCardSize * 0.5);
    vec2 ndc = vec2(
      (pixelPos.x / max(uStageSize.x, 1.0)) * 2.0 - 1.0,
      1.0 - (pixelPos.y / max(uStageSize.y, 1.0)) * 2.0
    );
    gl_Position = vec4(ndc, 0.0, 1.0);
    vLocal = aPos;
  }
`;

const FRAGMENT_BODY_SRC = `
  uniform sampler2D uTex;
  uniform float uHasTex;
  uniform float uTexAspect;
  uniform vec2 uCardSize;
  uniform float uWarp;
  uniform float uOpacity;
  varying vec2 vLocal;

  void main() {
    // True convex CRT barrel projection:
    // Midpoints stay anchored while all 4 edges bow outward cleanly and corners tuck inward (~11%).
    // Quad spans [-1.04, +1.04] so analytic edge feathering never clips at the quad boundary.
    float k = uWarp * 0.28;
    float r2 = dot(vLocal, vLocal);
    vec2 q = vLocal * (1.0 + k * r2) / (1.0 + k);

    // Rounded CRT TV bezel SDF (rCorner = 0 when flat -> crisp sharp rectangle, subtle rounded corners when curved)
    // Analytic subpixel anti-aliasing along all 4 curved edges -> zero vertical seam artifacts
    vec2 pxStep = (2.4 / max(uCardSize, vec2(1.0))) * (1.0 + 1.8 * k);
    float rCorner = uWarp * 0.065;
    vec2 bSize = vec2(1.0 - rCorner);
    vec2 qAbs = abs(q) - bSize;
    float sdf = length(max(qAbs, 0.0)) + min(max(qAbs.x, qAbs.y), 0.0) - rCorner;
    float pxAa = max(pxStep.x, pxStep.y) * 0.85;
    float mask = 1.0 - smoothstep(-pxAa, pxAa, sdf);
    if (mask <= 0.001) discard;

    vec2 uv = q * 0.5 + 0.5;
    vec3 rgb;

    if (uHasTex > 0.5) {
      float cardAspect = uCardSize.x / max(uCardSize.y, 1.0);
      vec2 coverScale = vec2(1.0);
      if (uTexAspect > cardAspect) {
        coverScale.x = cardAspect / max(uTexAspect, 0.001);
      } else {
        coverScale.y = uTexAspect / max(cardAspect, 0.001);
      }
      vec2 sampleUv = clamp((uv - 0.5) * coverScale + 0.5, 0.001, 0.999);
      rgb = texture2D(uTex, sampleUv).rgb;
    } else {
      float grad = clamp(uv.x * 0.55 + uv.y * 0.45, 0.0, 1.0);
      rgb = mix(vec3(0.059, 0.09, 0.165), vec3(0.09, 0.145, 0.329), grad);
    }

    // Subtle 3D curved CRT glass shading proportional to uWarp
    float bevel = smoothstep(0.55, 1.42, r2) * uWarp * 0.24;
    float domeSheen = exp(-r2 * 2.2) * uWarp * 0.075;
    rgb = clamp(rgb * (1.0 - bevel) + vec3(domeSheen), 0.0, 1.0);

    float finalAlpha = mask * uOpacity;
    // Premultiplied alpha output eliminates dark edge halos on white & dark surfaces
    gl_FragColor = vec4(rgb * finalAlpha, finalAlpha);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
}

/**
 * Hardware-accelerated WebGL CRT barrel-distortion carousel renderer.
 * Draws all visible project cards (images or live HTMLVideoElements) in a single
 * sub-millisecond GPU pass at locked 60-120 FPS with clean analytic edge anti-aliasing.
 */
export class CrtCarouselRenderer {
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vbo: WebGLBuffer | null = null;
  private textures = new Map<string, TextureRecord>();
  private stageW = 1;
  private stageH = 1;
  private disposed = false;

  private aPosLoc = -1;
  private uStageSizeLoc: WebGLUniformLocation | null = null;
  private uCardCenterLoc: WebGLUniformLocation | null = null;
  private uCardSizeLoc: WebGLUniformLocation | null = null;
  private uTexLoc: WebGLUniformLocation | null = null;
  private uHasTexLoc: WebGLUniformLocation | null = null;
  private uTexAspectLoc: WebGLUniformLocation | null = null;
  private uWarpLoc: WebGLUniformLocation | null = null;
  private uOpacityLoc: WebGLUniformLocation | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    // Match uniform float precision identically between Vertex & Fragment shaders (GLSL ES 1.00 requirement)
    const highFloatFmt = gl.getShaderPrecisionFormat(
      gl.FRAGMENT_SHADER,
      gl.HIGH_FLOAT,
    );
    const precisionHeader =
      highFloatFmt && highFloatFmt.precision > 0
        ? "precision highp float;\n"
        : "precision mediump float;\n";

    const vs = compileShader(
      gl,
      gl.VERTEX_SHADER,
      precisionHeader + VERTEX_BODY_SRC,
    );
    const fs = compileShader(
      gl,
      gl.FRAGMENT_SHADER,
      precisionHeader + FRAGMENT_BODY_SRC,
    );
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn(
        "CRT WebGL program link error:",
        gl.getProgramInfoLog(program),
      );
      gl.deleteProgram(program);
      return;
    }

    // Padded quad [-1.04, 1.04] prevents curved boundary clipping on all 4 sides
    const quad = new Float32Array([
      -1.04, -1.04,
      1.04, -1.04,
      -1.04, 1.04,
      1.04, 1.04,
    ]);
    const vbo = gl.createBuffer();
    if (!vbo) {
      gl.deleteProgram(program);
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    this.gl = gl;
    this.program = program;
    this.vbo = vbo;

    this.aPosLoc = gl.getAttribLocation(program, "aPos");
    this.uStageSizeLoc = gl.getUniformLocation(program, "uStageSize");
    this.uCardCenterLoc = gl.getUniformLocation(program, "uCardCenter");
    this.uCardSizeLoc = gl.getUniformLocation(program, "uCardSize");
    this.uTexLoc = gl.getUniformLocation(program, "uTex");
    this.uHasTexLoc = gl.getUniformLocation(program, "uHasTex");
    this.uTexAspectLoc = gl.getUniformLocation(program, "uTexAspect");
    this.uWarpLoc = gl.getUniformLocation(program, "uWarp");
    this.uOpacityLoc = gl.getUniformLocation(program, "uOpacity");

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }

  public isReady(): boolean {
    return Boolean(this.gl && this.program && this.vbo && !this.disposed);
  }

  public resize(width: number, height: number, dpr = 1): void {
    if (!this.gl || this.disposed) return;
    const clampedDpr = Math.min(Math.max(dpr, 1), 2);
    const safeW = Math.max(1, Math.round(width));
    const safeH = Math.max(1, Math.round(height));
    this.stageW = safeW;
    this.stageH = safeH;

    const bw = Math.round(safeW * clampedDpr);
    const bh = Math.round(safeH * clampedDpr);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    this.gl.viewport(0, 0, bw, bh);
  }

  public syncSources(sources: CrtMediaSource[]): void {
    if (!this.gl || this.disposed) return;

    const activeIds = new Set(sources.map((s) => s.id));
    for (const [id, rec] of this.textures.entries()) {
      if (!activeIds.has(id)) {
        this.releaseRecord(rec);
        this.textures.delete(id);
      }
    }

    for (const src of sources) {
      const existing = this.textures.get(src.id);
      if (existing && existing.url === src.url) continue;
      if (existing) {
        this.releaseRecord(existing);
        this.textures.delete(src.id);
      }
      if (!src.url) continue;

      const record: TextureRecord = {
        url: src.url,
        texture: null,
        aspect: 16 / 9,
        ready: false,
        failed: false,
      };
      this.textures.set(src.id, record);

      if (src.isVideo || isVideoUrl(src.url)) {
        this.loadVideoTexture(src.url, record);
      } else {
        this.loadImageTexture(src.url, record, "direct");
      }
    }
  }

  public attachVideoElement(id: string, videoEl: HTMLVideoElement | null): void {
    if (!this.gl || this.disposed) return;
    const existing = this.textures.get(id);
    if (!videoEl) {
      if (existing?.videoEl) {
        existing.videoEl = undefined;
      }
      return;
    }
    if (existing) {
      existing.videoEl = videoEl;
      existing.ready = videoEl.readyState >= 2;
      if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
        existing.aspect = videoEl.videoWidth / videoEl.videoHeight;
      }
      return;
    }
    const texture = this.createConfiguredTexture();
    this.textures.set(id, {
      url: videoEl.currentSrc || "",
      texture,
      aspect:
        videoEl.videoWidth > 0 && videoEl.videoHeight > 0
          ? videoEl.videoWidth / videoEl.videoHeight
          : 16 / 9,
      ready: videoEl.readyState >= 2,
      failed: false,
      videoEl,
    });
  }

  public hasAllVisibleTextures(ids: string[]): boolean {
    if (!this.isReady()) return false;
    for (const id of ids) {
      const rec = this.textures.get(id);
      if (rec && !rec.ready && !rec.failed) {
        return false;
      }
    }
    return true;
  }

  private createConfiguredTexture(): WebGLTexture | null {
    const gl = this.gl;
    if (!gl) return null;
    const texture = gl.createTexture();
    if (!texture) return null;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  }

  private loadImageTexture(
    originalUrl: string,
    record: TextureRecord,
    stage: "direct" | "cors-bust" | "proxy" = "direct",
  ): void {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    const retryNext = () => {
      if (this.disposed || record.cancelled) return;
      const isHttp = /^https?:\/\//i.test(originalUrl);
      if (stage === "direct" && isHttp && !originalUrl.includes("wsrv.nl")) {
        this.loadImageTexture(originalUrl, record, "cors-bust");
        return;
      }
      if (
        stage !== "proxy" &&
        isHttp &&
        !originalUrl.includes("wsrv.nl")
      ) {
        this.loadImageTexture(originalUrl, record, "proxy");
        return;
      }
      record.failed = true;
    };

    img.onload = () => {
      if (this.disposed || record.cancelled || !this.gl) return;
      try {
        const texture = this.createConfiguredTexture();
        if (!texture) {
          record.failed = true;
          return;
        }
        this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, 0);
        this.gl.pixelStorei(this.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
        this.gl.texImage2D(
          this.gl.TEXTURE_2D,
          0,
          this.gl.RGBA,
          this.gl.RGBA,
          this.gl.UNSIGNED_BYTE,
          img,
        );
        record.texture = texture;
        record.aspect =
          img.naturalWidth > 0 && img.naturalHeight > 0
            ? img.naturalWidth / img.naturalHeight
            : 16 / 9;
        record.ready = true;
      } catch {
        retryNext();
      }
    };

    img.onerror = retryNext;

    if (stage === "cors-bust") {
      const sep = originalUrl.includes("?") ? "&" : "?";
      img.src = `${originalUrl}${sep}crtgl=1`;
    } else if (stage === "proxy") {
      img.src = `https://wsrv.nl/?url=${encodeURIComponent(originalUrl)}`;
    } else {
      img.src = originalUrl;
    }
  }

  private loadVideoTexture(url: string, record: TextureRecord): void {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";

    video.onloadeddata = () => {
      if (this.disposed || record.cancelled || !this.gl) return;
      const texture = this.createConfiguredTexture();
      if (!texture) {
        record.failed = true;
        return;
      }
      record.texture = texture;
      record.videoEl = video;
      record.aspect =
        video.videoWidth > 0 && video.videoHeight > 0
          ? video.videoWidth / video.videoHeight
          : 16 / 9;
      record.ready = true;
      void video.play().catch(() => {});
    };

    video.onerror = () => {
      record.failed = true;
    };

    video.src = url;
  }

  private releaseRecord(record: TextureRecord): void {
    record.cancelled = true;
    if (record.texture && this.gl && !this.disposed) {
      this.gl.deleteTexture(record.texture);
      record.texture = null;
    }
  }

  public render(cards: CrtCardDraw[], warp: number): void {
    const gl = this.gl;
    if (!gl || !this.program || !this.vbo || this.disposed) return;

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.enableVertexAttribArray(this.aPosLoc);
    gl.vertexAttribPointer(this.aPosLoc, 2, gl.FLOAT, false, 0, 0);

    gl.uniform2f(this.uStageSizeLoc, this.stageW, this.stageH);
    gl.uniform1f(this.uWarpLoc, Math.max(0, Math.min(1, warp)));
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.uTexLoc, 0);

    for (const card of cards) {
      // Frustum cull cards completely outside the stage viewport
      if (
        card.centerX + card.width * 0.55 < 0 ||
        card.centerX - card.width * 0.55 > this.stageW
      ) {
        continue;
      }

      const rec = this.textures.get(card.id);
      let hasTex = 0;
      let aspect = card.width / Math.max(card.height, 1);

      if (rec?.texture && rec.ready) {
        gl.bindTexture(gl.TEXTURE_2D, rec.texture);
        if (rec.videoEl && rec.videoEl.readyState >= 2) {
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            rec.videoEl,
          );
          if (rec.videoEl.videoWidth > 0 && rec.videoEl.videoHeight > 0) {
            rec.aspect = rec.videoEl.videoWidth / rec.videoEl.videoHeight;
          }
        }
        hasTex = 1;
        aspect = rec.aspect;
      }

      gl.uniform2f(this.uCardCenterLoc, card.centerX, card.centerY);
      gl.uniform2f(this.uCardSizeLoc, card.width, card.height);
      gl.uniform1f(this.uHasTexLoc, hasTex);
      gl.uniform1f(this.uTexAspectLoc, aspect);
      gl.uniform1f(this.uOpacityLoc, card.opacity);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const rec of this.textures.values()) {
      if (rec.texture && this.gl) {
        this.gl.deleteTexture(rec.texture);
      }
      rec.cancelled = true;
    }
    this.textures.clear();
    if (this.gl) {
      if (this.vbo) this.gl.deleteBuffer(this.vbo);
      if (this.program) this.gl.deleteProgram(this.program);
    }
    this.vbo = null;
    this.program = null;
    this.gl = null;
  }
}
