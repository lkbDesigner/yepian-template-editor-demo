(() => {
  'use strict';
  const profiles = [...document.querySelectorAll('.account-profile')];
  for (const profile of profiles) {
    profile.addEventListener('toggle', () => {
      if (profile.open) profiles.forEach(other => { if (other !== profile) other.open = false; });
    });
    profile.querySelectorAll('.account-menu a,.account-menu button').forEach(item => {
      item.addEventListener('click', () => { profile.open = false; });
    });
  }
  document.addEventListener('click', event => {
    profiles.forEach(profile => { if (!profile.contains(event.target)) profile.open = false; });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    profiles.forEach(profile => {
      if (profile.open) { profile.open = false; profile.querySelector('summary').focus(); }
    });
  });
})();
