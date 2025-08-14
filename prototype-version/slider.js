function Slider(root, config) {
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
      hoverPause: false 
    }, config || {});
  
    this.index = this.cfg.startIndex | 0;
    this.timer = null;
    this.isDragging = false;
    this.startX = 0;
    this.deltaX = 0;
  
    this._build();
    this._bind();
    if (this.cfg.autoplay) this.play();
  }
  
  Slider.prototype._build = function () {
    const r = this.root;
    r.setAttribute('tabindex', '0');
    this.viewport = document.createElement('div');
    this.viewport.className = 'slider__viewport';
    this.track = document.createElement('div');
    this.track.className = 'slider__track';
    this.viewport.appendChild(this.track);
    r.appendChild(this.viewport);
    this.cfg.slides.forEach((s, i) => {
      const slide = document.createElement('div');
      slide.className = 'slider__slide';
      slide.setAttribute('role', 'group');
      slide.setAttribute('aria-roledescription', 'slide');
      slide.setAttribute('aria-label', (i + 1) + ' з ' + this.cfg.slides.length);
  
      const img = document.createElement('img');
      img.decoding = 'async';
      img.loading = 'lazy';
      img.src = s.src;
      img.alt = s.alt || '';
      slide.appendChild(img);
      this.track.appendChild(slide);
    });
    if (this.cfg.arrows) {
      this.btnPrev = document.createElement('button');
      this.btnPrev.className = 'slider__btn slider__btn--prev';
      this.btnPrev.setAttribute('aria-label', 'Попередній слайд');
      this.btnPrev.innerHTML = '‹';
  
      this.btnNext = document.createElement('button');
      this.btnNext.className = 'slider__btn slider__btn--next';
      this.btnNext.setAttribute('aria-label', 'Наступний слайд');
      this.btnNext.innerHTML = '›';
  
      r.appendChild(this.btnPrev);
      r.appendChild(this.btnNext);
    }
    if (this.cfg.indicators) {
      this.indicators = document.createElement('div');
      this.indicators.className = 'slider__indicators';
      this.dots = this.cfg.slides.map((_, i) => {
        const b = document.createElement('button');
        b.className = 'slider__dot';
        b.type = 'button';
        b.setAttribute('aria-label', `Перейти до слайду ${i + 1}`);
        this.indicators.appendChild(b);
        return b;
      });
      r.appendChild(this.indicators);
    }
    if (this.cfg.pauseButton) {
      this.pauseBtn = document.createElement('button');
      this.pauseBtn.className = 'slider__pause';
      this.pauseBtn.type = 'button';
      this.pauseBtn.setAttribute('aria-pressed', 'false');
      this.pauseBtn.textContent = 'Пауза';
      r.appendChild(this.pauseBtn);
    }
  
    this._update(true);
  };
  
  Slider.prototype._bind = function () {
    const self = this;
    if (this.btnPrev) this.btnPrev.addEventListener('click', function(){ self.prev(); }, {passive:true});
    if (this.btnNext) this.btnNext.addEventListener('click', function(){ self.next(); }, {passive:true});
    if (this.dots) this.dots.forEach(function(dot, i){
      dot.addEventListener('click', function(){ self.goTo(i); }, {passive:true});
    });
    if (this.cfg.keyboard) {
      this.root.addEventListener('keydown', function(e){
        if (e.key === 'ArrowLeft') { e.preventDefault(); self.prev(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); self.next(); }
        else if (e.key === ' ' && self.pauseBtn) { e.preventDefault(); self.toggle(); }
      });
    }
    if (this.pauseBtn) {
      this.pauseBtn.addEventListener('click', this.toggle.bind(this), {passive:true});
    }
    window.addEventListener('resize', function(){ self._update(false); }, {passive:true});
  };
  
  Slider.prototype._clampIndex = function (i) {
    const len = this.cfg.slides.length;
    if (this.cfg.infinite) return (i + len) % len;
    return Math.max(0, Math.min(i, len - 1));
  };
  
  Slider.prototype._update = function (animate) {
    if (!animate) this.root.classList.add('dragging');
    const offset = -this.index * 100;
    this.track.style.transform = 'translateX(' + offset + '%)';
    if (this.dots) this.dots.forEach((d, i) => d.setAttribute('aria-current', String(i === this.index)));
    const slides = this.track.children;
    for (let i = 0; i < slides.length; i++) {
      slides[i].setAttribute('aria-hidden', String(i !== this.index));
    }
    if (!animate) {
      requestAnimationFrame(() => this.root.classList.remove('dragging'));
    }
  };
  
  Slider.prototype.goTo = function (i) {
    const next = this._clampIndex(i);
    if (next === this.index) return;
    this.index = next;
    this._update(true);
  };
  
  Slider.prototype.next = function () { this.goTo(this.index + 1); };
  Slider.prototype.prev = function () { this.goTo(this.index - 1); };
  
  Slider.prototype.play = function () {
    var self = this;
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(function(){ self.next(); }, this.cfg.interval);
    if (this.pauseBtn) {
      this.pauseBtn.textContent = 'Пауза';
      this.pauseBtn.setAttribute('aria-pressed', 'false');
    }
  };
  Slider.prototype.pause = function () {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.pauseBtn) {
      this.pauseBtn.textContent = 'Програти';
      this.pauseBtn.setAttribute('aria-pressed', 'true');
    }
  };
  Slider.prototype.toggle = function(){ this.timer ? this.pause() : this.play(); };
  function DragSlider(root, config) {
    Slider.call(this, root, config);
    this._bindDrag();
  }
  DragSlider.prototype = Object.create(Slider.prototype);
  DragSlider.prototype.constructor = DragSlider;
  
  DragSlider.prototype._bindDrag = function () {
    const self = this;
    const el = this.root;
  
    const onDown = function (x) {
      self.isDragging = true;
      self.startX = x;
      self.deltaX = 0;
      el.classList.add('dragging');
      if (self.timer) self.pause();
    };
    const onMove = function (x) {
      if (!self.isDragging) return;
      self.deltaX = x - self.startX;
      const width = el.clientWidth || 1;
      const percent = (self.deltaX / width) * 100;
      self.track.style.transform = 'translateX(' + (-self.index * 100 + percent) + '%)';
    };
    const onUp = function () {
      if (!self.isDragging) return;
      el.classList.remove('dragging');
      const width = el.clientWidth || 1;
      const threshold = width * 0.15; // 15%
      if (Math.abs(self.deltaX) > threshold) {
        self.deltaX < 0 ? self.next() : self.prev();
      } else {
        self._update(true);
      }
      self.isDragging = false;
      self.deltaX = 0;
      if (self.cfg.autoplay) self.play();
    };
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
  };