(function () {
  // Mobile navigation toggle
  var menuBtn = document.querySelector('.menu-btn');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });
  }

  // Interactive Wireframe-to-Render compare slider (Home)
  var compareWrap = document.getElementById('compareWrap');
  var compareTop = document.getElementById('compareTop');
  var compareTopImg = document.getElementById('compareTopImg');
  var compareDivider = document.getElementById('compareDivider');
  var compareRange = document.getElementById('compareRange');

  if (compareWrap && compareTop && compareTopImg && compareDivider && compareRange) {
    function syncCompareWidth() {
      var w = compareWrap.getBoundingClientRect().width;
      if (w > 0) compareTopImg.style.width = w + 'px';
    }
    function updateCompare(val) {
      compareTop.style.width = val + '%';
      compareDivider.style.left = val + '%';
    }
    compareRange.addEventListener('input', function () {
      updateCompare(compareRange.value);
    });
    window.addEventListener('resize', syncCompareWidth);
    syncCompareWidth();
  }

  // Gallery filter pills (All / Motion & Video / Stills)
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-pill[data-filter]'));
  var workCards = Array.prototype.slice.call(document.querySelectorAll('.work-card[data-kind]'));
  var countEl = document.querySelector('.gallery-count');

  function updateGalleryCount(shown, total) {
    if (countEl) {
      countEl.textContent = 'Showing ' + shown + ' of ' + total + ' \u00b7 Click any piece to inspect';
    }
  }

  if (filterButtons.length && workCards.length) {
    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filter = btn.getAttribute('data-filter');
        filterButtons.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        var shown = 0;
        workCards.forEach(function (card) {
          var kind = card.getAttribute('data-kind');
          var match = filter === 'all' || kind === filter;
          card.classList.toggle('is-hidden', !match);
          if (match) shown += 1;
        });

        updateGalleryCount(shown, workCards.length);
      });
    });
  }

  // Click-to-zoom near-fullscreen lightbox for gallery cards & process cards
  var lightboxCards = Array.prototype.slice.call(document.querySelectorAll('.work-card[data-kind], .process-card[data-kind]'));
  if (!lightboxCards.length) return;

  var backdrop = document.createElement('div');
  backdrop.className = 'lightbox-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Artwork preview');
  backdrop.innerHTML =
    '<div class="lightbox-card">' +
      '<div class="lightbox-header">' +
        '<h3 class="lightbox-title">Preview</h3>' +
        '<div class="lightbox-actions">' +
          '<button type="button" class="lightbox-btn" data-lb="prev">\u2190 Prev</button>' +
          '<button type="button" class="lightbox-btn" data-lb="next">Next \u2192</button>' +
          '<button type="button" class="lightbox-btn" data-lb="close">Close \u2715</button>' +
        '</div>' +
      '</div>' +
      '<div class="lightbox-body"></div>' +
      '<div class="lightbox-meta">' +
        '<div class="lightbox-note"></div>' +
        '<div class="lightbox-tools"></div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(backdrop);

  var titleEl = backdrop.querySelector('.lightbox-title');
  var bodyEl = backdrop.querySelector('.lightbox-body');
  var noteEl = backdrop.querySelector('.lightbox-note');
  var toolsEl = backdrop.querySelector('.lightbox-tools');
  var prevBtn = backdrop.querySelector('[data-lb="prev"]');
  var nextBtn = backdrop.querySelector('[data-lb="next"]');
  var closeBtn = backdrop.querySelector('[data-lb="close"]');

  var activeList = [];
  var activeIndex = -1;

  function getVisibleCards() {
    return lightboxCards.filter(function (c) {
      return !c.classList.contains('is-hidden');
    });
  }

  function renderLightbox() {
    var card = activeList[activeIndex];
    if (!card) return;

    var kind = card.getAttribute('data-kind');
    var captionNode = card.querySelector('h3, figcaption, p');
    var title = captionNode ? captionNode.textContent.trim() : 'Artwork';
    titleEl.textContent = title;
    bodyEl.innerHTML = '';

    if (kind === 'video') {
      var srcNode = card.querySelector('video source');
      var vid = document.createElement('video');
      vid.controls = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.autoplay = true;
      if (card.querySelector('video').hasAttribute('onloadstart')) {
        vid.volume = 0.3;
      }
      if (srcNode) {
        var source = document.createElement('source');
        source.src = srcNode.getAttribute('src').replace(/#t=[^#]+$/, '');
        source.type = srcNode.getAttribute('type') || 'video/mp4';
        vid.appendChild(source);
      }
      bodyEl.appendChild(vid);
    } else {
      var imgNode = card.querySelector('img');
      if (imgNode) {
        var img = document.createElement('img');
        img.src = imgNode.getAttribute('src');
        img.alt = imgNode.getAttribute('alt') || title;
        bodyEl.appendChild(img);
      }
    }

    var customNote = card.getAttribute('data-note');
    var fallbackMeta =
      (kind === 'video' ? 'Motion & Video' : 'Still Artwork') +
      ' \u00b7 ' + (activeIndex + 1) + ' of ' + activeList.length +
      ' \u00b7 Use \u2190 \u2192 or Esc';
    noteEl.textContent = customNote ? customNote + '  (' + (activeIndex + 1) + '/' + activeList.length + ')' : fallbackMeta;

    var toolsAttr = card.getAttribute('data-tools');
    if (toolsAttr) {
      toolsEl.innerHTML = toolsAttr.split(',').map(function (t) {
        return '<span class="lb-tag">' + t.trim() + '</span>';
      }).join('');
    } else {
      toolsEl.innerHTML = '';
    }

    var showNav = activeList.length > 1;
    prevBtn.style.display = showNav ? 'inline-block' : 'none';
    nextBtn.style.display = showNav ? 'inline-block' : 'none';
    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    backdrop.classList.remove('open');
    bodyEl.innerHTML = '';
    document.body.style.overflow = '';
  }

  function stepLightbox(delta) {
    if (!activeList.length) return;
    activeIndex = (activeIndex + delta + activeList.length) % activeList.length;
    renderLightbox();
  }

  lightboxCards.forEach(function (card) {
    card.addEventListener('click', function (e) {
      var inlineVideo = card.querySelector('video');
      if (inlineVideo) {
        e.preventDefault();
        inlineVideo.pause();
      }
      activeList = getVisibleCards();
      activeIndex = activeList.indexOf(card);
      if (activeIndex !== -1) renderLightbox();
    });
  });

  prevBtn.addEventListener('click', function () { stepLightbox(-1); });
  nextBtn.addEventListener('click', function () { stepLightbox(1); });
  closeBtn.addEventListener('click', closeLightbox);
  backdrop.addEventListener('click', function (e) {
    if (e.target === backdrop) closeLightbox();
  });
  document.addEventListener('keydown', function (e) {
    if (!backdrop.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  });
})();
