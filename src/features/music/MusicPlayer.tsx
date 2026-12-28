import { type ComponentPropsWithoutRef, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowUpRight, ChevronDown, ChevronLeft, ChevronUp, FastForward, Pause, Rewind, X,
} from "lucide-react";
import { useIsMusicPlaying, type usePortfolioMusic } from "../../hooks/usePortfolioMusic";
import { Tooltip } from "../../components/ui/Tooltip";
import { mountPlaylist } from "./spotifyEmbed";
import artwork from "./dalam-dinamika.jpg";
import "./musicPlayer.css";

const playlist = { id: "5qLcalqKIowmwhyEkQW0vy", title: "Tetap di JalanNya Tour Bogor 2026" };
const localTracks = [
  { title: "Gemilang", artist: "Perunggu", artwork, src: "/assets/portfolio/perunggu-gemilang.mp3" },
];
const singleTrack = localTracks.length === 1;

const copy = {
  id: {
    player: "Pemutar musik", controls: "Kontrol musik", shrink: "Kecilkan playlist",
    pause: "Jeda", previous: "Lagu sebelumnya", next: "Lagu berikutnya", progress: "Progres lagu",
    single: "Pilih lagu lain di Spotify",
    playlist: "Buka playlist Spotify", external: "Buka di Spotify", close: "Tutup Spotify",
  },
  en: {
    player: "Music player", controls: "Music controls", shrink: "Minimize playlist",
    pause: "Pause", previous: "Previous track", next: "Next track", progress: "Track progress",
    single: "Choose another song on Spotify",
    playlist: "Open Spotify playlist", external: "Open in Spotify", close: "Close Spotify",
  },
};

type Props = {
  music: ReturnType<typeof usePortfolioMusic>;
  lang: keyof typeof copy;
  pathname: string;
};

type PlaylistView = "open" | "paused" | null;

function PlayerButton({ label, hint = label, offset = 12, ...props }: ComponentPropsWithoutRef<"button"> & {
  label: string;
  hint?: string;
  offset?: number;
}) {
  return (
    <Tooltip side="top" label={hint} offset={offset}>
      <button type="button" aria-label={label} {...props} />
    </Tooltip>
  );
}

function SpotifyPanel({ labels, music, setView, onClose }: {
  labels: typeof copy.id;
  music: Props["music"];
  setView: (view: PlaylistView) => void;
  onClose: () => void;
}) {
  const [small, setSmall] = useState(false);
  const [fallback, setFallback] = useState(false);
  const frameHost = useRef<HTMLDivElement>(null);
  const { playlistToggleRef, setIsMusicPlaying } = music;
  const sizeLabel = small ? labels.playlist : labels.shrink;

  useEffect(() => {
    if (!frameHost.current || fallback) return;
    const player = mountPlaylist(frameHost.current, playlist.id, playing => {
      setIsMusicPlaying(playing);
      setView(playing ? "open" : "paused");
    }, () => setFallback(true));
    playlistToggleRef.current = () => {
      // Restore the controls even when the browser blocks programmatic playback.
      setView("open");
      player.toggle();
    };
    return () => {
      playlistToggleRef.current = null;
      player.destroy();
    };
  }, [fallback, playlistToggleRef, setIsMusicPlaying, setView]);

  return (
    <div className="music-panel music-spotify" data-small={small}>
      <div className="music-controls">
        <Tooltip side="top" label={labels.external} triggerClassName="mr-auto">
          <a href={`https://open.spotify.com/playlist/${playlist.id}`}
            target="_blank" rel="noopener noreferrer" aria-label={labels.external}>
            Spotify <ArrowUpRight size={15} />
          </a>
        </Tooltip>
        <PlayerButton label={sizeLabel} onClick={() => setSmall(!small)}>
          {small ? <ChevronUp /> : <ChevronDown />}
        </PlayerButton>
        <PlayerButton label={labels.close} autoFocus onClick={onClose}>
          <X />
        </PlayerButton>
      </div>
      {fallback ? (
        <iframe
          aria-label={`Spotify · ${playlist.title}`}
          src={`https://open.spotify.com/embed/playlist/${playlist.id}?utm_source=oembed`}
          width="100%" height={352}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      ) : <div ref={frameHost} />}
    </div>
  );
}

export function MusicPlayer({ music, lang, pathname }: Props) {
  const { audioRef, setIsMusicPlaying, pauseMusic } = music;
  const playing = useIsMusicPlaying();
  const [expanded, setExpanded] = useState(false);
  const [spotify, setSpotify] = useState<PlaylistView>(null);
  const [trackIndex, setTrackIndex] = useState(0);
  const track = localTracks[trackIndex];
  const progress = useRef<HTMLProgressElement>(null);
  const dock = useRef<HTMLElement>(null);
  const disc = useRef<HTMLButtonElement>(null);
  const labels = copy[lang];
  const privatePage = pathname.startsWith("/admin") || pathname.startsWith("/login");
  const pauseLabel = labels.pause + " " + track.title;

  function changeTrack(step: number) {
    setTrackIndex(index => (index + step + localTracks.length) % localTracks.length);
  }

  // Only a change of local source should start a new track. The first play
  // still belongs to the scroll trigger or Smart Edge Panel.
  const lastTrack = useRef(track);
  useLayoutEffect(() => {
    if (lastTrack.current === track) return;
    lastTrack.current = track;
    if (progress.current) progress.current.value = 0;
    if (!privatePage && !spotify && playing) {
      audioRef.current?.play().catch(() => setIsMusicPlaying(false));
    }
  }, [track, audioRef, privatePage, spotify, playing, setIsMusicPlaying]);

  useEffect(() => {
    if (!playing || privatePage) setExpanded(false);
    if (privatePage) setSpotify(null);
  }, [playing, privatePage]);

  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: PointerEvent) => {
      if (!dock.current?.contains(event.target as Node)) setExpanded(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [expanded]);

  function closeControls() {
    if (spotify) {
      setSpotify(null);
      setIsMusicPlaying(false);
      return;
    }
    setExpanded(false);
    requestAnimationFrame(() => disc.current?.focus({ preventScroll: true }));
  }

  return (
    <>
      <audio
        ref={audioRef}
        src={track.src}
        loop={singleTrack}
        preload="none"
        onPlaying={event => {
          if (event.currentTarget.paused || privatePage) return;
          setSpotify(null);
          setIsMusicPlaying(true);
        }}
        onPause={event => {
          const audio = event.currentTarget;
          if (audio.paused && !audio.ended && !privatePage && !spotify) pauseMusic();
        }}
        onEnded={() => changeTrack(1)}
        onError={() => setIsMusicPlaying(false)}
        onTimeUpdate={event => {
          const { currentTime, duration } = event.currentTarget;
          if (progress.current && duration > 0) progress.current.value = currentTime / duration;
        }}
      />
      {!privatePage && (playing || spotify !== null) && (
        <aside
          hidden={spotify === "paused"}
          ref={dock}
          className="music-dock"
          aria-label={labels.player}
          data-music-toggle
          data-lenis-prevent
          onKeyDown={event => {
            if (event.key === "Escape" || event.key === " ") event.stopPropagation();
            if (event.key === "Escape") closeControls();
          }}
        >
          {spotify ? (
            <SpotifyPanel labels={labels} music={music} setView={setSpotify} onClose={closeControls} />
          ) : (
            <div
              className="music-panel music-strip"
              data-expanded={expanded}
              onPointerEnter={event => { if (event.pointerType === "mouse") setExpanded(true); }}
              onPointerLeave={event => {
                if (event.pointerType === "mouse" && !event.currentTarget.querySelector(":focus-visible")) {
                  setExpanded(false);
                }
              }}
              onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
              }}
            >
              <button type="button" className="music-tile" ref={disc}
                aria-label={`${labels.controls} · ${track.title}, ${track.artist}`}
                aria-expanded={expanded} aria-controls="music-controls"
                onKeyDown={event => {
                  if (event.key === "Tab" && !event.shiftKey) setExpanded(true);
                }}
                onClick={event => {
                  // Mouse hover already opens the strip. Taps and keyboard activation toggle it.
                  if (event.detail === 0 || (event.nativeEvent as PointerEvent).pointerType !== "mouse") {
                    setExpanded(open => !open);
                  }
                }}>
                <span aria-hidden="true" className="vinyl">
                  <img src={track.artwork} alt="" width="200" height="200" draggable={false} />
                </span>
                <ChevronLeft size={14} strokeWidth={2.5} />
              </button>
              <div id="music-controls" className="music-controls" inert={!expanded}>
                <div className="music-heading">
                  <strong>{track.title}</strong>
                  <span>{track.artist}</span>
                </div>
                <PlayerButton className="music-list" label={labels.playlist}
                  onClick={() => {
                    pauseMusic();
                    setExpanded(false);
                    setSpotify("open");
                  }}>
                  <span className="spotify-icon" aria-hidden="true" />
                </PlayerButton>
                <progress className="music-progress" aria-label={labels.progress} ref={progress} max={1} value={0} />
                <div className="music-transport">
                  <PlayerButton disabled={singleTrack} label={labels.previous} offset={40}
                    hint={singleTrack ? labels.single : undefined} onClick={() => changeTrack(-1)}>
                    <Rewind fill="currentColor" />
                  </PlayerButton>
                  <PlayerButton className="music-play" label={pauseLabel} offset={40} onClick={pauseMusic}>
                    <Pause fill="currentColor" />
                  </PlayerButton>
                  <PlayerButton disabled={singleTrack} label={labels.next} offset={40}
                    hint={singleTrack ? labels.single : undefined} onClick={() => changeTrack(1)}>
                    <FastForward fill="currentColor" />
                  </PlayerButton>
                </div>
              </div>
            </div>
          )}
        </aside>
      )}
    </>
  );
}
