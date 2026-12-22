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
    document.querySelectorAll('.work-card, .process-card, .info-panel, .bridge-banner, .featured-loop, .viewer-card, .home-img-grid figure')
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

  // Default video volume, playing state badge sync & desktop muted hover-to-play
  var supportsHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  var videoCards = Array.prototype.slice.call(document.querySelectorAll('.work-card[data-kind="video"]'));
  if (videoCards.length) {
    videoCards.forEach(function (card) {
      var vid = card.querySelector('video');
      if (!vid) return;
      var volAttr = vid.getAttribute('data-volume');
      var vol = volAttr !== null ? parseFloat(volAttr) : 0.5;
      if (!isNaN(vol)) vid.volume = vol;
      vid.muted = false;
      var hoverPreviewing = false;
      vid.addEventListener('play', function () {
        card.classList.add('is-playing');
      });
      vid.addEventListener('pause', function () {
        card.classList.remove('is-playing');
      });
      if (supportsHover) {
        card.addEventListener('mouseenter', function () {
          if (!vid.paused) return;
          hoverPreviewing = true;
          vid.muted = true;
          var p = vid.play();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        });
        card.addEventListener('mouseleave', function () {
          if (hoverPreviewing) {
            vid.pause();
            vid.muted = false;
            hoverPreviewing = false;
          }
        });
      }
    });
  }

  // Gallery filter pills (All / Motion & Video / Stills + auto-generated Tool pills)
  var filterGroup = document.querySelector('.filter-pills');
  var workCards = Array.prototype.slice.call(document.querySelectorAll('.work-card[data-kind]'));
  var countEl = document.querySelector('.gallery-count');

  function updateGalleryCount(shown, total) {
    if (countEl) {
      countEl.textContent = 'Showing ' + shown + ' of ' + total + ' \u00b7 Click any piece to inspect';
    }
  }

  if (filterGroup && workCards.length) {
    var tagCounts = {};
    workCards.forEach(function (card) {
      var raw = card.getAttribute('data-tools') || '';
      raw.split(',').forEach(function (t) {
        var clean = t.trim();
        if (!clean) return;
        tagCounts[clean] = (tagCounts[clean] || 0) + 1;
      });
    });

    var topTags = Object.keys(tagCounts)
      .filter(function (tag) {
        return tagCounts[tag] >= 2 && tag !== 'Blender 3D';
      })
      .sort(function (a, b) {
        return tagCounts[b] - tagCounts[a];
      })
      .slice(0, 4);

    if (topTags.length) {
      var divider = document.createElement('span');
      divider.className = 'filter-divider';
      divider.setAttribute('aria-hidden', 'true');
      filterGroup.appendChild(divider);

      topTags.forEach(function (tag) {
        var pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'filter-pill tool-pill';
        pill.setAttribute('data-filter-tool', tag);
        pill.setAttribute('aria-pressed', 'false');
        pill.textContent = tag + ' (' + tagCounts[tag] + ')';
        filterGroup.appendChild(pill);
      });
    }

    var allFilterButtons = Array.prototype.slice.call(
      filterGroup.querySelectorAll('.filter-pill[data-filter], .filter-pill[data-filter-tool]')
    );

    allFilterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var kindFilter = btn.getAttribute('data-filter');
        var toolFilter = btn.getAttribute('data-filter-tool');

        allFilterButtons.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        var shown = 0;
        workCards.forEach(function (card) {
          var match = false;
          if (toolFilter) {
            var cardTools = (card.getAttribute('data-tools') || '').split(',').map(function (t) {
              return t.trim();
            });
            match = cardTools.indexOf(toolFilter) !== -1;
          } else {
            var kind = card.getAttribute('data-kind');
            match = kindFilter === 'all' || kind === kindFilter;
          }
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

  // Click-to-zoom near-fullscreen lightbox with deep-links, Final/Nodes toggle & related series links
  var lightboxCards = Array.prototype.slice.call(document.querySelectorAll('.work-card[data-kind], .process-card[data-kind]'));
  if (lightboxCards.length) {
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
          '<button type="button" class="lightbox-btn" data-lb="toggle-alt" style="display:none">Nodes / Wireframe</button>' +
          '<button type="button" class="lightbox-btn" data-lb="copy">Copy Link</button>' +
          '<button type="button" class="lightbox-btn" data-lb="prev">\u2190 Prev</button>' +
          '<button type="button" class="lightbox-btn" data-lb="next">Next \u2192</button>' +
          '<button type="button" class="lightbox-btn" data-lb="close">Close \u2715</button>' +
        '</div>' +
      '</div>' +
      '<div class="lightbox-body"></div>' +
      '<div class="lightbox-meta">' +
        '<div class="lightbox-note-wrap">' +
          '<div class="lightbox-note"></div>' +
          '<div class="lightbox-related"></div>' +
        '</div>' +
        '<div class="lightbox-tools"></div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(backdrop);

  var titleEl = backdrop.querySelector('.lightbox-title');
  var bodyEl = backdrop.querySelector('.lightbox-body');
  var noteEl = backdrop.querySelector('.lightbox-note');
  var relatedEl = backdrop.querySelector('.lightbox-related');
  var toolsEl = backdrop.querySelector('.lightbox-tools');
  var altBtn = backdrop.querySelector('[data-lb="toggle-alt"]');
  var copyBtn = backdrop.querySelector('[data-lb="copy"]');
  var prevBtn = backdrop.querySelector('[data-lb="prev"]');
  var nextBtn = backdrop.querySelector('[data-lb="next"]');
  var closeBtn = backdrop.querySelector('[data-lb="close"]');

  var activeList = [];
  var activeIndex = -1;
  var showingAlt = false;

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

  function renderLightboxMedia(card) {
    var kind = card.getAttribute('data-kind');
    var altSrc = card.getAttribute('data-alt-src');
    var altLabel = card.getAttribute('data-alt-label') || 'Nodes / Wireframe';
    bodyEl.innerHTML = '';

    if (altSrc && showingAlt) {
      var altImg = document.createElement('img');
      altImg.src = altSrc;
      altImg.alt = titleEl.textContent + ' \u2014 ' + altLabel;
      bodyEl.appendChild(altImg);
      altBtn.style.display = 'inline-block';
      altBtn.textContent = 'Show Final';
      return;
    }

    if (altSrc) {
      altBtn.style.display = 'inline-block';
      altBtn.textContent = 'Show ' + altLabel;
    } else {
      altBtn.style.display = 'none';
    }

    if (kind === 'video') {
      var srcNode = card.querySelector('video source');
      var inlineVid = card.querySelector('video');
      var vid = document.createElement('video');
      vid.controls = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.autoplay = true;
      vid.muted = false;
      var volAttr = inlineVid && inlineVid.getAttribute('data-volume');
      var parsedVol = volAttr !== null ? parseFloat(volAttr) : 0.6;
      if (!isNaN(parsedVol)) vid.volume = parsedVol;
      if (srcNode) {
        var source = document.createElement('source');
        source.src = srcNode.getAttribute('src').replace(/#t=[^#]+$/, '');
        source.type = srcNode.getAttribute('type') || 'video/mp4';
        vid.appendChild(source);
      }
      bodyEl.appendChild(vid);
      var playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {
          vid.muted = true;
          vid.play().catch(function () {});
        });
      }
    } else {
      var imgNode = card.querySelector('img');
      if (imgNode) {
        var img = document.createElement('img');
        img.src = imgNode.getAttribute('src');
        img.alt = imgNode.getAttribute('alt') || titleEl.textContent;
        bodyEl.appendChild(img);
      }
    }
  }

  function renderLightbox() {
    var card = activeList[activeIndex];
    if (!card) return;

    showingAlt = false;
    var kind = card.getAttribute('data-kind');
    var captionNode = card.querySelector('h3, figcaption, p');
    var title = captionNode ? captionNode.textContent.trim() : 'Artwork';
    var fbLabel = card.querySelector('.flipbook-spread-label');
    var fbPill = card.querySelector('.flipbook-pill');
    if (fbLabel && fbPill) {
      titleEl.textContent = title + ' \u2014 ' + fbLabel.textContent.trim() + ' (' + fbPill.textContent.replace(/^FLIPBOOK\s*\u00b7\s*/, '') + ')';
    } else {
      titleEl.textContent = title;
    }

    if (card.id) {
      updateHash(card.id);
      copyBtn.style.display = 'inline-block';
      copyBtn.textContent = 'Copy Link';
    } else {
      copyBtn.style.display = 'none';
    }

    renderLightboxMedia(card);

    var customNote = card.getAttribute('data-note');
    var fallbackMeta =
      (kind === 'video' ? 'Motion & Video' : 'Still Artwork') +
      ' \u00b7 ' + (activeIndex + 1) + ' of ' + activeList.length +
      ' \u00b7 Use \u2190 \u2192 or Esc';
    noteEl.textContent = customNote ? customNote + '  (' + (activeIndex + 1) + '/' + activeList.length + ')' : fallbackMeta;

    // Companion / related series jump chips
    relatedEl.innerHTML = '';
    var relAttr = card.getAttribute('data-related');
    if (relAttr) {
      var relIds = relAttr.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var validRel = relIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);
      if (validRel.length) {
        var label = document.createElement('span');
        label.textContent = 'Series:';
        relatedEl.appendChild(label);
        validRel.forEach(function (targetCard) {
          var tCap = targetCard.querySelector('h3, figcaption, p');
          var tTitle = tCap ? tCap.textContent.trim() : targetCard.id;
          var jumpBtn = document.createElement('button');
          jumpBtn.type = 'button';
          jumpBtn.className = 'lb-related-btn';
          jumpBtn.textContent = tTitle + ' \u2192';
          jumpBtn.addEventListener('click', function () {
            activeList = lightboxCards;
            activeIndex = lightboxCards.indexOf(targetCard);
            if (activeIndex !== -1) renderLightbox();
          });
          relatedEl.appendChild(jumpBtn);
        });
      }
    }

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

  altBtn.addEventListener('click', function () {
    var card = activeList[activeIndex];
    if (!card || !card.getAttribute('data-alt-src')) return;
    showingAlt = !showingAlt;
    renderLightboxMedia(card);
  });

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
  }

  // Backrooms / Liminal Motif (Level 1 · VHS Archive) & Scroll-Reactive Static Ambiance
  var bgWall = document.createElement('div');
  bgWall.className = 'bg-wallpaper';
  bgWall.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(bgWall, document.body.firstChild);

  var actLayer = document.createElement('div');
  actLayer.className = 'act-tile-overlay';
  actLayer.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(actLayer, bgWall.nextSibling);

  var grainLayer = document.createElement('div');
  grainLayer.className = 'grain-overlay';
  grainLayer.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(grainLayer, actLayer.nextSibling);

  var sCanvas = document.createElement('canvas');
  sCanvas.id = 'static-canvas';
  sCanvas.width = 160;
  sCanvas.height = 90;
  sCanvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(sCanvas);

  var trackBar = document.createElement('div');
  trackBar.className = 'vhs-track-bar';
  trackBar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(trackBar);

  var recHud = document.createElement('div');
  recHud.className = 'rec-hud';
  recHud.setAttribute('aria-hidden', 'true');
  recHud.innerHTML = '<span class="rec-dot"></span><span>REC \u00b7 CAM-04 \u00b7 <span id="rec-clock">00:00:00</span> \u00b7 <span id="rec-sig">LOCKED</span></span>';
  document.body.appendChild(recHud);

  var mainEl = document.querySelector('main');
  if (mainEl) {
    var fluor = document.createElement('div');
    fluor.className = 'fluor-strip';
    fluor.setAttribute('aria-hidden', 'true');
    mainEl.insertBefore(fluor, mainEl.firstChild);
  }

  var navEl = document.querySelector('nav');
  if (navEl) {
    var tele = document.createElement('div');
    tele.className = 'sidebar-telemetry';
    tele.innerHTML =
      '<span>STATUS: <strong>ARCHIVE ONLINE</strong></span>' +
      '<span>BALLAST: <strong>60Hz HUM</strong></span>' +
      '<span>COORDS: <strong>25.8195\u00b0 N, 80.3553\u00b0 W</strong></span>';
    navEl.appendChild(tele);
  }

  var isGraphic = document.body.id === 'graphic';
  var badgePrefix = isGraphic ? 'FILE #' : 'ARTIFACT #';
  var galleryCards = Array.prototype.slice.call(document.querySelectorAll('.work-card[data-kind]'));
  galleryCards.forEach(function (card, i) {
    if (!card.querySelector('.specimen-badge')) {
      var badge = document.createElement('span');
      badge.className = 'specimen-badge';
      badge.textContent = badgePrefix + String(i + 1).padStart(2, '0');
      card.insertBefore(badge, card.firstChild);
    }
    var noteText = card.getAttribute('data-note');
    if (noteText && !card.querySelector('.card-desc')) {
      var descEl = document.createElement('p');
      descEl.className = 'card-desc';
      descEl.textContent = noteText;
      var fig = card.querySelector('figure');
      if (fig) {
        fig.appendChild(descEl);
      } else {
        card.appendChild(descEl);
      }
    }
  });

  var threshold = document.createElement('div');
  threshold.className = 'threshold-backdrop';
  threshold.setAttribute('role', 'dialog');
  threshold.setAttribute('aria-modal', 'true');
  threshold.setAttribute('aria-label', 'Threshold Liminal Showcase');
  threshold.innerHTML =
    '<div class="threshold-card">' +
      '<div class="teaser-kicker" style="color:#fc6600;">ANOMALY DETECTED // ARCHIWATTS BUILD LOG</div>' +
      '<h3>Threshold: The Liminal Showcase</h3>' +
      '<p>You found the hidden exit out of the 2D portfolio. This upcoming browser experience connects Brandon Hernandez\u2019s architectural models inside an atmospheric Backrooms-inspired spatial network\u2014part architectural gallery, part liminal exploration.</p>' +
      '<p style="color:#d4b86a;">STATUS: PROTOTYPING ENVIRONMENTS &amp; LIGHTING \u00b7 STAY TUNED ON ARCHIWATTS.COM</p>' +
      '<button type="button" class="lightbox-btn" data-close-threshold>[ RETURN TO FLOOR 00 ]</button>' +
    '</div>';
  document.body.appendChild(threshold);

  function openThreshold() { threshold.classList.add('open'); }
  function closeThreshold() { threshold.classList.remove('open'); }

  var footerEl = document.querySelector('footer');
  if (footerEl) {
    var noclipWrap = document.createElement('p');
    var noclipBtn = document.createElement('button');
    noclipBtn.type = 'button';
    noclipBtn.className = 'noclip-btn';
    noclipBtn.textContent = '[ // NO-CLIP TO LEVEL ?? ]';
    noclipBtn.addEventListener('click', openThreshold);
    noclipWrap.appendChild(noclipBtn);
    footerEl.appendChild(noclipWrap);
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-open-threshold]')).forEach(function (el) {
    el.addEventListener('click', openThreshold);
  });
  threshold.querySelector('[data-close-threshold]').addEventListener('click', closeThreshold);
  threshold.addEventListener('click', function (e) { if (e.target === threshold) closeThreshold(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeThreshold(); });

  var recStart = Date.now();
  var clockEl = document.getElementById('rec-clock');
  var sigEl = document.getElementById('rec-sig');
  setInterval(function () {
    var s = Math.floor((Date.now() - recStart) / 1000);
    if (clockEl) {
      clockEl.textContent =
        String(Math.floor(s / 3600)).padStart(2, '0') + ':' +
        String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ':' +
        String(s % 60).padStart(2, '0');
    }
  }, 1000);

  var lbObserver = new MutationObserver(function () {
    var open = !!document.querySelector('.lightbox-backdrop.open');
    document.body.classList.toggle('lightbox-open', open);
  });
  lbObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });

  // Interactive 3D Showcase model switcher (all 15 architectural GLB models)
  var mainViewer = document.getElementById('main-model-viewer');
  var viewerTitle = document.getElementById('viewer-title');
  var viewerCounter = document.getElementById('viewer-counter');
  var viewerMeta = document.getElementById('viewer-meta');
  var viewerDesc = document.getElementById('viewer-desc');
  var viewerPrev = document.getElementById('viewer-prev');
  var viewerNext = document.getElementById('viewer-next');
  var viewerPills = Array.prototype.slice.call(document.querySelectorAll('.viewer-pill[data-model-src]'));
  if (mainViewer && viewerPills.length) {
    var currentModelIdx = 0;
    function selectModel(idx) {
      currentModelIdx = (idx + viewerPills.length) % viewerPills.length;
      var pill = viewerPills[currentModelIdx];
      var src = pill.getAttribute('data-model-src');
      var title = pill.getAttribute('data-model-title') || pill.textContent.trim();
      var meta = pill.getAttribute('data-model-meta') || '';
      var desc = pill.getAttribute('data-model-desc') || '';
      mainViewer.setAttribute('src', src);
      mainViewer.setAttribute('alt', 'Interactive 3D model of ' + title + ' by Brandon Hernandez');
      if (viewerTitle) viewerTitle.innerHTML = 'Interactive 3D Showcase &mdash; ' + title;
      if (viewerCounter) viewerCounter.textContent = (currentModelIdx + 1) + ' / ' + viewerPills.length;
      if (viewerMeta) viewerMeta.textContent = meta;
      if (viewerDesc) viewerDesc.textContent = desc;
      viewerPills.forEach(function (b, i) {
        var active = i === currentModelIdx;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    }
    viewerPills.forEach(function (pill, idx) {
      pill.addEventListener('click', function () { selectModel(idx); });
    });
    if (viewerPrev) viewerPrev.addEventListener('click', function () { selectModel(currentModelIdx - 1); });
    if (viewerNext) viewerNext.addEventListener('click', function () { selectModel(currentModelIdx + 1); });
  }

  // Interactive Flipbook Cards (AI in Art Zine, Hidden Gems Brand, etc.)
  var flipbookCards = Array.prototype.slice.call(document.querySelectorAll('.flipbook-card[data-pages]'));
  flipbookCards.forEach(function (card) {
    var pages = [];
    try {
      pages = JSON.parse(card.getAttribute('data-pages') || '[]');
    } catch (err) {
      pages = [];
    }
    if (!pages.length) return;

    var img = card.querySelector('.flipbook-img');
    var pill = card.querySelector('.flipbook-pill');
    var labelEl = card.querySelector('.flipbook-spread-label');
    var prevBtnFb = card.querySelector('.flipbook-prev');
    var nextBtnFb = card.querySelector('.flipbook-next');
    var dotsWrap = card.querySelector('.flipbook-dots');
    var barEl = card.querySelector('.flipbook-bar');
    var captionNode = card.querySelector('figcaption');
    var baseTitle = captionNode ? captionNode.textContent.trim() : 'Flipbook';
    var pageIdx = 0;

    var dots = [];
    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      pages.forEach(function (pg, i) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'flipbook-dot' + (i === 0 ? ' is-active' : '');
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-selected', String(i === 0));
        dot.setAttribute('aria-label', 'Page ' + (i + 1) + ': ' + (pg.label || ''));
        dot.addEventListener('click', function (e) {
          e.stopPropagation();
          setPage(i);
        });
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    }

    function setPage(nextIdx) {
      pageIdx = (nextIdx + pages.length) % pages.length;
      var page = pages[pageIdx];
      if (img) {
        img.classList.add('is-flipping');
        setTimeout(function () {
          img.setAttribute('src', page.src);
          img.setAttribute('alt', baseTitle + ' \u2014 ' + (page.label || ('Page ' + (pageIdx + 1))));
          img.classList.remove('is-flipping');
        }, 90);
      }
      if (pill) {
        pill.textContent = 'FLIPBOOK \u00b7 ' + (pageIdx + 1) + ' / ' + pages.length;
      }
      if (labelEl) {
        labelEl.textContent = page.label || ('Page ' + (pageIdx + 1));
      }
      dots.forEach(function (d, i) {
        var active = i === pageIdx;
        d.classList.toggle('is-active', active);
        d.setAttribute('aria-selected', String(active));
      });
    }

    if (prevBtnFb) {
      prevBtnFb.addEventListener('click', function (e) {
        e.stopPropagation();
        setPage(pageIdx - 1);
      });
    }
    if (nextBtnFb) {
      nextBtnFb.addEventListener('click', function (e) {
        e.stopPropagation();
        setPage(pageIdx + 1);
      });
    }
    if (barEl) {
      barEl.addEventListener('click', function (e) {
        e.stopPropagation();
      });
    }
  });

  if (sCanvas.getContext) {
    var ctx = sCanvas.getContext('2d');
    var imgData = ctx.createImageData(sCanvas.width, sCanvas.height);
    var buf = imgData.data;
    var boost = 0;
    var baseGrain = 0.34;
    var scrollDepth = 0;

    function updateScrollGrain() {
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollDepth = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      var grainOp = Math.min(0.72, baseGrain + scrollDepth * 0.34 + boost * 1.1);
      grainLayer.style.setProperty('--grain-op', grainOp.toFixed(3));
    }
    updateScrollGrain();

    setInterval(function () {
      if (!document.body.classList.contains('lightbox-open')) {
        for (var i = 0; i < buf.length; i += 4) {
          var v = (Math.random() * 255) | 0;
          buf[i] = v;
          buf[i + 1] = Math.min(255, (v * 0.98) | 0);
          buf[i + 2] = (v * 0.85) | 0;
          buf[i + 3] = 255;
        }
        ctx.putImageData(imgData, 0, 0);
        sCanvas.style.setProperty('--static-op', (0.06 + scrollDepth * 0.10 + boost).toFixed(3));
        updateScrollGrain();
      }
      boost *= 0.84;
      if (boost < 0.002) boost = 0;
    }, reduceMotion ? 110 : 75);

    var lastY = window.scrollY;
    var scrollTimer = null;
    var barY = 22;

    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      var dy = y - lastY;
      lastY = y;
      var speed = Math.min(Math.abs(dy), 80);

      boost = Math.min(0.14, boost + speed * 0.0018);
      updateScrollGrain();
      actLayer.style.backgroundPosition = '0 ' + (-(y * 0.12)).toFixed(1) + 'px';
      if (!reduceMotion) {
        barY = (barY + (dy > 0 ? 7 : -7) + 100) % 100;
        trackBar.style.top = barY + '%';
        trackBar.style.opacity = String(Math.min(0.85, 0.22 + speed * 0.009));
      }

      document.body.classList.add('is-scrolling');
      if (sigEl) sigEl.textContent = 'TRACKING';

      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        document.body.classList.remove('is-scrolling');
        trackBar.style.opacity = '0';
        if (sigEl) sigEl.textContent = 'LOCKED';
      }, 220);
    }, { passive: true });
  }
})();
