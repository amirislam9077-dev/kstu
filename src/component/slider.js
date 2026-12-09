import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';

// image, image2: two tall (portrait) pictures of the same dress.
// Computers: both stand side by side on the right, the words on the left. Phones: image fills the screen.
const slides = [
  {
    id: 'formal-sale',
    tag: 'Formal Collection',
    headline: 'New Formal Arrivals',
    subheadline: 'Handcrafted silhouettes designed to shine at every celebration.',
    image: 'https://cdn.shopify.com/s/files/1/0620/8788/9062/files/D-1B-A_46eead4e-0d4d-46f2-a5fd-7f1ee1a1f39d.jpg?width=1000',
    image2: 'https://cdn.shopify.com/s/files/1/0620/8788/9062/files/D-1B-B_c1b5b3ea-75a9-49ff-9c99-99f94c0aed2c.jpg?width=1000',
    path: '/formal'
  },
  {
    id: 'bridal-elegance',
    tag: 'Bridal 2026',
    headline: 'Bespoke Bridal Couture',
    subheadline: 'Curated gowns tailored to your story and every timeless moment.',
    image: 'https://cdn.shopify.com/s/files/1/0620/8788/9062/files/EX-26V1-07-A.jpg?width=1000',
    image2: 'https://cdn.shopify.com/s/files/1/0620/8788/9062/files/EX-26V1-07-B.jpg?width=1000',
    path: '/bridal'
  },
  {
    id: 'custom-designs',
    tag: 'Made to Order',
    headline: 'Design Your Dream Dress',
    subheadline: 'Work with our atelier to bring your own vision to life.',
    image: 'https://cdn.shopify.com/s/files/1/0620/8788/9062/files/EX-26V1-10-A.jpg?width=1000',
    image2: 'https://cdn.shopify.com/s/files/1/0620/8788/9062/files/EX-26V1-10-B.jpg?width=1000',
    path: '/custom'
  },
  {
    id: 'signature-couture',
    tag: 'Limited Edition',
    headline: 'Signature Couture',
    subheadline: 'A limited-edition showcase of hand-beaded artistry.',
    image: 'https://cdn.shopify.com/s/files/1/0620/8788/9062/files/FX-26V1-10-A.jpg?width=1000',
    image2: 'https://cdn.shopify.com/s/files/1/0620/8788/9062/files/FX-26V1-10-B.jpg?width=1000',
    path: '/bridal'
  }
];

const AUTOPLAY_INTERVAL = 6000;

const Slider = () => {
  const items = useMemo(() => slides, []);
  const [activeIndex, setActiveIndex] = useState(0);

  const goToSlide = (index) => {
    if (!items.length) {
      return;
    }
    const nextIndex = (index + items.length) % items.length;
    setActiveIndex(nextIndex);
  };

  useEffect(() => {
    if (items.length <= 1) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % items.length);
    }, AUTOPLAY_INTERVAL);

    return () => window.clearInterval(timer);
  }, [activeIndex, items.length]);

  if (items.length === 0) {
    return null;
  }

  const activeSlide = items[activeIndex];

  return (
    <section className="slider-section" aria-label="Featured highlights">
      <div className="slider-frame" style={{ '--slide-bg': `url(${activeSlide.image})` }}>
        <div className="slider-pics" key={activeSlide.id}>
          <img src={activeSlide.image} alt={activeSlide.headline} className="slider-image" />
          {activeSlide.image2 && <img src={activeSlide.image2} alt="" className="slider-image slider-image--second" />}
        </div>
        <div className="slider-text" key={`text-${activeSlide.id}`}>
          {activeSlide.tag && <p className="slider-tag">{activeSlide.tag}</p>}
          <h2 className="slider-title">{activeSlide.headline}</h2>
          <p className="slider-description">{activeSlide.subheadline}</p>
          <Link to={activeSlide.path} className="slider-shop-btn">Shop Now</Link>
        </div>
        <div className="slider-overlay">
          <div className="slider-controls">
            {items.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                className={`slider-dot${index === activeIndex ? ' active' : ''}`}
                aria-label={`View slide ${index + 1}`}
                onClick={() => goToSlide(index)}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          className="slider-nav slider-nav--prev"
          aria-label="Previous slide"
          onClick={() => goToSlide(activeIndex - 1)}
        >
          ‹
        </button>
        <button
          type="button"
          className="slider-nav slider-nav--next"
          aria-label="Next slide"
          onClick={() => goToSlide(activeIndex + 1)}
        >
          ›
        </button>
      </div>
    </section>
  );
};

export default Slider;
