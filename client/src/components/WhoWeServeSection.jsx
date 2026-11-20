import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { useCart } from '../context/CartContext';

const TAGS = [
  { t: 'B2B', i: 'bank' },
  { t: 'Retailers', i: 'heart' },
  { t: 'E-commerce', i: 'laptop' },
  { t: 'Wholesalers', i: 'store' },
  { t: 'B2C', i: 'building' },
  { t: 'Max. Discounts', i: 'tag' },
  { t: 'Live Updates', i: 'play' }
];

const ICONS = {
  bank: '<path d="M3 9l9-5 9 5M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18"/>',
  heart: '<path d="M12 20s-7-4.4-9-9a5 5 0 019-3 5 5 0 019 3c-2 4.6-9 9-9 9z"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1"/><path d="M2 19h20"/>',
  store: '<path d="M4 9l1.5-5h13L20 9M4 9h16M4 9v10h16V9M9 19v-5h6v5"/>',
  building: '<path d="M5 20V8l7-4 7 4v12M9 20v-4h6v4M9 10h.01M15 10h.01M9 13h.01M15 13h.01"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1"/>',
  play: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M10 10l5 2.5-5 2.5zM8 3l4 3 4-3"/>'
};

export default function WhoWeServeSection() {
  const { setIsCartOpen } = useCart();
  const boxRef = useRef(null);
  const tagElsRef = useRef([]);
  const [hintGone, setHintGone] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const {
      Engine,
      Runner,
      Bodies,
      Body,
      Composite,
      Mouse,
      MouseConstraint,
      Events
    } = Matter;

    const engine = Engine.create({ positionIterations: 10, velocityIterations: 8 });
    engine.gravity.y = 1.3;
    const world = engine.world;

    let walls = [];
    let started = false;

    // Attach items to DOM references
    const items = TAGS.map((_, idx) => ({
      el: tagElsRef.current[idx],
      body: null
    }));

    function buildWalls() {
      Composite.remove(world, walls);
      const w = box.clientWidth || 300;
      const h = box.clientHeight || 400;
      const T = 200;
      const o = { isStatic: true, friction: 0.6, restitution: 0.2 };
      walls = [
        Bodies.rectangle(w / 2, h + T / 2, w + T * 2, T, o), // floor
        Bodies.rectangle(-T / 2, h / 2, T, h * 4, o), // left
        Bodies.rectangle(w + T / 2, h / 2, T, h * 4, o), // right
        Bodies.rectangle(w / 2, -h * 1.5 - T / 2, w + T * 2, T, o) // high ceiling
      ];
      Composite.add(world, walls);
    }

    function spawn() {
      const w = box.clientWidth || 300;
      items.forEach((it, n) => {
        if (!it.el) return;
        const bw = it.el.offsetWidth || 110;
        const bh = it.el.offsetHeight || 42;
        const x = bw / 2 + 8 + Math.random() * Math.max(1, w - bw - 16);
        const y = -bh - n * 70; // Staggered drop from above
        const b = Bodies.rectangle(x, y, bw, bh, {
          chamfer: { radius: 1 },
          restitution: 0.35,
          friction: 0.5,
          frictionAir: 0.012,
          density: 0.002,
          angle: (Math.random() - 0.5) * 1.6
        });
        Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.15);
        it.body = b;
        Composite.add(world, b);
        it.el.classList.add('ready');
      });
    }

    // Drag & throw mouse constraint
    const mouse = Mouse.create(box);
    mouse.element.removeEventListener('mousewheel', mouse.mousewheel);
    mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);
    mouse.element.removeEventListener('wheel', mouse.mousewheel);

    const mc = MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.18, damping: 0.1, render: { visible: false } }
    });
    Composite.add(world, mc);

    Events.on(mc, 'startdrag', () => {
      setIsDragging(true);
      setHintGone(true);
    });

    Events.on(mc, 'enddrag', () => {
      setIsDragging(false);
    });

    // Sync DOM tags to Matter.js physics
    Events.on(engine, 'afterUpdate', () => {
      items.forEach((it) => {
        const b = it.body;
        if (!b || !it.el) return;
        const s = Math.hypot(b.velocity.x, b.velocity.y);
        if (s >= 40) {
          Body.setVelocity(b, {
            x: (b.velocity.x * 40) / s,
            y: (b.velocity.y * 40) / s
          });
        }
        it.el.style.transform = `translate(${b.position.x - it.el.offsetWidth / 2}px, ${b.position.y - it.el.offsetHeight / 2}px) rotate(${b.angle}rad)`;
      });
    });

    buildWalls();
    const runner = Runner.create();

    // Start physics when box is scrolled into view; pause when off-screen
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            if (!started) {
              started = true;
              spawn();
            }
            Runner.run(runner, engine);
          } else {
            Runner.stop(runner);
          }
        });
      },
      { threshold: 0.2 }
    );
    intersectionObserver.observe(box);

    // Keep walls & stray tags bounded on resize
    const resizeObserver = new ResizeObserver(() => {
      buildWalls();
      const w = box.clientWidth;
      const h = box.clientHeight;
      items.forEach((it) => {
        if (!it.body) return;
        const p = it.body.position;
        if (p.x < 0 || p.x > w || p.y > h) {
          Body.setPosition(it.body, {
            x: Math.min(Math.max(p.x, 40), w - 40),
            y: Math.min(p.y, h - 40)
          });
        }
      });
    });
    resizeObserver.observe(box);

    return () => {
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      Runner.stop(runner);
      Events.off(engine);
      Composite.clear(world, false);
      Engine.clear(engine);
    };
  }, []);

  return (
    <section className="serve-section-wrap" id="serve" aria-label="Who We Serve">
      {/* Centered Heading */}
      <div className="category-title-row serve-title-row">
        <h2 className="category-heading">WHO WE SERVE</h2>
      </div>
      <p className="serve-sub">
        High-capacity knitwear manufacturing & scale production for retail chains, distributors and digital brands
      </p>

      {/* 50vw Wide Div in the Center of Viewport */}
      <div className="serve-centered-50vw">
        <div className="serve-grid">
          {/* Left Column: Gravity Physics Tag Box */}
          <div className="serve-game-col">
            <div
              id="tag-box"
              ref={boxRef}
              className={`serve-tag-box ${isDragging ? 'dragging' : ''}`}
              aria-label="Interactive Gravity Tags Physics Sandbox"
            >
              <div className={`serve-tag-hint ${hintGone ? 'gone' : ''}`}>
                Drag &amp; throw
              </div>

              {TAGS.map((tag, idx) => (
                <div
                  key={tag.t}
                  ref={(el) => (tagElsRef.current[idx] = el)}
                  className="serve-tag"
                >
                  <svg
                    viewBox="0 0 24 24"
                    dangerouslySetInnerHTML={{ __html: ICONS[tag.i] }}
                  />
                  <span>{tag.t}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Information about people served */}
          <div className="serve-info-col">
            <p className="serve-eyebrow">WHO WE SERVE</p>
            <h3 className="serve-main-heading">
              Built for every<br />Garment Business.
            </h3>

            <ul className="serve-bullet-list">
              <li className="serve-bullet-item">Business</li>
              <li className="serve-bullet-item">Retail</li>
              <li className="serve-bullet-item">Wholesale</li>
            </ul>

            <button
              type="button"
              className="serve-btn"
              onClick={() => setIsCartOpen(true)}
            >
              <span>More Info</span>
              <span className="arr">→</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
