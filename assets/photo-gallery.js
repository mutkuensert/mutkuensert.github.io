const icons = {
  info: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 11V17M12 7V7.5',
  play: 'M6 4L20 12L6 20Z',
  pause: 'M8 5V19M16 5V19',
  zoom: 'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15L21 21M7 10H13M10 7V13',
  fit: 'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
  close: 'M5 5L19 19M19 5L5 19',
  previous: 'M15 5L8 12L15 19',
  next: 'M9 5L16 12L9 19'
};

function setIcon(button, icon, label) {
  button.title = label;
  button.setAttribute('aria-label', label);
  button.querySelector('path').setAttribute('d', icons[icon]);
}

function createViewer() {
  const viewer = document.createElement('dialog');
  viewer.className = 'photo-viewer';
  viewer.setAttribute('aria-label', 'Photo viewer');
  viewer.innerHTML = `
    <div class="viewer-bar">
      <button type="button" data-action="info" aria-expanded="false"></button>
      <div class="viewer-title"></div>
      <span class="viewer-count" aria-live="polite" aria-atomic="true"></span>
      <button type="button" data-action="play"></button>
      <button type="button" data-action="zoom"></button>
      <button type="button" data-action="close" autofocus></button>
    </div>
    <div class="viewer-stage">
      <img alt="" draggable="false">
      <p hidden>Unable to load this photo. <a>Open original</a></p>
    </div>
    <button type="button" data-action="previous"></button>
    <button type="button" data-action="next"></button>
    <div class="viewer-caption"></div>`;
  const labels = { info: 'Photo details', previous: 'Previous photo', next: 'Next photo', close: 'Close viewer' };
  for (const button of viewer.querySelectorAll('button')) {
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>';
    const action = button.dataset.action;
    if (labels[action]) setIcon(button, action, labels[action]);
  }
  return viewer;
}

// A gallery can contain any number of sets, or just one linked image.
export class PhotoGallery {
  constructor(root, { interval = 5000 } = {}) {
    this.root = root;
    this.interval = interval;
    this.photos = [...root.querySelectorAll('a[data-photo]')];
    if (!this.photos.length || !window.HTMLDialogElement?.prototype.showModal) return;

    this.viewer = createViewer();
    this.stage = this.viewer.querySelector('.viewer-stage');
    this.image = this.stage.querySelector('img');
    this.error = this.stage.querySelector('p');
    this.buttons = {};
    for (const button of this.viewer.querySelectorAll('button')) {
      this.buttons[button.dataset.action] = button;
    }
    const single = this.photos.length === 1;
    this.buttons.previous.hidden = this.buttons.next.hidden = this.buttons.play.hidden = single;
    const tools = root.querySelector('.gallery-tools');
    if (tools) {
      root.dataset.layout = 'mosaic';
      tools.hidden = false;
    }
    const slideshow = root.querySelector('[data-slideshow]');
    if (slideshow) slideshow.hidden = single;
    this.photos.forEach(link => link.setAttribute('aria-haspopup', 'dialog'));
    root.addEventListener('click', this);
    this.viewer.addEventListener('click', this);
    this.viewer.addEventListener('keydown', this);
    this.viewer.addEventListener('close', () => {
      if (!this.viewer.open) this.setPlaying(false);
    });
    this.image.onload = this.image.onerror = event => {
      const failed = event.type === 'error';
      this.stage.removeAttribute('aria-busy');
      this.image.hidden = this.buttons.zoom.hidden = failed;
      this.error.hidden = !failed;
      this.schedule();
    };

    let start;
    this.stage.addEventListener('touchstart', event => {
      start = event.touches.length === 1 && !this.zoomed ? event.touches[0] : null;
    }, { passive: true });
    this.stage.addEventListener('touchend', event => {
      if (!start || single) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) this.move(dx < 0 ? 1 : -1);
      start = null;
    });
    document.body.append(this.viewer);
  }

  handleEvent(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.type === 'keydown') {
      if (this.photos.length > 1 && ['ArrowRight', 'ArrowLeft'].includes(event.key)) {
        event.preventDefault();
        this.move(event.key === 'ArrowRight' ? 1 : -1);
      }
      return;
    }

    const link = event.target.closest('a[data-photo]');
    if (link) {
      event.preventDefault();
      this.open(this.photos.indexOf(link));
      return;
    }

    const button = event.target.closest('button');
    if (button?.dataset.view) {
      this.root.dataset.layout = button.dataset.view;
      this.root.querySelectorAll('[data-view]').forEach(view => {
        view.setAttribute('aria-pressed', view === button);
      });
    } else if (button?.hasAttribute('data-slideshow')) {
      this.open(0, true);
    } else if (button === this.buttons.info) {
      button.setAttribute('aria-expanded', button.getAttribute('aria-expanded') !== 'true');
    } else if (event.target === this.image || button === this.buttons.zoom) {
      if (!this.image.complete) return;
      this.setPlaying(false);
      this.setZoom(!this.zoomed, event.target === this.image ? event : null);
    } else if (button === this.buttons.play) {
      this.setPlaying(!this.playing);
    } else if (button === this.buttons.previous || button === this.buttons.next) {
      this.move(button === this.buttons.previous ? -1 : 1);
    } else if (button === this.buttons.close || event.target === this.stage) {
      this.close();
    }
  }

  open(index = 0, autoplay = false) {
    if (!this.viewer || !this.photos[index]) return;
    this.buttons.info.setAttribute('aria-expanded', 'false');
    this.viewer.showModal();
    this.show(index);
    this.setPlaying(autoplay && this.photos.length > 1);
  }

  move(delta) {
    this.setPlaying(false);
    this.show(this.index + delta);
  }

  show(index) {
    this.index = (index + this.photos.length) % this.photos.length;
    const link = this.photos[this.index];
    const title = link.closest('[data-photo-set]')?.querySelector('[data-set-title]');
    const caption = (link.closest('figure') || this.root).querySelector('[data-caption]');
    this.buttons.info.hidden = !title && !caption;
    this.viewer.querySelector('.viewer-title').replaceChildren(title?.cloneNode(true) ?? '');
    this.viewer.querySelector('.viewer-caption').replaceChildren(caption?.cloneNode(true) ?? '');
    this.viewer.querySelector('.viewer-count').textContent = this.photos.length > 1
      ? `${this.index + 1} / ${this.photos.length}` : '';

    this.setZoom(false);
    this.stage.setAttribute('aria-busy', 'true');
    this.image.hidden = this.buttons.zoom.hidden = false;
    this.error.hidden = true;
    this.error.querySelector('a').href = link.href;
    this.image.alt = link.querySelector('img').alt;
    this.image.src = link.href;
  }

  setZoom(zoomed, pointer) {
    this.zoomed = zoomed;
    const rect = zoomed && this.image.getBoundingClientRect();
    this.stage.classList.toggle('is-zoomed', zoomed);
    this.image.style.width = zoomed ? `${rect.width * 2}px` : '';
    if (zoomed) {
      const x = pointer ? pointer.clientX - rect.left : rect.width / 2;
      const y = pointer ? pointer.clientY - rect.top : rect.height / 2;
      this.stage.scrollTo(2 * x - this.stage.clientWidth / 2, 2 * y - this.stage.clientHeight / 2);
    }
    setIcon(this.buttons.zoom, zoomed ? 'fit' : 'zoom', zoomed ? 'Fit image' : 'Zoom in');
  }

  setPlaying(playing) {
    this.playing = playing;
    setIcon(this.buttons.play, playing ? 'pause' : 'play', playing ? 'Pause slideshow' : 'Start slideshow');
    if (playing) this.setZoom(false);
    this.schedule();
  }

  // Count viewing time only once the current photo is ready.
  schedule() {
    clearTimeout(this.timer);
    if (this.playing && this.viewer.open && this.image.complete) {
      this.timer = setTimeout(() => this.show(this.index + 1), this.interval);
    }
  }

  close() {
    this.viewer?.close();
  }

  destroy() {
    this.root.removeEventListener('click', this);
    this.photos.forEach(link => link.removeAttribute('aria-haspopup'));
    const tools = this.root.querySelector('.gallery-tools');
    if (tools) {
      delete this.root.dataset.layout;
      tools.hidden = true;
    }
    clearTimeout(this.timer);
    this.viewer?.remove();
  }
}

document.querySelectorAll('[data-photo-gallery]').forEach(root => new PhotoGallery(root));
