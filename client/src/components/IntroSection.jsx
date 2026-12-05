import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState, useRef, useEffect } from 'react';

export default function IntroSection({ scrollToSection }) {
  const { t } = useLanguage();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSoundPrompt, setShowSoundPrompt] = useState(false);

  const videoRef = useRef(null);
  const theaterRef = useRef(null);
  const timelineRef = useRef(null);
  const isDraggingRef = useRef(false);
  const controlsTimeoutRef = useRef(null);
  const wasPlayingRef = useRef(true);
  const lastTimeRef = useRef(0);
  const isInView = useRef(false);

  // Format seconds to mm:ss
  const formatTime = (secs) => {
    if (isNaN(secs) || secs < 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const theater = theaterRef.current;
    let observer = null;
    let hasAttemptedAutoplay = false;
    let soundPromptTimer = null;

    const startMutedAutoplay = (video) => {
      if (!video || hasAttemptedAutoplay) return;
      hasAttemptedAutoplay = true;
      video.volume = 1;
      video.muted = true;
      video.play()
        .then(() => {
          video.muted = false;
          video.volume = 1;
          setIsMuted(false);
          soundPromptTimer = window.setTimeout(() => {
            if (video.muted) setShowSoundPrompt(true);
          }, 150);
        })
        .catch(() => {});
    };

    // Keep playback reliable while the video is visible and defer initial play
    // until near the viewport so it does not compete with above-the-fold LCP.
    if (theater) {
      observer = new IntersectionObserver(
        ([entry]) => {
          const v = videoRef.current;
          if (!v) return;
          if (document.fullscreenElement || document.webkitFullscreenElement) {
            v.volume = 1.0;
            return;
          }
          const ratio = entry.intersectionRatio;
          isInView.current = ratio >= 0.05;
          if (document.hidden) return;
          if (isInView.current) {
            if (!hasAttemptedAutoplay) {
              startMutedAutoplay(v);
            } else if (wasPlayingRef.current && v.paused) {
              v.play().catch(() => {});
            }
          } else {
            if (!v.paused) {
              v.pause();
              setIsPlaying(false);
            }
          }
          v.volume = 1.0;
        },
        {
          root: null,
          rootMargin: '50px 0px',
          threshold: [0, 0.05, 0.1, 0.3, 0.6, 0.9, 1.0],
        }
      );
      observer.observe(theater);
    }

    const handleVisibilityChange = () => {
      const v = videoRef.current;
      if (!v) return;
      if (document.hidden) {
        v.pause();
        setIsPlaying(false);
      } else {
        if (wasPlayingRef.current && isInView.current) {
          v.play().catch(() => {});
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleFullscreenChange = () => {
      setIsFullscreen(
        !!(document.fullscreenElement || document.webkitFullscreenElement)
      );
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

    return () => {
      if (observer) observer.disconnect();
      if (soundPromptTimer) window.clearTimeout(soundPromptTimer);
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Autohide controls on idle
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
      }
    }, 2800);
  };

  const handleVideoInteraction = () => {
    const vid = videoRef.current;
    if (vid?.muted) {
      vid.muted = false;
      vid.volume = 1;
      setIsMuted(false);
      setShowSoundPrompt(false);
      vid.play().catch(() => {});
      return;
    }
    togglePlay();
  };

  const enableSound = (e) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = false;
    vid.volume = 1;
    setIsMuted(false);
    setShowSoundPrompt(false);
    vid.play().catch(() => {});
  };

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      wasPlayingRef.current = true;
      vid.play().catch(() => {});
    } else {
      wasPlayingRef.current = false;
      vid.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const toggleFullscreen = () => {
    const el = theaterRef.current;
    if (!el) return;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
  };

  const seekToClientX = (clientX) => {
    const vid = videoRef.current;
    const timeline = timelineRef.current;
    if (!vid || !timeline || !duration) return;
    const rect = timeline.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const nextTime = percent * duration;
    vid.currentTime = nextTime;
    lastTimeRef.current = nextTime;
    setCurrentTime(nextTime);
  };

  const handleTimelinePointerDown = (e) => {
    e.preventDefault();
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    seekToClientX(e.clientX);
  };

  const handleTimelinePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    seekToClientX(e.clientX);
  };

  const handleTimelinePointerUp = (e) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const skipBy = (delta) => {
    const vid = videoRef.current;
    if (!vid) return;
    const maxTime = duration || vid.duration || 0;
    const nextTime = Math.max(0, Math.min(maxTime, vid.currentTime + delta));
    vid.currentTime = nextTime;
    lastTimeRef.current = nextTime;
    setCurrentTime(nextTime);
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <section
      className="intro-section"
      id="introduction"
      aria-label={t("Brand Introduction Video")}
    >
      <div className="intro-container">
        {/* Section Header */}
        <div className="intro-header">
          <h2 className="intro-title">{t("INTRODUCTION")}</h2>
          <p className="intro-subtitle">
            {t("Take a cinematic tour inside Chaman Knitwear: automated knitting bays, advanced yarn dyeing, and end-to-end wholesale craftsmanship in Ludhiana.")}
          </p>
        </div>

        {/* Cinematic Video Theater */}
        <div
          className={`intro-video-theater ${isFullscreen ? 'is-fullscreen' : ''} ${
            showControls ? 'controls-visible' : 'controls-hidden'
          }`}
          ref={theaterRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => isPlaying && setShowControls(false)}
        >
          {/* Ambient Video Backlight / Glow */}
          <div className="intro-theater-glow" aria-hidden="true" />

          {/* Video Container */}
          <div className="intro-video-box" onClick={handleVideoInteraction}>
            <video
              ref={videoRef}
              className="intro-video-el"
              muted={isMuted}
              loop
              playsInline
              preload="none"
              onTimeUpdate={(e) => {
                if (isDraggingRef.current) return;
                const t = e.currentTarget.currentTime;
                lastTimeRef.current = t;
                setCurrentTime(t);
              }}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={(e) => {
                e.currentTarget.currentTime = 0;
                e.currentTarget.play().catch(() => {});
              }}
            >
              <source src="/hd_introVideo.mp4" type="video/mp4" />
              <source src="/hd_introVideo.webm" type="video/webm" />
              {t("Your browser does not support video playback.")}
            </video>

            {showSoundPrompt && (
              <button type="button" className="intro-sound-prompt" onClick={enableSound}>
                Enable sound
              </button>
            )}

            {/* Dark Vignette Overlay for Depth */}
            <div className="intro-video-vignette" />

            {/* Center Play/Pause Indicator (Fades out when playing) */}
            <div className={`intro-center-play ${!isPlaying ? 'is-visible' : ''}`}>
              <div className="intro-center-play-circle">
                {isPlaying ? (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16" rx="1" />
                    <rect x="14" y="4" width="4" height="16" rx="1" />
                  </svg>
                ) : (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                )}
              </div>
            </div>
          </div>

          {/* Theater Topbar (Seamless Loop Badge) */}
          <div className="intro-theater-topbar">
            <div className="intro-topbar-loop-badge">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="17 1 21 5 17 9" />
                <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                <polyline points="7 23 3 19 7 15" />
                <path d="M21 13v2a4 4 0 0 1-4 4H3" />
              </svg>
              <span>{t("SEAMLESS LOOP")}</span>
            </div>
          </div>

          {/* Interactive Player Controls Bar */}
          <div className="intro-player-controls" onClick={(e) => e.stopPropagation()}>
            {/* Interactive Timeline Scrubber */}
            <div
              ref={timelineRef}
              className="intro-timeline"
              onPointerDown={handleTimelinePointerDown}
              onPointerMove={handleTimelinePointerMove}
              onPointerUp={handleTimelinePointerUp}
              onPointerCancel={handleTimelinePointerUp}
              role="slider"
              aria-label={t("Video scrubber")}
              aria-valuemin="0"
              aria-valuemax={duration}
              aria-valuenow={currentTime}
            >
              <div className="intro-timeline-rail">
                <div
                  className="intro-timeline-progress"
                  style={{ width: `${progressPercent}%` }}
                >
                  <span className="intro-timeline-handle" />
                </div>
              </div>
            </div>

            {/* Bottom Actions Row */}
            <div className="intro-controls-actions">
              {/* Left: Play/Pause & Time */}
              <div className="intro-actions-left">
                <button
                  type="button"
                  className="intro-btn-action"
                  onClick={togglePlay}
                  aria-label={isPlaying ? t("Pause") : t("Play")}
                  title={isPlaying ? t("Pause") : t("Play")}
                >
                  {isPlaying ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  className="intro-btn-action"
                  onClick={() => skipBy(-5)}
                  aria-label={t("Rewind 5 seconds")}
                  title={t("Rewind 5 seconds")}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 17l-5-5 5-5" />
                    <path d="M18 17l-5-5 5-5" />
                  </svg>
                </button>

                <button
                  type="button"
                  className="intro-btn-action"
                  onClick={() => skipBy(5)}
                  aria-label={t("Forward 5 seconds")}
                  title={t("Forward 5 seconds")}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 17l5-5-5-5" />
                    <path d="M6 17l5-5-5-5" />
                  </svg>
                </button>

                <div className="intro-time-display">
                  <span className="intro-time-current">{formatTime(currentTime)}</span>
                  <span className="intro-time-sep">/</span>
                  <span className="intro-time-total">{formatTime(duration)}</span>
                </div>
              </div>

              {/* Right: Sound & Fullscreen */}
              <div className="intro-actions-right">
                <button
                  type="button"
                  className="intro-btn-action"
                  onClick={toggleMute}
                  aria-label={isMuted ? t("Unmute") : t("Mute")}
                  title={isMuted ? t("Unmute") : t("Mute")}
                >
                  {isMuted ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <line x1="23" y1="9" x2="17" y2="15" />
                      <line x1="17" y1="9" x2="23" y2="15" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  className="intro-btn-action"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? t("Exit Fullscreen") : t("Enter Fullscreen")}
                  title={isFullscreen ? t("Exit Fullscreen") : t("Enter Fullscreen")}
                >
                  {isFullscreen ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
