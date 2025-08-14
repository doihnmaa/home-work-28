class Slider {
    constructor(root, config) {
      if (!root) throw new Error("root element is required");
      this.root = root;
      this.cfg = Object.assign({
        slides: [],
        startIndex: 0,
        autoplay: false,
        interval: 3000,
        infinite: true,
        indicators: true,
        arrows: true,
        pauseButton: true,
        keyboard: true,
        hoverPause: true
      }, config || {});
      this.index = this.cfg.startIndex | 0;
      this.timer = null;
  
      this.build();
      this.bind();
      if (this.cfg.autoplay) this.play();
    }
  
    build() {
      this.root.setAttribute('tabindex', '0');
  
      this.viewport = document.createElement('div');
      this.viewport.className = 'slider__viewport';
      this.track = document.createElement('div');
      this.track.className = 'slider__track';
      this.viewport.appendChild(this.track);
      this.root.appendChild(this.viewport);
  
      this.cfg.slides.forEach((s, i) => {
        const slide = document.createElement('div');
        slide.className = 'slider__slide';
        slide.setAttribute('role','group');
        slide.setAttribute('aria-roledescription','slide');
        slide.setAttribute('aria-label', `${i+1} з ${this.cfg.slides.length}`);
  
        const img = document.createElement('img');
        img.src = s.src; img.alt = s.alt || '';
        img.loading = 'lazy'; img.decoding = 'async';
        slide.appendChild(img);
        this.track.appendChild(slide);
      });
  
      if (this.cfg.arrows) {
        this.btnPrev = document.createElement('button');
        this.btnPrev.className = 'slider__btn slider__btn--prev';
        this.btnPrev.setAttribute('aria-label', 'Попередній слайд');
        this.btnPrev.textContent = '‹';
  
        this.btnNext = document.createElement('button');
        this.btnNext.className = 'slider__btn slider__btn--next';
        this.btnNext.setAttribute('aria-label', 'Наступний слайд');
        this.btnNext.textContent = '›';
  
        this.root.appendChild(this.btnPrev);
        this.root.appendChild(this.btnNext);
      }
  
      if (this.cfg.indicators) {
        this.indicators = document.createElement('div');
        this.indicators.className = 'slider__indicators';
        this.dots = this.cfg.slides.map((_, i) => {
          const b = document.createElement('button');
          b.className = 'slider__dot';
          b.type = 'button';
          b.setAttribute('aria-label', `Перейти до слайду ${i+1}`);
          this.indicators.appendChild(b);
          return b;
        });
        this.root.appendChild(this.indicators);
      }
  
      if (this.cfg.pauseButton) {
        this.pauseBtn = document.createElement('button');
        this.pauseBtn.className = 'slider__pause';
        this.pauseBtn.type = 'button';
        this.pauseBtn.setAttribute('aria-pressed','false');
        this.pauseBtn.textContent = 'Пауза';
        this.root.appendChild(this.pauseBtn);
      }
  
      this.update(true);
    }
  
    bind() {
      if (this.btnPrev) this.btnPrev.addEventListener('click', () => this.prev(), {passive:true});
      if (this.btnNext) this.btnNext.addEventListener('click', () => this.next(), {passive:true});
  
      if (this.dots) this.dots.forEach((d, i) => d.addEventListener('click', () => this.goTo(i), {passive:true}));
  
      if (this.cfg.keyboard) {
        this.root.addEventListener('keydown', e => {
          if (e.key === 'ArrowLeft') { e.preventDefault(); this.prev(); }
          else if (e.key === 'ArrowRight') { e.preventDefault(); this.next(); }
          else if (e.key === ' ' && this.pauseBtn) { e.preventDefault(); this.toggle(); }
        });
      }
  
      if (this.pauseBtn) this.pauseBtn.addEventListener('click', () => this.toggle(), {passive:true});
  
      if (this.cfg.hoverPause) {
        this.root.addEventListener('mouseenter', () => { if (this.timer) this.pause(); }, {passive:true});
        this.root.addEventListener('mouseleave', () => { if (this.cfg.autoplay) this.play(); }, {passive:true});
      }
  
      window.addEventListener('resize', () => this.update(false), {passive:true});
    }
  
    clampIndex(i) {
      const len = this.cfg.slides.length;
      if (this.cfg.infinite) return (i + len) % len;
      return Math.max(0, Math.min(i, len - 1));
    }
  
    update(animate) {
      if (!animate) this.root.classList.add('dragging');
      const offset = -this.index * 100;
      this.track.style.transform = `translateX(${offset}%)`;
  
      if (this.dots) this.dots.forEach((d, i) => d.setAttribute('aria-current', String(i === this.index)));
  
      [...this.track.children].forEach((el, i) => el.setAttribute('aria-hidden', String(i !== this.index)));
  
      if (!animate) requestAnimationFrame(() => this.root.classList.remove('dragging'));
    }
  
    goTo(i) { const next = this.clampIndex(i); if (next !== this.index) { this.index = next; this.update(true); } }
    next() { this.goTo(this.index + 1); }
    prev() { this.goTo(this.index - 1); }
  
    play() {
      if (this.timer) clearInterval(this.timer);
      this.timer = setInterval(() => this.next(), this.cfg.interval);
      if (this.pauseBtn) { this.pauseBtn.textContent = 'Пауза'; this.pauseBtn.setAttribute('aria-pressed','false'); }
    }
    pause() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      if (this.pauseBtn) { this.pauseBtn.textContent = 'Програти'; this.pauseBtn.setAttribute('aria-pressed','true'); }
    }
    toggle() { this.timer ? this.pause() : this.play(); }
  }
  
  class DragSlider extends Slider {
    constructor(root, config) {
      super(root, config);
      this.isDragging = false;
      this.startX = 0;
      this.deltaX = 0;
      this.bindDrag();
    }
  
    bindDrag() {
      const onDown = (x) => {
        this.isDragging = true;
        this.startX = x;
        this.deltaX = 0;
        this.root.classList.add('dragging');
        if (this.timer) this.pause();
      };
      const onMove = (x) => {
        if (!this.isDragging) return;
        this.deltaX = x - this.startX;
        const width = this.root.clientWidth || 1;
        const percent = (this.deltaX / width) * 100;
        this.track.style.transform = `translateX(${(-this.index * 100 + percent)}%)`;
      };
      const onUp = () => {
        if (!this.isDragging) return;
        this.root.classList.remove('dragging');
        const width = this.root.clientWidth || 1;
        const threshold = width * 0.15;
        if (Math.abs(this.deltaX) > threshold) {
          this.deltaX < 0 ? this.next() : this.prev();
        } else {
          this.update(true);
        }
        this.isDragging = false;
        this.deltaX = 0;
        if (this.cfg.autoplay && this.cfg.hoverPause === false) this.play();
      };
  
      const el = this.root;
      if (window.PointerEvent) {
        el.addEventListener('pointerdown', e => { if (e.button===0) onDown(e.clientX); });
        window.addEventListener('pointermove', e => onMove(e.clientX));
        window.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onUp);
      } else {
        el.addEventListener('mousedown', e => { if (e.button===0) onDown(e.clientX); });
        window.addEventListener('mousemove', e => onMove(e.clientX));
        window.addEventListener('mouseup', onUp);
  
        el.addEventListener('touchstart', e => onDown(e.touches[0].clientX), {passive:true});
        window.addEventListener('touchmove', e => onMove(e.touches[0].clientX), {passive:true});
        window.addEventListener('touchend', onUp);
        window.addEventListener('touchcancel', onUp);
      }
    }
  }