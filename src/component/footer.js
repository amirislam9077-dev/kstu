import React from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import { INSTAGRAM_URL, INSTAGRAM_HANDLE } from './instagrambanner';

const TIKTOK_URL = 'https://www.tiktok.com/@umaimasimbykhurramstudio';

const shopLinks = [
  ['New Arrival', '/new-arrival'],
  ['Formal', '/formal'],
  ['Wedding Formal', '/wedding-formal'],
  ['Bridal', '/bridal'],
  ['Ready to Wear', '/ready-to-wear'],
  ['Party Wear', '/party'],
  ['Sale', '/sale']
];

const helpLinks = [
  ['Custom Dresses', '/custom'],
  ['My Cart', '/viewcart'],
  ['Sign In', '/login'],
  ['TikTok Videos', '/tiktok']
];

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const TikTokIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M16.6 3c.3 2.2 1.7 3.8 3.9 4v3.1c-1.4.1-2.7-.3-3.9-1v6.3c0 3.4-2.7 5.6-5.7 5.6S5.3 18.8 5.3 15.6c0-3.5 3.1-6 6.6-5.4v3.2c-1.6-.4-3.3.6-3.3 2.2 0 1.3 1 2.3 2.3 2.3 1.4 0 2.4-.9 2.4-2.7V3h3.3z" />
  </svg>
);

const Footer = () => {
  return (
    <footer id="contact" className="ks-footer">
      <div className="ks-footer-inner">
        <div className="ks-footer-brand">
          <Link to="/" className="ks-footer-logo">KHURRAM STUDIO</Link>
          <p className="ks-footer-tagline">
            Formal, bridal and ready-to-wear dresses for every celebration.
          </p>
          <div className="ks-footer-social">
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <InstagramIcon />
            </a>
            <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" aria-label="TikTok">
              <TikTokIcon />
            </a>
            <span className="ks-footer-handle">@{INSTAGRAM_HANDLE}</span>
          </div>
        </div>

        <nav className="ks-footer-col" aria-label="Shop">
          <h3 className="ks-footer-heading">Shop</h3>
          <ul>
            {shopLinks.map(([label, to]) => (
              <li key={to}><Link to={to}>{label}</Link></li>
            ))}
          </ul>
        </nav>

        <nav className="ks-footer-col" aria-label="Help">
          <h3 className="ks-footer-heading">Help</h3>
          <ul>
            {helpLinks.map(([label, to]) => (
              <li key={to}><Link to={to}>{label}</Link></li>
            ))}
          </ul>
        </nav>

        <div className="ks-footer-col">
          <h3 className="ks-footer-heading">We Are Open</h3>
          <ul className="ks-footer-hours">
            <li><span>Monday – Saturday</span><strong>10am – 5pm</strong></li>
            <li><span>Sunday</span><strong>Closed</strong></li>
          </ul>
        </div>
      </div>

      <div className="ks-footer-bottom">
        <p>© {new Date().getFullYear()} Khurram Studio. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
