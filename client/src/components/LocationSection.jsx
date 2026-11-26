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
                title="Chaman Knit Ludhiana Location"
                src="https://maps.google.com/maps?q=Chaman+Knit,+Near+Daresi+Ground,+Police+Station+Division+No.+4,+Purana+Bazar,+Ludhiana,+Punjab&t=&z=15&ie=UTF8&iwloc=&output=embed"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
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
                Chaman Knit, Near Daresi Ground, Police Station Division No. 4, Purana Bazar, Ludhiana, Punjab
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
                Monday – Saturday: 9:00 AM – 8:00 PM<br />
                Sunday: 8:00 AM – 2:00 PM
              </p>
            </div>

            {/* Directions Button for Google Maps */}
            <div className="location-directions-row">
              <a
                href="https://www.google.com/maps/dir/?api=1&destination=Chaman+Knit,+Near+Daresi+Ground,+Police+Station+Division+No.+4,+Purana+Bazar,+Ludhiana,+Punjab"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-location-directions"
                title="Open directions to Chaman Knit in Google Maps (opens in new tab)"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="3 11 22 2 13 21 11 13 3 11" />
                </svg>
                <span>Get Directions</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
