import React from 'react';

export default function SwipeIndicator({ openCatalogue }) {
  return (
    <div className="bottom-bar">
      <div
        className="swipe-up"
        id="swipeUpBtn"
        role="button"
        tabIndex="0"
        aria-label="Swipe up to explore catalogue"
        onClick={openCatalogue}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openCatalogue();
          }
        }}
      >
        <span className="swipe-chevron">
          <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </span>
        <span className="swipe-text">SWIPE UP</span>
      </div>
    </div>
  );
}
