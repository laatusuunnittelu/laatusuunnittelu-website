// Gallery lightbox: tap a photo to see it large; swipe, arrow keys or buttons to move; Esc, ✕ or tap outside to close.
// Without JavaScript the gallery links simply open the large image.
const links = [...document.querySelectorAll('#galleria a')];

// Arrow buttons for the photo strip (desktop; phones swipe). Scrolls about one screenful.
const strip = document.querySelector('.gallery');
for (const [sel, dir] of [['.strip-prev', -1], ['.strip-next', 1]]) {
  document.querySelector(sel)?.addEventListener('click', () => strip.scrollBy({ left: dir * strip.clientWidth * 0.8, behavior: 'smooth' }));
}

if (links.length && 'HTMLDialogElement' in window) {
  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', 'Kuva');
  dialog.innerHTML = `
    <div class="lightbox-stage"><img alt="Suurennettu kuva" draggable="false"></div>
    <p class="lightbox-caption" aria-live="polite"></p>
    <button type="button" class="lightbox-close" aria-label="Sulje">✕</button>
    <button type="button" class="lightbox-prev" aria-label="Edellinen">←</button>
    <button type="button" class="lightbox-next" aria-label="Seuraava">→</button>`;
  document.body.append(dialog);

  const img = dialog.querySelector('img');
  const caption = dialog.querySelector('.lightbox-caption');
  let index = 0;
  let opener = null;

  const show = (i) => {
    index = (i + links.length) % links.length;
    const link = links[index];
    img.src = link.getAttribute('href');
    img.alt = link.querySelector('img').alt;
    caption.textContent = img.alt;
    if (link.dataset.credit) caption.append(Object.assign(document.createElement('span'), { textContent: link.dataset.credit }));
  };

  links.forEach((link, i) =>
    link.addEventListener('click', (e) => {
      e.preventDefault();
      opener = link;
      show(i);
      document.documentElement.style.overflow = 'hidden';
      dialog.showModal();
    }));

  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    img.removeAttribute('src');
    opener?.focus();
  });

  dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.lightbox-prev').addEventListener('click', () => show(index - 1));
  dialog.querySelector('.lightbox-next').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });

  // Swipe (touch, pen or mouse drag). A horizontal move of 50px or more changes the photo.
  let startX = null;
  let swiped = false;
  dialog.addEventListener('pointerdown', (e) => { if (e.isPrimary) { startX = e.clientX; swiped = false; } });
  dialog.addEventListener('pointerup', (e) => {
    if (!e.isPrimary) return;
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) >= 50) { swiped = true; show(index + (dx < 0 ? 1 : -1)); }
  });

  // Tap outside the photo (on the dark backdrop) closes, unless that tap was the end of a swipe.
  dialog.addEventListener('click', (e) => {
    if (swiped) { swiped = false; return; }
    if (e.target === dialog || e.target.classList.contains('lightbox-stage')) dialog.close();
  });
}
