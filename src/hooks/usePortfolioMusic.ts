import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { isPublicSubpagePath } from "../lib/homeReturnState";

export function isMusicControl(event: Event) {
  return event.target instanceof Element && !!event.target.closest("[data-music-toggle]");
}

let musicPlayingState = false;
const musicPlayingListeners = new Set<() => void>();

function setMusicPlayingState(next: boolean) {
  if (musicPlayingState === next) return;
  musicPlayingState = next;
  musicPlayingListeners.forEach((listener) => listener());
}

function subscribeMusicPlaying(listener: () => void) {
  musicPlayingListeners.add(listener);
  return () => {
    musicPlayingListeners.delete(listener);
  };
}

function getMusicPlayingSnapshot() {
  return musicPlayingState;
}

export function useIsMusicPlaying() {
  return useSyncExternalStore(
    subscribeMusicPlaying,
    getMusicPlayingSnapshot,
    () => false,
  );
}

export function usePortfolioMusic(pathname: string) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const playlistToggleRef = useRef<(() => void) | null>(null);
  const userPausedMusicRef = useRef(false);
  const scrollInitiatedMusicRef = useRef(false);
  const pendingActivationAfterScrollRef = useRef(false);
  const targetVolumeRef = useRef(0.25);
  const reverseVolumeModeRef = useRef(false);
  const prevVerticalProgressRef = useRef(0);
  const volumeRafRef = useRef<number | null>(null);

  // No audio on private routes, even when entered with client-side navigation.
  useEffect(() => {
    if (!pathname.startsWith("/admin") && !pathname.startsWith("/login")) return;
    pendingActivationAfterScrollRef.current = false;
    scrollInitiatedMusicRef.current = false;
    audioRef.current?.pause();
    setMusicPlayingState(false);
  }, [pathname]);

  const clampVolume = (value: number) => Math.max(0.25, Math.min(1, value));

  const scheduleVolumeRamp = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audio.volume === targetVolumeRef.current) return;
    if (audio.paused) {
      audio.volume = targetVolumeRef.current;
      return;
    }
    if (volumeRafRef.current !== null) return;

    let lastTime = performance.now();
    const stepRamp = (now: number) => {
      volumeRafRef.current = null;
      const el = audioRef.current;
      if (!el || el.paused) return;
      const target = targetVolumeRef.current;
      const diff = target - el.volume;
      if (Math.abs(diff) <= 0.004) {
        el.volume = target;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const factor = 1 - Math.exp(-12 * dt);
      el.volume = Math.max(0, Math.min(1, el.volume + diff * factor));
      volumeRafRef.current = window.requestAnimationFrame(stepRamp);
    };

    volumeRafRef.current = window.requestAnimationFrame(stepRamp);
  }, []);

  useEffect(() => {
    return () => {
      if (volumeRafRef.current !== null) {
        window.cancelAnimationFrame(volumeRafRef.current);
        volumeRafRef.current = null;
      }
    };
  }, []);

  const attemptScrollPlay = useCallback(() => {
    if (typeof window === "undefined") return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    scrollInitiatedMusicRef.current = true;
    if (userPausedMusicRef.current) return;
    const audio = audioRef.current;
    if (!audio || !audio.paused) return;

    const initialVol = clampVolume(targetVolumeRef.current);
    audio.volume = initialVol;
    audio
      .play()
      .then(() => {
        pendingActivationAfterScrollRef.current = false;
      })
      .catch(() => {
        // Browsers block unmuted audio on bare mouseWheel until a valid user activation occurs.
        pendingActivationAfterScrollRef.current = true;
      });
  }, [pathname]);

  const handleScrollMusicProgress = useCallback(
    ({
      introRatio,
      verticalRatio,
      heroOnly,
    }: {
      introRatio: number;
      verticalRatio: number;
      heroOnly: boolean;
    }) => {
      const clampedVertical = Math.max(0, Math.min(1, verticalRatio));
      const clampedIntro = Math.max(0, Math.min(1, introRatio));

      let nextTarget: number;
      if (heroOnly) {
        reverseVolumeModeRef.current = false;
        nextTarget = clampVolume(0.25 + 0.75 * clampedIntro);
      } else {
        const scrollingUp = clampedVertical < prevVerticalProgressRef.current - 0.004;
        if (scrollingUp && clampedVertical < 0.995) {
          reverseVolumeModeRef.current = true;
        }
        prevVerticalProgressRef.current = clampedVertical;

        if (reverseVolumeModeRef.current) {
          nextTarget = clampVolume(0.25 + 0.75 * clampedVertical);
        } else {
          // Climb 25% -> 100% during Hero scroll intro so volume hits 100% BEFORE leaving Hero for Section 2.
          nextTarget = clampVolume(
            0.25 + 0.75 * Math.max(clampedIntro, clampedVertical),
          );
        }
      }

      targetVolumeRef.current = nextTarget;
      scheduleVolumeRamp();
    },
    [scheduleVolumeRamp],
  );

  // Full 100% default volume on public subpages.
  useEffect(() => {
    if (!isPublicSubpagePath(pathname)) return;
    targetVolumeRef.current = 1;
    scheduleVolumeRamp();
  }, [pathname, scheduleVolumeRamp]);

  // Only fulfill a browser-blocked play request AFTER the visitor already scrolled in Hero.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return;
    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "touchend",
      "keydown",
      "pointerup",
      "click",
    ];

    const retryPendingPlay = (event: Event) => {
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        !pendingActivationAfterScrollRef.current ||
        !scrollInitiatedMusicRef.current ||
        userPausedMusicRef.current
      ) {
        return;
      }
      if (isMusicControl(event)) return;
      const audio = audioRef.current;
      if (!audio || !audio.paused) {
        pendingActivationAfterScrollRef.current = false;
        return;
      }
      audio.volume = clampVolume(targetVolumeRef.current);
      audio
        .play()
        .then(() => {
          pendingActivationAfterScrollRef.current = false;
        })
        .catch(() => {});
    };

    events.forEach((evt) =>
      window.addEventListener(evt, retryPendingPlay, { capture: true, passive: true }),
    );
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, retryPendingPlay, true));
    };
  }, [pathname]);

  // Selecting a different source must also cancel any pending scroll activation.
  const pauseMusic = useCallback(() => {
    userPausedMusicRef.current = true;
    pendingActivationAfterScrollRef.current = false;
    if (audioRef.current && !audioRef.current.paused) audioRef.current.pause();
    setMusicPlayingState(false);
  }, []);

  const toggleMusic = useCallback(() => {
    if (playlistToggleRef.current) {
      playlistToggleRef.current();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      pauseMusic();
    } else {
      pendingActivationAfterScrollRef.current = false;
      userPausedMusicRef.current = false;
      if (audio.error) audio.load();
      audio.volume = clampVolume(targetVolumeRef.current);
      audio.play().catch(() => setMusicPlayingState(audio.paused === false && !audio.error));
    }
  }, [pauseMusic]);

  return {
    audioRef,
    playlistToggleRef,
    setIsMusicPlaying: setMusicPlayingState,
    pauseMusic,
    toggleMusic,
    attemptScrollPlay,
    handleScrollMusicProgress,
  };
}
