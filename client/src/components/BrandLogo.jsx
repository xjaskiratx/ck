import React from 'react';

export default function BrandLogo() {
  return (
    <a href="/" className="logo" id="logoLink" aria-label="Chaman Knit – Don't just buy, buy right!">
      <div className="logo-lockup">
        <img
          src="/chaman_knit_diamond_logo.webp"
          alt="Chaman Knit Logo"
          className="logo-mark-img"
          width="70"
          height="70"
          fetchpriority="high"
        />
        <div className="logo-text-group">
          <span className="logo-brand-name">CHAMAN KNIT</span>
          <span className="logo-subtext">Don't just buy, buy right!</span>
        </div>
      </div>
    </a>
  );
}
