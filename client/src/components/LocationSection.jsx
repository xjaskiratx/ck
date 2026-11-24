import React from 'react';

export default function LocationSection() {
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

        {/* Two-Column Grid: Left Map Sandbox, Vertical Divider, Right Clean Info */}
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
            </div>
          </div>

          {/* Vertical Divider */}
          <div className="location-vertical-divider" aria-hidden="true" />

          {/* Right Column: Cleaned up with Phone Number, Address, Email, Visiting Hours */}
          <div className="location-info-column location-info-clean">
            <div className="location-clean-item">
              <span className="location-clean-label">Phone Number</span>
              <a href="tel:+911615048800" className="location-clean-val">
                +91 (161) 504-8800
              </a>
            </div>

            <div className="location-clean-item">
              <span className="location-clean-label">Address</span>
              <p className="location-clean-val">
                Phase-V, Focal Point Industrial Area, Ludhiana, Punjab 141010, India
              </p>
            </div>

            <div className="location-clean-item">
              <span className="location-clean-label">Email</span>
              <a href="mailto:wholesale@chamanknit.com" className="location-clean-val">
                wholesale@chamanknit.com
              </a>
            </div>

            <div className="location-clean-item">
              <span className="location-clean-label">Visiting Hours</span>
              <p className="location-clean-val">
                Monday – Saturday: 09:00 AM – 07:00 PM IST
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
