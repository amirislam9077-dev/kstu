import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../utils/api';
import AdminDiscounts from './AdminDiscounts';
import AdminReports from './AdminReports';
import AdminPrint from './AdminPrint';
import AdminStats from './AdminStats';
import AdminScale from './AdminScale';
import AdminPassword from './AdminPassword';
import { markAdminViewing } from '../component/adminreturn';
import {
  ACCOUNTS_URL,
  logOutEverywhere,
  openAccounts,
  readLogin,
  saveLogin,
  setLoggedOutHandler
} from '../utils/adminLogin';
import { itemImage } from '../utils/productImages';
import '../App.css';

// Admin page: lists saved orders from the MySQL database with filters, order
// details and status updates. The admin login is kept for this browser tab only.


// Small line icons for the admin sidebar
const NAV_ICON_PATHS = {
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zm-9 9h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
  book: 'M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5v-15zM4 20.5A2.5 2.5 0 006.5 23H20v-5M8 7h8M8 11h6',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3M8 17h3',
  download: 'M12 3v12M7 10l5 5 5-5M4 17v3h16v-3',
  refresh: 'M20 11a8 8 0 10-2.3 5.7M20 4v7h-7',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10'
};
const NavIcon = ({ name }) => (
  <svg className="admin-nav-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={NAV_ICON_PATHS[name]} />
  </svg>
);

const STATUS_LABELS = {
  new: 'New',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled'
};
// A new order shows a Confirm button instead of the status list: it moves on only after it is confirmed
function OrderStatusControl({ order, onChange }) {
  if (order.status === 'new') {
    const confirmOrder = () => {
      if (window.confirm(`Confirm order #${order.id} of ${order.customer_name || 'this customer'}?\n\nThe customer gets an email that the order is confirmed.`)) {
        onChange(order.id, 'confirmed');
      }
    };
    const cancelOrder = () => {
      if (window.confirm(`Cancel order #${order.id}?`)) onChange(order.id, 'cancelled');
    };
    return (
      <div className="admin-confirm-box">
        <button type="button" className="admin-confirm-btn" onClick={confirmOrder}>✓ Confirm Order</button>
        <button type="button" className="admin-confirm-cancel" onClick={cancelOrder}>Cancel order</button>
      </div>
    );
  }
  return (
    <select
      className={`admin-status admin-status--${order.status}`}
      value={order.status}
      onChange={(event) => onChange(order.id, event.target.value)}
      aria-label={`Status of order ${order.id}`}
    >
      {Object.entries(STATUS_LABELS).filter(([value]) => value !== 'new').map(([value, label]) => (
        <option key={value} value={value}>{label}</option>
      ))}
    </select>
  );
}

const EMPTY_FILTERS = {
  search: '',
  status: '',
  city: '',
  collection: '',
  from: '',
  to: '',
  minTotal: '',
  maxTotal: '',
  sort: 'newest'
};

const formatMoney = (value) =>
  `Rs.${Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;

const formatDate = (value) => {
  if (!value) {
    return '-';
  }
  const date = new Date(value.replace(' ', 'T'));
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('en-PK', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};


// The slip needs the admin login headers, so it's fetched and shown from a local blob URL
const SlipImage = ({ orderId, login }) => {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url = '';
    let cancelled = false;
    fetch(`${BACKEND_URL}/admin/orders/${orderId}/slip`, {
      headers: { 'x-admin-email': login?.email || '', 'x-admin-key': login?.password || '' }
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error('slip');
        }
        return response.blob();
      })
      .then((blob) => {
        if (!cancelled) {
          url = URL.createObjectURL(blob);
          setSrc(url);
        }
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [orderId, login]);

  if (failed) {
    return <p className="admin-muted">The deposit slip could not be loaded.</p>;
  }
  if (!src) {
    return <p className="admin-muted">Loading deposit slip…</p>;
  }
  return (
    <a href={src} target="_blank" rel="noreferrer" className="admin-slip" title="Open full size">
      <img src={src} alt={`Deposit slip for order ${orderId}`} />
    </a>
  );
};

// The order page shows pictures large, so ask the picture server for a wide copy
const largeImage = (url) => (url ? url.replace(/([?&])width=\d+/, '$1width=1200') : url);

const AdminOrders = () => {
  const navigate = useNavigate();
  const [login, setLogin] = useState(readLogin);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [slowServer, setSlowServer] = useState(false);
  const [passwordMode, setPasswordMode] = useState(''); // '' | 'change' | 'forgot'

  // The free server sleeps when idle and takes up to ~1 minute to wake.
  // Start waking it as soon as this page opens.
  useEffect(() => {
    fetch(`${BACKEND_URL}/`).catch(() => {});
  }, []);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [options, setOptions] = useState({ cities: [], collections: [], statusCounts: {} });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [openOrder, setOpenOrder] = useState(null);
  const [view, setView] = useState('orders'); // orders | sales | products | collections | cities | discounts
  // Phones: the menu is one sideways-scrolling row; arrows show when more buttons are hidden
  const [menuEl, setMenuEl] = useState(null);
  const [menuMore, setMenuMore] = useState({ left: false, right: false });

  useEffect(() => {
    if (!menuEl) return undefined;
    const update = () => {
      const max = menuEl.scrollWidth - menuEl.clientWidth;
      setMenuMore({ left: menuEl.scrollLeft > 4, right: menuEl.scrollLeft < max - 4 });
    };
    update();
    menuEl.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      menuEl.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [menuEl]);

  const scrollMenu = (direction) => {
    menuEl?.scrollBy({ left: direction * menuEl.clientWidth * 0.7, behavior: 'smooth' });
  };
  const [notice, setNotice] = useState(null);
  const [printSheet, setPrintSheet] = useState(null);
  const [preparingPrint, setPreparingPrint] = useState(false); // result of the customer email after a status change

  const request = useCallback(
    async (path, init = {}, credentials = login) => {
      const response = await fetch(`${BACKEND_URL}${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-email': credentials?.email || '',
          'x-admin-key': credentials?.password || '',
          ...(init.headers || {})
        }
      });
      let body = {};
      try {
        body = await response.json();
      } catch (parseError) {
        // empty or non-JSON reply; handled below
      }
      if (!response.ok) {
        const err = new Error(body.message || `Request failed (${response.status}).`);
        err.status = response.status;
        throw err;
      }
      return body;
    },
    [login]
  );

  // Backup: every order (all pages, all statuses) as one Excel-ready CSV file
  const [backingUp, setBackingUp] = useState(false);
  const takeBackup = async () => {
    setBackingUp(true);
    try {
      const rows = [];
      for (let p = 1; ; p += 1) {
        const part = await request(`/admin/orders?page=${p}&pageSize=100&sort=oldest`);
        rows.push(...(part.orders || []));
        if (p >= (part.pages || 1)) break;
      }
      const columns = [
        ['id', 'Order #'], ['created_at', 'Date'], ['status', 'Status'], ['customer_name', 'Customer'],
        ['phone', 'Phone'], ['email', 'Email'], ['address', 'Address'], ['city', 'City'], ['country', 'Country'],
        ['products', 'Products'], ['collections', 'Collections'], ['item_count', 'Pieces'], ['subtotal', 'Total Rs'],
        ['bank_name', 'Bank'], ['reference_no', 'Reference No'], ['has_slip', 'Deposit slip'],
        ['shipping_method', 'Shipping'], ['remarks', 'Remarks'], ['email_sent', 'Email sent'], ['updated_at', 'Last change']
      ];
      const cell = (key, value) => {
        let text = value === null || value === undefined ? '' : value;
        if (key === 'created_at' || key === 'updated_at') text = text ? new Date(text).toLocaleString('en-GB') : '';
        if (key === 'has_slip' || key === 'email_sent') text = Number(value) ? 'Yes' : 'No';
        if (key === 'status') text = STATUS_LABELS[value] || value || '';
        return `"${String(text).replace(/"/g, '""')}"`;
      };
      const csv = [columns.map(([, label]) => `"${label}"`).join(',')]
        .concat(rows.map((row) => columns.map(([key]) => cell(key, row[key])).join(',')))
        .join('\r\n');
      const stamp = new Date().toLocaleString('sv-SE').slice(0, 16).replace(' ', '_').replace(':', '-');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
      link.download = `Khurram-Studio-Orders-Backup-${stamp}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      setNotice({ ok: true, text: `Backup downloaded: ${rows.length} orders.` });
    } catch (err) {
      setNotice({ ok: false, text: `Backup failed: ${err.message}` });
    } finally {
      setBackingUp(false);
    }
  };

  const logOut = useCallback((message = '') => {
    markAdminViewing(false);
    saveLogin(null);
    setLogin(null);
    setData(null);
    setLoginError(message);
  }, []);

  // The Log out button: also logs out the accounts tabs connected to this one
  const logOutButton = () => {
    logOutEverywhere();
    logOut();
  };

  // Logged out from the accounts app
  useEffect(() => {
    setLoggedOutHandler(() => logOut());
  }, [logOut]);

  const printOrders = async () => {
    setPreparingPrint(true);
    setError('');
    try {
      const all = [];
      for (let pageNo = 1; pageNo <= 50; pageNo += 1) {
        const params = new URLSearchParams({ page: String(pageNo), pageSize: '100' });
        Object.entries(appliedFilters).forEach(([name, value]) => {
          if (value !== '') params.set(name, value);
        });
        const list = await request(`/admin/orders?${params.toString()}`);
        all.push(...list.orders);
        if (pageNo >= list.pages) break;
      }
      const f = appliedFilters;
      const filtersText = [
        f.search && `Search: ${f.search}`,
        f.city && `City: ${f.city}`,
        f.collection && `Collection: ${f.collection}`,
        (f.from || f.to) && `Dates: ${f.from || '…'} to ${f.to || '…'}`,
        f.minTotal && `Min: Rs.${f.minTotal}`,
        f.maxTotal && `Max: Rs.${f.maxTotal}`
      ].filter(Boolean).join(' · ');
      setPrintSheet({
        orders: all,
        title: f.status ? `${STATUS_LABELS[f.status]} Orders` : 'All Orders',
        filtersText
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setPreparingPrint(false);
    }
  };

  // Open the print dialog once the sheet is on the page; clear it afterwards
  useEffect(() => {
    if (!printSheet) {
      return undefined;
    }
    const done = () => setPrintSheet(null);
    window.addEventListener('afterprint', done);
    const timer = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', done);
    };
  }, [printSheet]);

  const loadOrders = useCallback(async () => {
    if (!login) {
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '20' });
      Object.entries(appliedFilters).forEach(([name, value]) => {
        if (value !== '') {
          params.set(name, value);
        }
      });
      const [list, filterOptions] = await Promise.all([
        request(`/admin/orders?${params.toString()}`),
        request('/admin/orders/filters')
      ]);
      setData(list);
      setOptions(filterOptions);
    } catch (err) {
      if (err.status === 401) {
        logOut('Wrong email or password.');
      } else {
        setError(err.message === 'Failed to fetch' ? `Can't reach the backend at ${BACKEND_URL}.` : err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [login, appliedFilters, logOut, page, request]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleLogin = async (event) => {
    event.preventDefault();
    const credentials = { email: emailInput.trim(), password: passwordInput };
    if (!credentials.email || !credentials.password) {
      setLoginError('Enter your email and password.');
      return;
    }
    setLoginError('');
    setLoggingIn(true);
    const slowTimer = window.setTimeout(() => setSlowServer(true), 4000);
    try {
      // A sleeping server can drop the first request: try again a few times
      let lastError = null;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
          await request('/admin/orders/filters', {}, credentials);
          lastError = null;
          break;
        } catch (err) {
          lastError = err;
          if (err.status) break; // the server answered (e.g. wrong password): don't retry
          await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }
      if (lastError) throw lastError;
      saveLogin(credentials);
      setLogin(credentials);
      setPasswordInput('');
    } catch (err) {
      setLoginError(
        err.message === 'Failed to fetch'
          ? 'The server is not responding. Please wait a minute and try again.'
          : err.message
      );
    } finally {
      window.clearTimeout(slowTimer);
      setSlowServer(false);
      setLoggingIn(false);
    }
  };

  const updateFilter = (name) => (event) => setFilters((prev) => ({ ...prev, [name]: event.target.value }));

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedFilters(filters);
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const showStatus = (status) => {
    const next = { ...filters, status };
    setFilters(next);
    setAppliedFilters(next);
    setPage(1);
  };

  const changeStatus = async (orderId, status) => {
    try {
      const result = await request(`/admin/orders/${orderId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      const mail = result.customerEmail;
      if (mail) {
        setNotice(
          mail.sent
            ? { ok: true, text: `Order #${orderId} is ${status}. Email sent to ${mail.to}.` }
            : { ok: false, text: `Order #${orderId} is ${status}, but the email to ${mail.to} could not be sent: ${mail.error}` }
        );
      }
      setData((prev) => prev && {
        ...prev,
        orders: prev.orders.map((order) => (order.id === orderId ? { ...order, status } : order))
      });
      setOpenOrder((prev) => (prev && prev.id === orderId ? { ...prev, status } : prev));
      const filterOptions = await request('/admin/orders/filters');
      setOptions(filterOptions);
    } catch (err) {
      setError(err.message);
    }
  };

  const [listScroll, setListScroll] = useState(0);
  const openDetails = async (orderId) => {
    try {
      const order = await request(`/admin/orders/${orderId}`);
      setListScroll(window.scrollY);
      setOpenOrder(order);
      window.history.pushState({ ...(window.history.state || {}), adminOrder: orderId }, '');
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err.message);
    }
  };
  // Back (on the page or in the browser) closes the order page and returns to the same place in the list
  const closeOrderPage = () => {
    if (window.history.state && window.history.state.adminOrder) window.history.back();
    else setOpenOrder(null);
  };
  useEffect(() => {
    const onPop = () => setOpenOrder(null);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    if (!openOrder) window.scrollTo(0, listScroll);
  }, [openOrder]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!login && passwordMode) {
    return (
      <section className="admin-page admin-login">
        <AdminPassword
          mode={passwordMode}
          initialEmail={emailInput}
          onBack={() => setPasswordMode('')}
          onChanged={(credentials) => {
            // log straight in with the new password
            setPasswordMode('');
            setEmailInput(credentials.email);
            setLoginError('');
            saveLogin(credentials);
            setLogin(credentials);
          }}
        />
      </section>
    );
  }

  if (!login) {
    return (
      <section className="admin-page admin-login">
        <form className="admin-login-card" onSubmit={handleLogin}>
          <h1>Orders Admin</h1>
          <p>Log in to see saved orders.</p>
          <input
            type="text"
            value={emailInput}
            onChange={(event) => setEmailInput(event.target.value)}
            placeholder="Email"
            autoComplete="username"
            autoFocus
          />
          <input
            type="password"
            value={passwordInput}
            onChange={(event) => setPasswordInput(event.target.value)}
            placeholder="Password"
            autoComplete="current-password"
          />
          {loginError && <p className="admin-error">{loginError}</p>}
          {slowServer && (
            <p className="admin-login-wait">The server is waking up — this can take up to a minute. Please wait…</p>
          )}
          <button type="submit" disabled={loggingIn}>
            {loggingIn ? 'Logging in…' : 'Log in'}
          </button>
          <div className="admin-login-links">
            <button type="button" className="admin-login-link" onClick={() => setPasswordMode('forgot')}>
              Forgot password?
            </button>
            <button type="button" className="admin-login-link" onClick={() => setPasswordMode('change')}>
              Change password
            </button>
          </div>
        </form>
      </section>
    );
  }

  const statusCounts = options.statusCounts || {};
  const allCount = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);

  const orderLinks = [['', 'All Orders', allCount], ...Object.entries(STATUS_LABELS).map(([value, label]) => [value, label, statusCounts[value] || 0])];
  const reportLinks = [
    ['scale', 'Scale'],
    ['sales', 'Sales Report'],
    ['products', 'Top Products'],
    ['collections', 'By Collection'],
    ['cities', 'By City']
  ];
  const showOrders = (status) => {
    setView('orders');
    showStatus(status);
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Admin menu" ref={setMenuEl}>
        <button
          type="button"
          className={`admin-menu-arrow admin-menu-arrow--left${menuMore.left ? ' show' : ''}`}
          aria-label="Scroll menu left"
          onClick={() => scrollMenu(-1)}
        >
          ‹
        </button>
        <div className="admin-brand">
          <span className="admin-brand-logo">KS</span>
          <div>
            <strong>Khurram Studio</strong>
            <span className="admin-brand-badge">ADMIN</span>
          </div>
        </div>

        <nav className="admin-nav">
          <p className="admin-nav-title">Orders</p>
          {orderLinks.map(([status, label, count]) => (
            <button
              type="button"
              key={status || 'all'}
              className={`admin-nav-link${view === 'orders' && appliedFilters.status === status ? ' active' : ''}`}
              onClick={() => showOrders(status)}
            >
              {status && <span className={`admin-dot admin-dot--${status}`} aria-hidden="true" />}
              {label}
              <span className="admin-nav-count">{count}</span>
            </button>
          ))}

          <p className="admin-nav-title">Reports</p>
          {reportLinks.map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={`admin-nav-link${view === key ? ' active' : ''}`}
              onClick={() => setView(key)}
            >
              {label}
            </button>
          ))}

          <p className="admin-nav-title">Settings</p>
          <button
            type="button"
            className={`admin-nav-link${view === 'discounts' ? ' active' : ''}`}
            onClick={() => setView('discounts')}
          >
            Sale Discounts
          </button>

          <p className="admin-nav-title">Tools</p>
          <button
            type="button"
            className="admin-nav-link admin-nav-tool"
            onClick={() => openAccounts(`${ACCOUNTS_URL.replace(/\/$/, '')}/?view=day-book`)}
            disabled={!ACCOUNTS_URL}
          >
            <NavIcon name="calendar" />
            Daily Entry
            <span className="admin-nav-go" aria-hidden="true">↗</span>
          </button>
          <button type="button" className="admin-nav-link admin-nav-tool" onClick={takeBackup} disabled={backingUp}>
            <NavIcon name="download" />
            {backingUp ? 'Taking backup…' : 'Backup'}
          </button>
        </nav>

        <div className="admin-nav-bottom">
          <button
            type="button"
            className="admin-quick"
            onClick={() => {
              markAdminViewing(true);
              navigate('/');
            }}
          >
            <span className="admin-quick-icon" aria-hidden="true"><NavIcon name="globe" /></span>
            <span className="admin-quick-text">
              <strong>View website</strong>
              <small>Open the shop</small>
            </span>
            <span className="admin-quick-go" aria-hidden="true">↗</span>
          </button>
          <button
            type="button"
            className="admin-quick admin-quick--gold"
            onClick={() => openAccounts()}
            disabled={!ACCOUNTS_URL}
            title={ACCOUNTS_URL ? undefined : 'Link coming soon'}
          >
            <span className="admin-quick-icon" aria-hidden="true"><NavIcon name="book" /></span>
            <span className="admin-quick-text">
              <strong>Khurram Studio Accounts</strong>
              <small>Purchases, sales, stock</small>
            </span>
            <span className="admin-quick-go" aria-hidden="true">↗</span>
          </button>
          <div className="admin-nav-pair">
            <button type="button" className="admin-nav-link" onClick={loadOrders} disabled={loading}>
              <NavIcon name="refresh" />
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
            <button type="button" className="admin-nav-link admin-nav-logout" onClick={logOutButton}>
              <NavIcon name="logout" />
              Log out
            </button>
          </div>
        </div>
        <button
          type="button"
          className={`admin-menu-arrow admin-menu-arrow--right${menuMore.right ? ' show' : ''}`}
          aria-label="Scroll menu right"
          onClick={() => scrollMenu(1)}
        >
          ›
        </button>
      </aside>

      <section className="admin-page admin-main">
      <AdminPrint sheet={printSheet} />
      {view === 'discounts' && <AdminDiscounts request={request} />}
      {view === 'scale' && <AdminScale request={request} />}
      {['sales', 'products', 'collections', 'cities'].includes(view) && <AdminReports request={request} section={view} />}
      {view === 'orders' && (
      <div hidden={Boolean(openOrder)}>
      <div className="admin-topbar">
        <div>
          <p className="admin-eyebrow">Admin Dashboard</p>
          <h1>{appliedFilters.status ? `${STATUS_LABELS[appliedFilters.status]} Orders` : 'All Orders'}</h1>
          <p className="admin-subtitle">
            {new Date().toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="admin-topbar-actions">
          <button type="button" className="admin-btn-dark admin-print-btn" onClick={printOrders} disabled={preparingPrint || !data}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9V2h12v7" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            {preparingPrint ? 'Preparing…' : 'Print / PDF'}
          </button>
        </div>
      </div>

      {data && <AdminStats request={request} statusCounts={statusCounts} refreshKey={JSON.stringify(statusCounts)} />}

      <h2 className="admin-section-title">Orders list</h2>
      <form className="admin-filters" onSubmit={applyFilters}>
        <input
          className="admin-filter-search"
          type="search"
          placeholder="Search name, phone, email or order #"
          value={filters.search}
          onChange={updateFilter('search')}
        />
        <select value={filters.city} onChange={updateFilter('city')} aria-label="City">
          <option value="">All cities</option>
          {options.cities.map((city) => (
            <option key={city} value={city}>{city}</option>
          ))}
        </select>
        <select value={filters.collection} onChange={updateFilter('collection')} aria-label="Collection">
          <option value="">All collections</option>
          {options.collections.map((collection) => (
            <option key={collection} value={collection}>{collection}</option>
          ))}
        </select>
        <label>
          From
          <input type="date" value={filters.from} onChange={updateFilter('from')} />
        </label>
        <label>
          To
          <input type="date" value={filters.to} onChange={updateFilter('to')} />
        </label>
        <input type="number" min="0" placeholder="Min Rs." value={filters.minTotal} onChange={updateFilter('minTotal')} />
        <input type="number" min="0" placeholder="Max Rs." value={filters.maxTotal} onChange={updateFilter('maxTotal')} />
        <select value={filters.sort} onChange={updateFilter('sort')} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="highest">Highest total</option>
          <option value="lowest">Lowest total</option>
        </select>
        <button type="submit" className="admin-btn-dark">Apply</button>
        <button type="button" className="admin-btn-light" onClick={resetFilters}>Reset</button>
      </form>

      {error && <p className="admin-error">{error}</p>}
      {notice && (
        <p className={notice.ok ? 'admin-notice' : 'admin-error'}>
          {notice.text}
          <button type="button" className="admin-notice-close" onClick={() => setNotice(null)} aria-label="Close">×</button>
        </p>
      )}

      {data && (
        <>
          <div className="admin-summary">
            <div>
              <span>Orders found</span>
              <strong>{data.total}</strong>
            </div>
            <div>
              <span>Total value</span>
              <strong>{formatMoney(data.revenue)}</strong>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Address</th>
                  <th>Products</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.orders.length === 0 && (
                  <tr>
                    <td colSpan={9} className="admin-empty">No orders match these filters.</td>
                  </tr>
                )}
                {data.orders.map((order) => (
                  <tr key={order.id} className={order.status === 'new' ? 'admin-row-unconfirmed' : undefined}>
                    <td className="admin-cell-id" data-label="Order">
                      #{order.id}
                      {order.status === 'new' && <span className="admin-new-badge">NEW</span>}
                      {order.status === 'new' && <div className="admin-pending-badge">Confirm pending</div>}
                    </td>
                    <td className="admin-cell-date" data-label="Date">{formatDate(order.created_at)}</td>
                    <td className="admin-cell-customer" data-label="Customer">
                      <div className="admin-customer">{order.customer_name}</div>
                      <a className="admin-muted admin-contact" href={`tel:${order.phone}`}>{order.phone}</a>
                      <a className="admin-muted admin-contact" href={`mailto:${order.email}`}>{order.email}</a>
                    </td>
                    <td className="admin-cell-address" data-label="Address">
                      <div>{order.address}</div>
                      <div className="admin-muted">{[order.city, order.country].filter(Boolean).join(', ')}</div>
                      {order.remarks && <div className="admin-remarks" title="Remarks">“{order.remarks}”</div>}
                    </td>
                    <td className="admin-cell-products" data-label="Products">
                      {(order.products || '').split('\n').filter(Boolean).map((line) => (
                        <div key={line}>{line}</div>
                      ))}
                      <div className="admin-muted">{order.collections || ''}</div>
                    </td>
                    <td className="admin-cell-payment" data-label="Payment">
                      <div>{order.bank_name || '-'}</div>
                      {order.reference_no && <div className="admin-muted">Ref: {order.reference_no}</div>}
                      <div className={order.has_slip ? 'admin-slip-yes' : 'admin-slip-no'}>
                        {order.has_slip ? '✓ Slip attached' : 'No slip'}
                      </div>
                    </td>
                    <td className="admin-money" data-label="Total">{formatMoney(order.subtotal)}</td>
                    <td className="admin-cell-status" data-label="Status">
                      <OrderStatusControl order={order} onChange={changeStatus} />
                    </td>
                    <td className="admin-cell-view">
                      <button type="button" className="admin-link" onClick={() => openDetails(order.id)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <button type="button" className="admin-btn-light" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              ← Previous
            </button>
            <span>Page {data.page} of {data.pages}</span>
            <button
              type="button"
              className="admin-btn-light"
              disabled={page >= data.pages}
              onClick={() => setPage(page + 1)}
            >
              Next →
            </button>
          </div>
        </>
      )}

      </div>
      )}

      {openOrder && (
        <article className="admin-order-page" aria-label={`Order ${openOrder.id}`}>
          <div className="admin-order-head">
            <button type="button" className="admin-back-btn" onClick={closeOrderPage}>← Back to orders</button>
            <div className="admin-order-title">
              <h1>Order #{openOrder.id}</h1>
              <p className="admin-muted">{formatDate(openOrder.created_at)}</p>
            </div>
            <div className="admin-order-status">
              {openOrder.status === 'new' && <span className="admin-new-badge">NEW</span>}
              {openOrder.status === 'new' && <span className="admin-pending-badge">Confirm pending</span>}
              <OrderStatusControl order={openOrder} onChange={changeStatus} />
            </div>
          </div>
          {notice && <p className={notice.ok ? 'admin-notice' : 'admin-error'}>{notice.text}</p>}

          <div className="admin-order-grid">
            <section className="admin-order-card">
              <h2>Customer</h2>
              <dl className="admin-details">
                <dt>Name</dt>
                <dd>{openOrder.customer_name}</dd>
                <dt>Phone</dt>
                <dd><a href={`tel:${openOrder.phone}`}>{openOrder.phone}</a></dd>
                <dt>Email</dt>
                <dd><a href={`mailto:${openOrder.email}`}>{openOrder.email}</a></dd>
                <dt>Address</dt>
                <dd>{openOrder.address}, {openOrder.city}, {openOrder.country}</dd>
                {openOrder.remarks && (
                  <>
                    <dt>Remarks</dt>
                    <dd>{openOrder.remarks}</dd>
                  </>
                )}
              </dl>
            </section>

            <section className="admin-order-card">
              <h2>Payment</h2>
              <dl className="admin-details">
                <dt>Bank</dt>
                <dd>{openOrder.bank_name || '-'}</dd>
                <dt>Reference No</dt>
                <dd>{openOrder.reference_no || '-'}</dd>
                <dt>Email sent</dt>
                <dd>{openOrder.email_sent ? 'Yes' : 'No'}</dd>
                <dt>Subtotal</dt>
                <dd><strong>{formatMoney(openOrder.subtotal)}</strong></dd>
              </dl>
              <h3>Deposit slip</h3>
              {openOrder.has_slip ? (
                <div className="admin-order-slip">
                  <SlipImage orderId={openOrder.id} login={login} />
                </div>
              ) : (
                <p className="admin-muted">No deposit slip attached.</p>
              )}
            </section>
          </div>

          <section className="admin-order-card">
            <h2>Items ({openOrder.items.length})</h2>
            <div className="admin-order-items">
              {openOrder.items.map((item) => {
                const picture = itemImage(item);
                return (
                  <div className="admin-order-item" key={item.id}>
                    {picture ? (
                      <a href={largeImage(picture)} target="_blank" rel="noreferrer" title="Open full size picture">
                        <img src={largeImage(picture)} alt={item.title} />
                      </a>
                    ) : (
                      <span className="admin-order-item-noimg" aria-hidden="true">No picture</span>
                    )}
                    <div className="admin-order-item-info">
                      <h3>{item.title}</h3>
                      <p className="admin-muted">{[item.collection, item.sku].filter(Boolean).join(' · ')}</p>
                      <dl>
                        <dt>Size</dt><dd>{item.size || '-'}</dd>
                        <dt>Qty</dt><dd>{item.quantity}</dd>
                        <dt>Price</dt><dd>{formatMoney(item.unit_price)}</dd>
                        <dt>Total</dt><dd><strong>{formatMoney(item.line_total)}</strong></dd>
                      </dl>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="admin-drawer-total">
              <span>Subtotal</span>
              <strong>{formatMoney(openOrder.subtotal)}</strong>
            </div>
          </section>

          <button type="button" className="admin-back-btn admin-back-btn--bottom" onClick={closeOrderPage}>← Back to orders</button>
        </article>
      )}
      </section>
    </div>
  );
};

export default AdminOrders;
