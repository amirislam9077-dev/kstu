import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../App.css';

const heroCategories = [
  {
    title: 'Formal Dresses',
    image:
      'https://www.deepakperwani.com/images/thumbs/0013371_3217.jpeg',
    path: '/formal'
  },
  {
    title: 'Bridal Dresses',
    image:
      'https://cdn.shopify.com/s/files/1/0620/8788/9062/files/FX-26V1-14-A.jpg?width=1200',
    path: '/bridal'
  },
  {
    title: 'WEDDING FORMALS',
    image:
      'https://www.deepakperwani.com/images/thumbs/0012337_3058.jpeg',
    path: '/wedding-formal'
  },
  {
    title: 'Ready to Wear',
    image:
      'https://www.mariab.pk/cdn/shop/files/RTW_Web_1124X1460_1bdd776b-faae-47e2-b597-7f97f0cd9c14.jpg?v=1789455466&width=1500',
    video: '/videos/ready-to-wear.mp4',
    path: '/ready-to-wear'
  }
];

const Hero5 = () => {
  const navigate = useNavigate();

  const handleCardClick = (category) => {
    if (category.path) {
      navigate(category.path);
    }
  };

  return (
    <section className="hero5-section">
      <div className="hero5-gallery">
        {heroCategories.map((category) => (
          <div
            className="hero5-card"
            key={category.title}
            role="button"
            tabIndex={0}
            onClick={() => handleCardClick(category)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                handleCardClick(category);
              }
            }}
          >
            {category.video ? (
              // The picture shows until the clip loads
              <video
                src={category.video}
                poster={category.image}
                className="hero5-image"
                autoPlay
                muted
                loop
                playsInline
                aria-label={category.title}
              />
            ) : (
              <img src={category.image} alt={category.title} className="hero5-image" />
            )}
            <div className="hero5-label">{category.title}</div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Hero5;
