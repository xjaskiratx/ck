import { useLanguage } from '../i18n/LanguageProvider.js';
import React from 'react';
import { business } from '../data/siteConfig';

export default function LocationSection() {
  const { t } = useLanguage();
  return (
    <section className="location-section-wrap" id="location" aria-label={t("Location and Contact")}>
      <div className="location-container">
        {/* Centered Title with No Line */}
        <div className="category-title-row location-title-row">
          <h2 className="category-heading">{t("LOCATION & CONTACT")}</h2>
        </div>
        <p className="location-sub">
          {t("Manufacturing Complex • Global Export Showroom • Direct Merchandising Desk")}
        </p>

        {/* Two-Column Grid: Left Map Sandbox, Vertical Divider, Right Clean Info */}
        <div className="location-two-column-card">
          {/* Left Column: Google Location Iframe Sandbox */}
          <div className="location-map-column">
            <div className="location-map-wrapper">
              <iframe
                title={t("Chaman Knit Ludhiana Location")}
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
              <span className="location-clean-label">{t("Phone & WhatsApp")}</span>
              <a href={`tel:${business.phone}`} className="location-clean-val">
                {business.displayPhone}
              </a>
            </div>

            <div className="location-clean-item">
              <span className="location-clean-label">{t("Address")}</span>
              <p className="location-clean-val">
                {business.name}, {business.street}, {business.city}, {business.region}
              </p>
            </div>

            <div className="location-clean-item">
              <span className="location-clean-label">{t("Email")}</span>
              <a href="mailto:wholesale@chamanknit.com" className="location-clean-val">
                wholesale@chamanknit.com
              </a>
            </div>

            <div className="location-clean-item">
              <span className="location-clean-label">{t("Visiting Hours")}</span>
              <p className="location-clean-val">
                {t("Monday – Saturday: 9:00 AM – 8:00 PM")}<br />
                {t("Sunday: 7:00 AM – 2:00 PM")}
              </p>
            </div>

            {/* Directions Button for Google Maps */}
            <div className="location-directions-row">
              <a
                href={business.directions}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-location-directions"
                title={t("Open directions to Chaman Knit in Google Maps (opens in new tab)")}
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
                <span>{t("Get Directions")}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
