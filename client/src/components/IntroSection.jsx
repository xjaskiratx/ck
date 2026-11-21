import React, { useState, useRef, useEffect, useCallback } from 'react';

export default function IntroSection({ scrollToSection }) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(78.68);
  const [fadeOpacity, setFadeOpacity] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const videoRef = useRef(null);
  const theaterRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const rafRef = useRef(null);
  const wasPlayingRef = useRef(true);

  const FADE_DURATION = 2.4; // 2.4s cinematic ease for smooth loop transitions

  // Format seconds to mm:ss
  const formatTime = (secs) => {
    if (isNaN(secs) || secs < 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Continuous frame-accurate loop fading and scroll volume controller
  const updateLoopFade = useCallback(() => {
    const vid = videoRef.current;
    if (vid && vid.duration && !isNaN(vid.duration)) {
      const cur = vid.currentTime;
      const dur = vid.duration;

      let opacity = 1.0;
      if (cur < FADE_DURATION) {
        // Introductory seconds: silky cosine fade-in from 0 to 1
        const p = Math.max(0, Math.min(1, cur / FADE_DURATION));
        opacity = 0.5 * (1 - Math.cos(Math.PI * p));
      } else if (cur > dur - FADE_DURATION) {
        // Ending seconds: silky cosine fade-out from 1 to 0
        const rem = Math.max(0, dur - cur);
        const p = Math.max(0, Math.min(1, rem / FADE_DURATION));
        opacity = 0.5 * (1 - Math.cos(Math.PI * p));
      }

      setFadeOpacity(opacity);
      setCurrentTime(cur);
      setDuration(dur);
    }

    // Reduce video volume when the user has scrolled past the video theater
    const theater = theaterRef.current;
    if (theater && vid) {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (Math.abs(vid.volume - 1.0) > 0.01) {
          vid.volume = 1.0;
        }
      } else {
        const rect = theater.getBoundingClientRect();
        const windowHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
        const MIN_VOL = 0.15; // Soft ambient volume when scrolled away
        const MAX_VOL = 1.0;  // Full volume when in view
        let targetVol = MAX_VOL;

        if (rect.bottom < windowHeight * 0.35) {
          // User has scrolled past the video (theater is exiting or completely above viewport)
          const distancePast = (windowHeight * 0.35) - rect.bottom;
          const fadeRange = windowHeight * 0.65;
          const progress = Math.min(Math.max(distancePast / fadeRange, 0), 1);
          // Silky cosine fade curve from 1 down to 0
          const ease = 0.5 * (1 + Math.cos(Math.PI * progress));
          targetVol = MIN_VOL + ease * (MAX_VOL - MIN_VOL);
        } else if (rect.top > windowHeight * 0.7) {
          // Video is below the viewport (user is above the video)
          const distanceBefore = rect.top - (windowHeight * 0.7);
          const fadeRange = windowHeight * 0.65;
          const progress = Math.min(Math.max(distanceBefore / fadeRange, 0), 1);
          const ease = 0.5 * (1 + Math.cos(Math.PI * progress));
          targetVol = MIN_VOL + ease * (MAX_VOL - MIN_VOL);
        } else {
          // Video is in primary view
          targetVol = MAX_VOL;
        }

        const clamped = Math.max(0, Math.min(1, targetVol));
        if (Math.abs(vid.volume - clamped) > 0.01) {
          vid.volume = clamped;
        }
      }
    }

    rafRef.current = requestAnimationFrame(updateLoopFade);
  }, []);

  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.defaultMuted = true;
      vid.muted = true;
      vid.play().catch(() => {});
    }

    rafRef.current = requestAnimationFrame(updateLoopFade);

    const handleVisibilityChange = () => {
      const vid = videoRef.current;
      if (!vid) return;
      if (document.hidden) {
        wasPlayingRef.current = !vid.paused;
        vid.pause();
        setIsPlaying(false);
      } else {
        if (wasPlayingRef.current) {
          vid.play().catch(() => {});
          setIsPlaying(true);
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
    window.addEventListener('scroll', updateLoopFade, { passive: true });
    window.addEventListener('resize', updateLoopFade, { passive: true });

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      window.removeEventListener('scroll', updateLoopFade);
      window.removeEventListener('resize', updateLoopFade);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, [updateLoopFade]);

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

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setIsPlaying(true);
    } else {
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

  const handleSeek = (e) => {
    const vid = videoRef.current;
    if (!vid || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, clickX / rect.width));
    vid.currentTime = percent * duration;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <section
      className="intro-section"
      id="introduction"
      aria-label="Brand Introduction Video"
    >
      <div className="intro-container">
        {/* Section Header */}
        <div className="intro-header">
          <h2 className="intro-title">INTRODUCTION</h2>
          <p className="intro-subtitle">
            Take a cinematic tour inside Chaman Knitwear: automated knitting bays, advanced yarn dyeing, and end-to-end wholesale craftsmanship in Ludhiana.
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
          <div className="intro-video-box" onClick={togglePlay}>
            <video
              ref={videoRef}
              className="intro-video-el"
              src="/introVideo.mp4"
              autoPlay
              muted={isMuted}
              loop
              playsInline
              preload="auto"
              style={{ opacity: fadeOpacity }}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={(e) => {
                e.currentTarget.currentTime = 0;
                e.currentTarget.play().catch(() => {});
              }}
            >
              <source src="/introVideo.mp4" type="video/mp4" />
              <source src="/introVideo.webm" type="video/webm" />
              Your browser does not support video playback.
            </video>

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
              <span>SEAMLESS LOOP</span>
            </div>
          </div>

          {/* Interactive Player Controls Bar */}
          <div className="intro-player-controls" onClick={(e) => e.stopPropagation()}>
            {/* Interactive Timeline Scrubber */}
            <div
              className="intro-timeline"
              onClick={handleSeek}
              role="slider"
              aria-label="Video scrubber"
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
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  title={isPlaying ? 'Pause' : 'Play'}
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
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  title={isMuted ? 'Unmute' : 'Mute'}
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
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                  title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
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

        {/* 4 Pillars of Chaman Knitwear Infrastructure */}
        <div className="intro-pillars-grid">
          <div className="intro-pillar-card">
            <div className="intro-pillar-num">01</div>
            <h3 className="intro-pillar-title">500,000+ Units / Month</h3>
            <p className="intro-pillar-desc">
              High-volume capacity with streamlined batch dispatch across India and overseas retail networks.
            </p>
          </div>

          <div className="intro-pillar-card">
            <div className="intro-pillar-num">02</div>
            <h3 className="intro-pillar-title">High-Gauge Circular Knitting</h3>
            <p className="intro-pillar-desc">
              14GG to 24GG computerized knitting machines delivering uniform loops, dense drape, and zero pilling.
            </p>
          </div>

          <div className="intro-pillar-card">
            <div className="intro-pillar-num">03</div>
            <h3 className="intro-pillar-title">In-House Dyeing & Testing Lab</h3>
            <p className="intro-pillar-desc">
              Precision spectrophotometer shade-matching with strict international wash and color-fastness standards.
            </p>
          </div>

          <div className="intro-pillar-card">
            <div className="intro-pillar-num">04</div>
            <h3 className="intro-pillar-title">Pre-Shrunk Conditioning</h3>
            <p className="intro-pillar-desc">
              Continuous steam stabilization ensuring zero shrinkage, stable sizing, and exceptional fabric hand-feel.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
