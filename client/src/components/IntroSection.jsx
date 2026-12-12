import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState } from 'react';

// "Chaman Knit Intro" on the Chaman Knit YouTube channel (@ChamanKnit39), uploaded in up to 4K.
const INTRO_VIDEO_ID = 'gG2SA0MUmDg';

// Until the visitor presses play, only the thumbnail loads; the YouTube player
// (privacy-enhanced youtube-nocookie domain) is added on click and starts playing.
export default function IntroSection() {
  const { t } = useLanguage();
  const [isPlayerLoaded, setIsPlayerLoaded] = useState(false);
  const videoTitle = t("Chaman Knit Intro");

  return (
    <section className="intro-section" id="introduction" aria-label={t("See our showroom")}>
      <div className="intro-container">
        <div className="intro-header">
          <h2 className="intro-title">{t("See our showroom")}</h2>
          <p className="intro-subtitle">
            {t("Take a 1-minute walk through our Ludhiana showroom: 500+ brands for men, women and kids, all in one place.")}
          </p>
        </div>

        <div className="intro-video-theater">
          <div className="intro-video-box">
            {isPlayerLoaded ? (
              <iframe
                className="intro-youtube-frame"
                src={`https://www.youtube-nocookie.com/embed/${INTRO_VIDEO_ID}?autoplay=1&rel=0&playsinline=1`}
                title={videoTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                className="intro-youtube-facade"
                onClick={() => setIsPlayerLoaded(true)}
                aria-label={`${t("Play video")}: ${videoTitle}`}
              >
                <img
                  src={`https://i.ytimg.com/vi_webp/${INTRO_VIDEO_ID}/maxresdefault.webp`}
                  srcSet={`https://i.ytimg.com/vi_webp/${INTRO_VIDEO_ID}/sddefault.webp 640w, https://i.ytimg.com/vi_webp/${INTRO_VIDEO_ID}/maxresdefault.webp 1280w`}
                  sizes="(max-width: 768px) 92vw, 1000px"
                  alt=""
                  width="1280"
                  height="720"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.removeAttribute('srcset');
                    e.currentTarget.src = `https://i.ytimg.com/vi/${INTRO_VIDEO_ID}/hqdefault.jpg`;
                  }}
                />
                <svg className="intro-youtube-play" viewBox="0 0 68 48" width="68" height="48" aria-hidden="true">
                  <path className="intro-youtube-play-bg" d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z" />
                  <path d="M45 24 27 14v20" fill="#fff" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
