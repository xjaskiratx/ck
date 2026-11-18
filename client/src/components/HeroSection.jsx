import React from 'react';

export default function HeroSection({ openCatalogue, openContact }) {
  return (
    <section className="hero">
      <div className="copy">
        <div className="eyebrow">Autumn / Winter '25</div>

        <h1>
          <span className="line">
            <span className="l1">A WORLD OF BRANDS</span>
          </span>
          <span className="line">
            <span className="l2">CURATED FOR WHOLESALE</span>
          </span>
        </h1>

        <p className="sub">
          Direct-from-mill knitwear, precision craft, and scale production for global retailers.
        </p>

        <div className="cta">
          <a
            href="#explore"
            className="btn btn-primary"
            id="heroExploreBtn"
            onClick={(e) => {
              e.preventDefault();
              if (openCatalogue) openCatalogue();
            }}
          >
            <span>Explore Collection</span>
            <span className="arr">→</span>
          </a>

          <a
            href="#contact"
            className="btn btn-secondary"
            onClick={(e) => {
              e.preventDefault();
              if (openContact) openContact();
            }}
          >
            <span>Contact Sales</span>
            <span className="arr">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
