import React, { useState } from 'react';

const STEPS = [
  {
    id: 'requirements',
    tab: 'Requirements',
    badge: '01 — SHARE YOUR REQUIREMENT',
    title: 'Find the Right Stock for Your Store',
    desc: 'Tell us what you need: category, price range, target customers, and preferred brands. We quickly suggest fast-selling options that fit your store and budget.',
    flowBadge: 'PROCESS FLOW',
    flowItems: [
      'Retailer shares requirements',
      'Finalizes designs, sizes',
      'Order and pricing are confirmed',
      'Items are picked from ready stock or factory allocation',
      'Payment and dispatch'
    ]
  },
  {
    id: 'confirm',
    tab: 'Confirm Order',
    badge: '02 — CONFIRM ORDER',
    title: 'Confirm Designs, Sizes, and Pricing',
    desc: "Shortlist designs from our curated selection of Ludhiana's major brands, then confirm quantities and sizes so we can lock in pricing and reserve your stock. This step makes sure you get the right mix of products for your customers before we move to dispatch.",
    flowBadge: 'CONFIRM DESIGNS & ALLOCATION',
    stackCards: [
      'Curated Brand Catalogues',
      'Yarn Blend & Gauge Spec',
      'Size Ratio Breakdown',
      'FOB Price Tier Locked',
      'Factory Mill Allocation'
    ],
    pills: [
      'New arrivals',
      'Offers',
      'Orders',
      'Bulk Brands',
      'Reserved'
    ]
  },
  {
    id: 'dispatch',
    tab: 'Dispatch',
    badge: '03 — DISPATCH & DELIVERY',
    title: 'Ship With Live Order Updates',
    desc: 'Your goods are dispatched from our ready stock or directly from partner factories at the best available rates. You receive live WhatsApp updates on invoices, payments, and dispatch status, so you always know exactly where your order stands.',
    flowBadge: 'WORKFLOW START',
    flowItems: [
      'Order packed and quality-checked',
      'Shipping partner assigned',
      'Pickup scheduled',
      'In-transit tracking shared',
      'Delivered to your doorstep'
    ]
  }
];

export default function ProcessSection({ scrollToSection }) {
  const [activeIdx, setActiveIdx] = useState(0);

  const handleCta = () => {
    if (scrollToSection) {
      scrollToSection('location');
    } else {
      const el = document.getElementById('location');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="process-section-wrap" id="process" aria-label="Order Process">
      <div className="process-container">
        {/* Main Section Header */}
        <div className="process-header">
          <h2 className="process-main-title">
            A simple 3-step flow from sharing your requirements to fast dispatch
          </h2>

          {/* Interactive Navigation Tabs */}
          <div className="process-tabs-bar" role="tablist" aria-label="Process Steps">
            {STEPS.map((s, idx) => (
              <button
                key={s.id}
                role="tab"
                type="button"
                aria-selected={activeIdx === idx}
                className={`process-tab-btn ${activeIdx === idx ? 'is-active' : ''}`}
                onClick={() => setActiveIdx(idx)}
              >
                <span>{s.tab}</span>
                {activeIdx === idx && <span className="process-tab-line" />}
              </button>
            ))}
          </div>
        </div>

        {/* Two-Column Process Content Grid */}
        <div className="process-content-grid">
          {/* Left Column: Visual Flow Graphic with 400ms cross-fade */}
          <div className="process-visual-col">
            <div className="process-visual-card">
              {/* Ambient Topography / Contour Background */}
              <svg
                className="process-contour-bg"
                viewBox="0 0 500 500"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <circle cx="250" cy="250" r="80" stroke="rgba(212, 172, 138, 0.08)" strokeWidth="1" />
                <circle cx="250" cy="250" r="140" stroke="rgba(212, 172, 138, 0.07)" strokeWidth="1" />
                <circle cx="250" cy="250" r="200" stroke="rgba(212, 172, 138, 0.06)" strokeWidth="1" />
                <circle cx="250" cy="250" r="260" stroke="rgba(212, 172, 138, 0.05)" strokeWidth="1" />
                <circle cx="250" cy="250" r="320" stroke="rgba(212, 172, 138, 0.04)" strokeWidth="1" />
              </svg>

              {STEPS.map((step, idx) => (
                <div
                  key={`vis-${step.id}`}
                  className={`process-visual-pane ${activeIdx === idx ? 'is-active' : ''}`}
                  aria-hidden={activeIdx !== idx}
                >
                  {step.id === 'confirm' ? (
                    /* Step 2: Confirmation & Selection Graphic */
                    <div className="process-step2-wrap">
                      <div className="process-step2-left">
                        <div className="process-stack-glow" />
                        <div className="process-stack-list">
                          {step.stackCards.map((card, i) => (
                            <div
                              key={i}
                              className="process-stack-item"
                              style={{
                                transform: `rotate(${(i % 2 === 0 ? -1 : 1) * (i * 0.8)}deg)`
                              }}
                            >
                              <span className="process-stack-bullet" />
                              <span>{card}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="process-step2-right">
                        <div className="process-pills-cloud">
                          {step.pills.map((pill, i) => (
                            <div key={i} className="process-cloud-pill">
                              <span className="process-pill-check">✓</span>
                              <span>{pill}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Steps 1 & 3: Structured Workflow Flowchart */
                    <div className="process-tree-wrap">
                      <div className="process-flow-badge">
                        <span>{step.flowBadge}</span>
                      </div>

                      <div className="process-flow-nodes">
                        {step.flowItems.map((item, i) => (
                          <React.Fragment key={i}>
                            <div className="process-flow-item">
                              <span className="process-node-dot" />
                              <span className="process-node-text">{item}</span>
                            </div>
                            {i < step.flowItems.length - 1 && (
                              <div className="process-connector-line" aria-hidden="true">
                                <span className="process-connector-inner" />
                              </div>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Details & Action with 400ms cross-fade */}
          <div className="process-info-col">
            <div className="process-info-stack">
              {STEPS.map((step, idx) => (
                <div
                  key={`info-${step.id}`}
                  className={`process-step-info-pane ${activeIdx === idx ? 'is-active' : ''}`}
                  aria-hidden={activeIdx !== idx}
                >
                  <span className="process-step-num">{step.badge}</span>
                  <h3 className="process-step-heading">{step.title}</h3>
                  <p className="process-step-desc">{step.desc}</p>

                  <div className="process-cta-row">
                    <button
                      type="button"
                      className="process-cta-btn"
                      onClick={handleCta}
                      tabIndex={activeIdx === idx ? 0 : -1}
                      aria-label="Get in touch about wholesale knitwear"
                    >
                      <span>Get in touch</span>
                      <span className="process-cta-arrow">→</span>
                    </button>

                    <div className="process-trusted-badge">
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                      <span>Trusted by 1000+ clients</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
