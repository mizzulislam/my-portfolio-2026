// Load the official controller only after the visitor chooses the playlist.
type SpotifyController = {
  addListener(event: "playback_update", listen: (event: { data: { isPaused: boolean } }) => void): void;
  pause(): void;
  resume(): void;
  destroy(): void;
};

type SpotifyApi = {
  createController(
    target: HTMLElement,
    options: { uri: string; width: string; height: number },
    ready: (controller: SpotifyController) => void,
  ): void;
};

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyApi) => void;
  }
}

let pending: Promise<SpotifyApi> | undefined;

export function loadSpotifyApi() {
  if (!pending) {
    pending = new Promise<SpotifyApi>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://open.spotify.com/embed/iframe-api/v1";
      script.async = true;
      window.onSpotifyIframeApiReady = resolve;
      script.onerror = () => {
        script.remove();
        pending = undefined;
        reject(new Error("Spotify iframe API unavailable"));
      };
      document.body.appendChild(script);
    });
  }
  return pending;
}

export function mountPlaylist(
  host: HTMLElement,
  id: string,
  onPlayback: (playing: boolean) => void,
  onUnavailable: () => void,
) {
  let disposed = false;
  let controller: SpotifyController | undefined;
  let active = false;

  loadSpotifyApi().then(api => {
    if (disposed) return;
    const target = document.createElement("div");
    host.replaceChildren(target);
    api.createController(target, { uri: "spotify:playlist:" + id, width: "100%", height: 352 }, player => {
      if (disposed) {
        player.destroy();
        return;
      }
      controller = player;
      player.addListener("playback_update", ({ data }) => {
        // An idle playlist also reports paused. Keep it visible for song selection.
        const next = !data.isPaused;
        if (disposed || active === next) return;
        active = next;
        onPlayback(active);
      });
    });
  }).catch(() => {
    if (!disposed) onUnavailable();
  });

  return {
    toggle() {
      if (active) controller?.pause();
      else controller?.resume();
    },
    destroy() {
      disposed = true;
      controller?.destroy();
    },
  };
}
