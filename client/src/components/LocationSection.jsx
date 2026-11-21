import React from 'react';
import { useCart } from '../context/CartContext';

export default function LocationSection() {
  const { setIsCartOpen } = useCart();

  const googleMapsUrl = 'https://www.google.com/maps/search/?api=1&query=30.9009,75.8942+(Chaman+Knitwear+Ltd,+Ludhiana)';

  return (
    <section className="location-section-wrap" id="location" aria-label="Location and Contact">
      <div className="location-container">
        {/* Centered Title with No Line */}
        <div className="category-title-row location-title-row">
          <h2 className="category-heading">LOCATION & CONTACT</h2>
        </div>
        <p className="location-sub">
          Manufacturing Complex • Global Export Showroom • Direct Merchandising Desk
        </p>

        {/* Two-Column Grid: Left Map Sandbox, Vertical Divider, Right Contact Info */}
        <div className="location-two-column-card">
          {/* Left Column: Google Location Iframe Sandbox */}
          <div className="location-map-column">
            <div className="location-map-wrapper">
              <iframe
                title="Chaman Knit Ludhiana Factory Location"
                src="https://maps.google.com/maps?q=30.9009,75.8942&t=&z=14&ie=UTF8&iwloc=&output=embed"
                sandbox="allow-scripts allow-same-origin"
                loading="lazy"
                allowFullScreen
                className="location-map-iframe"
              />

              {/* Floating Glyph Icon Button opening Google Maps in a new tab */}
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="location-map-glyph-btn"
                aria-label="Open Ludhiana Mill Location in Google Maps (New Tab)"
                title="Open location in Google Maps (New Tab)"
              >
                <span className="location-glyph-pin-wrap" aria-hidden="true">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="location-map-pin-glyph"
                  >
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                  </svg>
                </span>
                <span className="location-map-glyph-text">Open in Maps</span>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="location-map-ext-glyph"
                  aria-hidden="true"
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            </div>
          </div>

          {/* Vertical Divider */}
          <div className="location-vertical-divider" aria-hidden="true" />

          {/* Right Column: Text info for location and contact methods */}
          <div className="location-info-column">
            {/* Facility & Address Info */}
            <div className="location-info-block">
              <div className="location-info-header">
                <span className="location-info-tag">MANUFACTURING COMPLEX & HEADQUARTERS</span>
                <div className="location-title-lockup">
                  <img
                    src="/logo-mark.png"
                    alt="Chaman Knit Logo"
                    className="location-logo-img"
                  />
                  <h3 className="location-facility-name">Chaman Knitwear Ltd.</h3>
                </div>
              </div>
              <p className="location-address-text">
                Phase-V, Focal Point Industrial Area<br />
                Ludhiana, Punjab 141010, India
              </p>
              <div className="location-logistics-badge">
                <span className="location-logistics-icon">⚓</span>
                <span>FOB Clearances via Ludhiana ICD Dry Port & Nhava Sheva (JNPT)</span>
              </div>
            </div>

            {/* Direct Contact Methods */}
            <div className="location-info-block">
              <span className="location-info-tag">DIRECT WHOLESALE CONTACT</span>
              <div className="location-contacts-grid">
                <div className="location-contact-item">
                  <span className="location-contact-label">Merchandising Desk</span>
                  <a href="tel:+911615048800" className="location-contact-val">
                    +91 (161) 504-8800
                  </a>
                </div>

                <div className="location-contact-item">
                  <span className="location-contact-label">WhatsApp Buyer Hotline</span>
                  <a
                    href="https://wa.me/919814012345?text=Hello%20Chaman%20Knit%2C%20we%20are%20interested%20in%20wholesale%20knitwear%20sampling."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="location-contact-val whatsapp-val"
                  >
                    +91 98140 12345 ↗
                  </a>
                </div>

                <div className="location-contact-item">
                  <span className="location-contact-label">Export Inquiries</span>
                  <a href="mailto:wholesale@chamanknit.com" className="location-contact-val">
                    wholesale@chamanknit.com
                  </a>
                </div>

                <div className="location-contact-item">
                  <span className="location-contact-label">Corporate Office</span>
                  <a href="mailto:export@chamanknit.com" className="location-contact-val">
                    export@chamanknit.com
                  </a>
                </div>
              </div>
            </div>

            {/* Buyer Protocols & Visiting Hours */}
            <div className="location-info-block">
              <span className="location-info-tag">VISITING HOURS & BUYER PROTOCOL</span>
              <ul className="location-hours-list">
                <li>
                  <span className="hours-day">Monday – Saturday:</span>
                  <span className="hours-time">09:00 AM – 07:00 PM IST</span>
                </li>
                <li>
                  <span className="hours-day">Sunday:</span>
                  <span className="hours-time">Exclusive Buyer Showroom Appointments</span>
                </li>
                <li>
                  <span className="hours-note">
                    * Mill visits, circular bay inspections & yarn lab swatch matching available by prior registration.
                  </span>
                </li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="location-actions">
              <button
                type="button"
                className="btn btn-primary location-inquire-btn"
                onClick={() => setIsCartOpen(true)}
              >
                <span>Request Swatches & Bulk Quote</span>
                <span className="arr">→</span>
              </button>

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary location-map-btn"
              >
                <span>Directions</span>
                <span className="arr">↗</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
