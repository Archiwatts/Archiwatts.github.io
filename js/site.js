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

  // Floating Back to Top button
  var topBtn = document.createElement('button');
  topBtn.type = 'button';
  topBtn.className = 'back-to-top';
  topBtn.setAttribute('aria-label', 'Back to top');
  topBtn.textContent = '\u2191 Top';
  document.body.appendChild(topBtn);

  function toggleTopBtn() {
    topBtn.classList.toggle('visible', window.scrollY > 420);
  }
  window.addEventListener('scroll', toggleTopBtn, { passive: true });
  toggleTopBtn();
  topBtn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Subtle scroll-reveal animations (respects reduced motion)
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealTargets = Array.prototype.slice.call(
    document.querySelectorAll('.work-card, .process-card, .info-panel, .bridge-banner, .home-img-grid figure')
  );
  if (!reduceMotion && 'IntersectionObserver' in window && revealTargets.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    revealTargets.forEach(function (el) {
      el.classList.add('reveal-ready');
      io.observe(el);
    });
  }

  // Muted hover-to-play on desktop video cards
  var supportsHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  var videoCards = Array.prototype.slice.call(document.querySelectorAll('.work-card[data-kind="video"]'));
  if (supportsHover && videoCards.length) {
    videoCards.forEach(function (card) {
      var vid = card.querySelector('video');
      if (!vid) return;
      card.addEventListener('mouseenter', function () {
        vid.muted = true;
        var p = vid.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      });
      card.addEventListener('mouseleave', function () {
        vid.pause();
      });
    });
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
          if (match) {
            card.classList.add('is-visible');
            shown += 1;
          }
        });

        updateGalleryCount(shown, workCards.length);
      });
    });
  }

  // Click-to-zoom near-fullscreen lightbox with shareable deep-links (#slug)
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
          '<button type="button" class="lightbox-btn" data-lb="copy">Copy Link</button>' +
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
  var copyBtn = backdrop.querySelector('[data-lb="copy"]');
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

  function updateHash(slug) {
    if (!window.history || !window.history.replaceState) return;
    var base = window.location.pathname + window.location.search;
    window.history.replaceState(null, '', slug ? base + '#' + slug : base);
  }

  function renderLightbox() {
    var card = activeList[activeIndex];
    if (!card) return;

    var kind = card.getAttribute('data-kind');
    var captionNode = card.querySelector('h3, figcaption, p');
    var title = captionNode ? captionNode.textContent.trim() : 'Artwork';
    titleEl.textContent = title;
    bodyEl.innerHTML = '';

    if (card.id) {
      updateHash(card.id);
      copyBtn.style.display = 'inline-block';
      copyBtn.textContent = 'Copy Link';
    } else {
      copyBtn.style.display = 'none';
    }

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
    updateHash('');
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

  copyBtn.addEventListener('click', function () {
    var url = window.location.href;
    function showCopied() {
      copyBtn.textContent = 'Copied \u2713';
      setTimeout(function () { copyBtn.textContent = 'Copy Link'; }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(showCopied, showCopied);
    } else {
      var tmp = document.createElement('input');
      tmp.value = url;
      document.body.appendChild(tmp);
      tmp.select();
      try { document.execCommand('copy'); } catch (err) {}
      document.body.removeChild(tmp);
      showCopied();
    }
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

  // Open matching piece automatically when visiting a deep-link (#slug)
  if (window.location.hash && window.location.hash.length > 1) {
    var targetId = window.location.hash.slice(1);
    var matchCard = document.getElementById(targetId);
    if (matchCard && lightboxCards.indexOf(matchCard) !== -1) {
      activeList = getVisibleCards();
      activeIndex = activeList.indexOf(matchCard);
      if (activeIndex !== -1) renderLightbox();
    }
  }
})();
