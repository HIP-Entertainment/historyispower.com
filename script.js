// ---------------------------------------------------------------------------
// SITE SETTINGS: the only lines you need to change.
//   mailboxes     : the contact form's mailboxes (the picker buttons in index.html use the same names).
//                   key = Web3Forms access key made for THAT address on web3forms.com, so messages land in it.
//                   Empty key = picking that mailbox opens the visitor's email app addressed to it instead.
//   cfBeaconToken : token from Cloudflare > Analytics & Logs > Web Analytics.
//                   Empty = no analytics are loaded.
//   kitFormAction : the email signup form's address from Kit (kit.com). In Kit, open the form, choose
//                   Publish > HTML and copy the address in action="...", such as
//                   https://app.kit.com/forms/1234567/subscriptions. Empty = the signup form stays hidden.
// Keys and token are public by design (they are visible in the page source).
// ---------------------------------------------------------------------------
const SITE = {
  mailboxes: {
    support:  { email: 'support@historyispower.com',  label: 'Help and bugs',      key: 'a1323302-212a-4812-b6f6-24c5e574e9e8' },
    feedback: { email: 'feedback@historyispower.com', label: 'Game feedback',      key: '76f0e748-5b05-41fc-a46d-fee007cd22d0' },
    contact:  { email: 'contact@historyispower.com',  label: 'Business inquiries', key: '' }, // no key yet (free plan: 3 recipients): opens the visitor's email app
    press:    { email: 'studio@historyispower.com',   label: 'Press',              key: '' }, // no key yet: opens the visitor's email app
  },
  defaultMailbox: 'feedback',
  cfBeaconToken: '',
  kitFormAction: 'https://app.kit.com/forms/10358240/subscriptions',
  contactEmail: 'contact@historyispower.com',
};

// Phone menu: the Menu button shows or hides the nav links.
const menuBtn = document.querySelector('.menu-btn');
const links = document.getElementById('links');

if (menuBtn && links) {
  menuBtn.addEventListener('click', () => {
    menuBtn.setAttribute('aria-expanded', String(links.classList.toggle('open')));
  });
  // close the menu after a link is chosen
  links.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      links.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  });
}

// Light / dark mode. By default the site follows the device setting (CSS prefers-color-scheme).
// The sun/moon button switches to the other theme. The choice is saved in this browser only ('hip-theme')
// and applied before the first paint by the one-line script in each page's <head>.
// Picking the theme the device already uses removes the saved choice, so the site follows the device again.
const themeBtn = document.querySelector('.theme-btn');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;

const currentTheme = () => root.getAttribute('data-theme') || (darkQuery.matches ? 'dark' : 'light');
const syncTheme = () => {
  const dark = currentTheme() === 'dark';
  if (themeBtn) themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#23163f' : '#8fd3ff'));
};

if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    const followsDevice = next === (darkQuery.matches ? 'dark' : 'light');
    try {
      if (followsDevice) localStorage.removeItem('hip-theme');
      else localStorage.setItem('hip-theme', next);
    } catch (e) { /* storage blocked: the switch still works until the page is closed */ }
    if (followsDevice) root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', next);
    syncTheme();
  });
}
darkQuery.addEventListener('change', syncTheme); // device switched between light and dark
syncTheme();

// Analytics: Cloudflare Web Analytics (no cookies, no personal profiles).
if (SITE.cfBeaconToken) {
  const beacon = document.createElement('script');
  beacon.defer = true;
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.setAttribute('data-cf-beacon', JSON.stringify({ token: SITE.cfBeaconToken }));
  document.head.appendChild(beacon);
}

// Contact form: the visitor picks a mailbox, then the form sends to it through Web3Forms,
// or falls back to an email draft addressed to that mailbox.
const form = document.getElementById('contact-form');

if (form) {
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type="submit"]');
  const boxInput = form.querySelector('input[name="mailbox"]');
  const chip = document.getElementById('to-chip');
  const boxButtons = document.querySelectorAll('.mailbox[data-box]');

  const show = (kind, html) => {
    status.className = 'form-status wide' + (kind ? ' is-' + kind : '');
    status.innerHTML = html;
  };
  const mailLink = (email) => '<a href="mailto:' + email + '">' + email + '</a>';

  const pickBox = (name) => {
    if (!SITE.mailboxes[name]) name = SITE.defaultMailbox;
    boxInput.value = name;
    chip.textContent = SITE.mailboxes[name].email;
    boxButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.box === name)));
    show('', '');
  };
  boxButtons.forEach((b) => b.addEventListener('click', () => pickBox(b.dataset.box)));

  // The "Write here" links on the Talk to us cards pick that mailbox and go to the form
  document.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    pickBox(a.dataset.pick);
    document.getElementById('contact').scrollIntoView();
    document.getElementById('cf-name').focus({ preventScroll: true });
  }));

  // Links can preselect a mailbox: index.html?to=support#contact or index.html#contact-support
  const fromHash = (location.hash.match(/^#contact-(\w+)$/) || [])[1];
  const fromQuery = new URLSearchParams(location.search).get('to');
  pickBox(fromQuery || fromHash || SITE.defaultMailbox);
  if (fromHash) document.getElementById('contact').scrollIntoView();

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); // the browser has already checked the required fields
    const data = new FormData(form);
    const boxName = SITE.mailboxes[data.get('mailbox')] ? data.get('mailbox') : SITE.defaultMailbox;
    const box = SITE.mailboxes[boxName];
    const subject = 'Website message: ' + box.label;
    data.set('subject', subject);

    if (data.get('botcheck')) return; // spam trap ticked: quietly drop it

    if (!box.key) {
      const body = data.get('message') + '\n\n' + data.get('name') + ' (' + data.get('email') + ')';
      window.location.href = 'mailto:' + box.email +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);
      show('ok', 'Your email app should open with the message ready to send to ' + box.email + '. If it doesn\'t, write to ' + mailLink(box.email) + '.');
      return;
    }

    data.set('access_key', box.key);
    data.delete('mailbox');
    button.disabled = true;
    show('', 'Sending...');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'HTTP ' + res.status);
      form.reset();
      pickBox(boxName); // keep the same mailbox picked after reset()
      show('ok', 'Thanks! Your message is on its way to ' + box.email + '. We\'ll reply by email.');
    } catch (err) {
      show('error', 'Sorry, the message could not be sent (' + String(err.message).replace(/[<>&]/g, '') + '). Please try again or email ' + mailLink(box.email) + '.');
    } finally {
      button.disabled = false;
    }
  });
}

// Email signup: a plain form that posts straight to Kit, so it also works without JavaScript once shown.
// It is shown only when SITE.kitFormAction is set. In Kit, set the form to redirect after signing up to
// https://historyispower.com/?signup=thanks#signup and this page shows the thank-you line below.
const signup = document.getElementById('signup');
const signupForm = document.getElementById('signup-form');

if (signup && signupForm && /^https:\/\/[a-z0-9.-]*(kit|convertkit)\.com\//.test(SITE.kitFormAction)) {
  signupForm.action = SITE.kitFormAction;
  signup.hidden = false;
  if (new URLSearchParams(location.search).get('signup') === 'thanks') {
    const status = signupForm.querySelector('.form-status');
    status.className = 'form-status is-ok';
    status.textContent = 'Almost there. Check your inbox and tap the link to confirm.';
    signup.scrollIntoView();
  }
}

// Release celebration: one burst of confetti per visit. Mouse: on hover. Touch screens: on tap.
const releaseBurst = document.querySelector('.release-burst');
if (releaseBurst) {
  let confettiPlayed = false;
  const playConfetti = () => {
    if (confettiPlayed) return;
    confettiPlayed = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const box = releaseBurst.getBoundingClientRect();
    const x0 = box.left + box.width / 2;
    const y0 = box.top + box.height / 2;
    const colours = ['#ffd23f', '#4cc26a', '#ff6b57', '#5a8dff', '#ffffff', '#ff9ad5'];
    const bits = Array.from({ length: 90 }, () => {
      const a = Math.random() * Math.PI * 2;
      const v = 4 + Math.random() * 7;
      return { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, s: 5 + Math.random() * 6,
               r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: colours[Math.floor(Math.random() * colours.length)] };
    });
    const started = performance.now();
    const frame = (now) => {
      const t = now - started;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      bits.forEach((b) => {
        b.vy += 0.22; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t / 2400);
        ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
        ctx.restore();
      });
      if (t < 2400) requestAnimationFrame(frame); else canvas.remove();
    };
    requestAnimationFrame(frame);
  };
  releaseBurst.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') playConfetti(); });
  releaseBurst.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') playConfetti(); });
}
