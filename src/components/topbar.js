// ============================================
// Topbar Component — Navigation Bar
// ============================================

import { getUser, logout } from '../utils/auth.js';
import { getTheme, setTheme, getFontSize, setFontSize } from '../utils/storage.js';

function getDepartmentInfo(email) {
  if (!email) return null;
  const match = email.toLowerCase().match(/^u(\d{2})(\d{2})\d{3}@student\.cuet\.ac\.bd$/);
  if (match) {
    const deptCode = match[2];
    const departments = {
      '01': { short: 'CE', name: 'Civil Engineering', icon: 'fa-building', color: 'var(--success)' },
      '02': { short: 'EEE', name: 'Electrical & Electronic Engineering', icon: 'fa-bolt', color: 'var(--warning)' },
      '03': { short: 'ME', name: 'Mechanical Engineering', icon: 'fa-cogs', color: 'var(--danger)' },
      '04': { short: 'CSE', name: 'Computer Science & Engineering', icon: 'fa-laptop-code', color: 'var(--accent-primary)' },
    };
    return departments[deptCode] || null;
  }
  return null;
}

export function createTopbar() {
  const user = getUser();
  const deptInfo = getDepartmentInfo(user?.email);
  let avatarHTML = '';

  if (user?.avatar) {
    avatarHTML = `<img class="topbar-avatar" src="${user.avatar}" style="object-fit: cover;" alt="Avatar" />`;
  } else if (deptInfo) {
    avatarHTML = `<div class="topbar-avatar" style="background:${deptInfo.color};color:#fff" title="${deptInfo.name}"><i class="fas ${deptInfo.icon}"></i></div>`;
  } else {
    const initials = user ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'U';
    avatarHTML = `<div class="topbar-avatar">${initials}</div>`;
  }

  const currentTheme = getTheme();
  const themeIcons = { navy: 'fa-anchor', purple: 'fa-palette', mono: 'fa-adjust' };
  const themeTitles = { navy: 'Switch to Purple theme', purple: 'Switch to Monochrome', mono: 'Switch to Navy theme' };
  const safeTheme = ['purple', 'mono'].includes(currentTheme) ? currentTheme : 'navy';

  const topbar = document.createElement('header');
  topbar.className = 'topbar';
  topbar.id = 'topbar';

  topbar.innerHTML = `
    <div class="topbar-left">
      <button class="topbar-toggle" id="mobile-menu-toggle" title="Toggle menu">
        <i class="fas fa-bars"></i>
      </button>
      <div class="topbar-logo" style="display: none; font-weight: 800; font-size: 18px; color: var(--text-primary); margin-left: 4px;">
        ${deptInfo ? deptInfo.short : 'CUET'}
      </div>
      <div class="topbar-search" id="topbar-search">
        <i class="fas fa-search"></i>
        <input type="text" placeholder="Search files, subjects, tools..." id="global-search" autocomplete="off" />
      </div>
    </div>
    <div class="topbar-right">
      <button class="topbar-btn" id="search-toggle-mobile" title="Search" style="display:none">
        <i class="fas fa-search"></i>
      </button>

      <button class="topbar-btn ${safeTheme !== 'navy' ? 'active' : ''}" id="theme-toggle" title="${themeTitles[safeTheme]}">
        <i class="fas ${themeIcons[safeTheme]}"></i>
      </button>
      <div class="topbar-user" id="user-menu">
        ${avatarHTML}
        <span class="topbar-username">${user ? user.name : 'User'}</span>
      </div>
      <button class="topbar-btn" id="logout-btn" title="Logout">
        <i class="fas fa-sign-out-alt"></i>
      </button>
    </div>
  `;

  // Theme toggle — cycles: navy → purple → mono → navy
  topbar.querySelector('#theme-toggle').addEventListener('click', () => {
    const current = getTheme();
    const cycle = { navy: 'purple', purple: 'mono', mono: 'navy' };
    const newTheme = cycle[current] || 'purple';
    setTheme(newTheme);
    const btn = topbar.querySelector('#theme-toggle');
    const icon = btn.querySelector('i');
    icon.className = 'fas ' + themeIcons[newTheme];
    btn.title = themeTitles[newTheme];
    if (newTheme !== 'navy') {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });


  // Logout
  topbar.querySelector('#logout-btn').addEventListener('click', () => {
    logout();
  });

  // Menu toggle — desktop: collapse/expand sidebar, mobile: open/close overlay
  topbar.querySelector('#mobile-menu-toggle').addEventListener('click', () => {
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      const sidebar = document.getElementById('sidebar');
      const overlay = document.getElementById('sidebar-overlay');
      sidebar.classList.toggle('mobile-open');
      overlay.classList.toggle('visible');
    } else {
      document.querySelector('.app-layout').classList.toggle('sidebar-collapsed');
    }
  });

  // Mobile search toggle
  const searchToggleMobile = topbar.querySelector('#search-toggle-mobile');
  const searchBar = topbar.querySelector('#topbar-search');

  // Show mobile search button on small screens
  const handleResize = () => {
    if (window.innerWidth <= 768) {
      searchToggleMobile.style.display = 'flex';
    } else {
      searchToggleMobile.style.display = 'none';
      searchBar.classList.remove('mobile-visible');
    }
  };

  window.addEventListener('resize', handleResize);
  handleResize();

  searchToggleMobile.addEventListener('click', () => {
    searchBar.classList.toggle('mobile-visible');
    if (searchBar.classList.contains('mobile-visible')) {
      searchBar.querySelector('input').focus();
    }
  });

  // Listen for avatar updates from other components
  window.addEventListener('avatarUpdated', (e) => {
    const avatarContainer = topbar.querySelector('.topbar-user');
    const existingAvatar = avatarContainer.querySelector('.topbar-avatar');

    const newImgStr = `<img class="topbar-avatar" src="${e.detail}" style="object-fit: cover;" alt="Avatar" />`;

    if (existingAvatar) {
      // Replace outerHTML of the existing avatar element (div or img)
      existingAvatar.outerHTML = newImgStr;
    } else {
      // Prepend if somehow missing
      avatarContainer.insertAdjacentHTML('afterbegin', newImgStr);
    }
  });

  return topbar;
}
