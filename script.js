  (function () {
    /* ---------- Hero headline: pink underline draws under "Actually" ----------
       Fires once, the first time the headline scrolls into view — like someone
       underlining the word by hand as you arrive at it. */
    var heroTitle = document.querySelector('.hero-title');
    if (heroTitle) {
      if ('IntersectionObserver' in window) {
        var titleObs = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) {
              heroTitle.classList.add('drawn');
              titleObs.disconnect();
              break;
            }
          }
        }, { threshold: 0.35 });
        titleObs.observe(heroTitle);
      } else {
        heroTitle.classList.add('drawn');
      }
    }

    var pages = {
      home: document.getElementById('page-home'),
      quote: document.getElementById('page-quote'),
      interior: document.getElementById('page-interior'),
      ppf: document.getElementById('page-ppf'),
      commercial: document.getElementById('page-commercial'),
      exterior: document.getElementById('page-exterior'),
      screen: document.getElementById('page-screen'),
      chrome: document.getElementById('page-chrome')
    };
    var titles = {
      home: 'Indigo Wraps — Vinyl Wrap Studio',
      quote: 'Get Your Exact Quote — Indigo Wraps',
      interior: 'Interior Trim Wraps in Waltham, MA — Indigo Wraps',
      ppf: 'Paint Protection Film — First Batch — Indigo Wraps',
      commercial: 'Commercial & Storefront Vinyl — Indigo Wraps',
      exterior: 'Full Exterior Wrap — First Batch — Indigo Wraps',
      screen: 'Screen Protectors & Other Projects — Indigo Wraps',
      chrome: 'Chrome Delete in Waltham, MA — Indigo Wraps'
    };
    var routes = {
      '#home': 'home',
      '#quote': 'quote',
      '#interior-trim': 'interior',
      '#paint-protection': 'ppf',
      '#commercial': 'commercial',
      '#full-exterior': 'exterior',
      '#screen-protectors': 'screen',
      '#chrome-delete': 'chrome',
      '#services': 'home'
    };
    var current = 'home';

    function show(key, scrollToServices) {
      if (!pages[key]) key = 'home';
      current = key;
      for (var k in pages) {
        if (pages.hasOwnProperty(k)) pages[k].classList.toggle('active', k === key);
      }
      document.title = titles[key] || titles.home;
      if (scrollToServices && key === 'home') {
        var svc = document.getElementById('services');
        if (svc) { svc.scrollIntoView(); return; }
      }
      window.scrollTo(0, 0);
      updateGallery();
    }

    var anchors = { '#how': 'how', '#faq': 'faq', '#our-work': 'hgallery', '#contact': 'contact' };
    function fromHash() {
      var h = window.location.hash || '#home';
      if (anchors[h]) {
        show('home');
        var el = document.getElementById(anchors[h]);
        if (el) { el.scrollIntoView(); }
        return;
      }
      var key = routes[h] || 'home';
      show(key, h === '#services');
    }
    window.addEventListener('hashchange', fromHash);

    /* ---------- Vinyl peel + zoom-through on service cards ---------- */
    var veil = document.getElementById('zoom-veil');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var peelBusy = false;

    function navigate(hash) {
      if (window.location.hash === hash) { fromHash(); }
      else { window.location.hash = hash; }
    }

    var cards = document.querySelectorAll('[data-peel-link]');
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener('click', function (e) {
        var target = this.getAttribute('href');
        if (!target || target.charAt(0) !== '#') return;
        if (peelBusy) { e.preventDefault(); return; }
        if (reduceMotion.matches) return; /* plain navigation */
        e.preventDefault();
        peelBusy = true;
        var card = this;
        var r = card.getBoundingClientRect();
        card.classList.add('is-peeling');
        /* Zoom-through veil: starts exactly over the card, expands to full screen */
        veil.classList.remove('go', 'fade');
        veil.style.left = r.left + 'px';
        veil.style.top = r.top + 'px';
        veil.style.width = r.width + 'px';
        veil.style.height = r.height + 'px';
        veil.style.borderRadius = '22px';
        void veil.offsetWidth; /* restart transition */
        veil.classList.add('go');
        veil.style.left = '0px';
        veil.style.top = '0px';
        veil.style.width = window.innerWidth + 'px';
        veil.style.height = window.innerHeight + 'px';
        veil.style.borderRadius = '0px';
        window.setTimeout(function () {
          navigate(target);
          card.classList.remove('is-peeling');
          veil.classList.add('fade');
          window.setTimeout(function () {
            veil.classList.remove('go', 'fade');
            peelBusy = false;
          }, 320);
        }, 520);
      });
    }

    /* ---------- Quote CTAs pre-select the service ---------- */
    var quoteLinks = document.querySelectorAll('[data-quote-service]');
    for (var j = 0; j < quoteLinks.length; j++) {
      quoteLinks[j].addEventListener('click', function () {
        var val = this.getAttribute('data-quote-service');
        var radios = document.querySelectorAll('input[name="service"]');
        for (var n = 0; n < radios.length; n++) {
          if (radios[n].value === val) { radios[n].checked = true; }
        }
      });
    }

    /* ---------- Polaroid gallery: tape slap, then photos, then manual control ----------
       Nothing here is tied to page-scroll position. The page scrolls
       vertically as always; the gallery row moves only when the visitor
       swipes, drags, or taps the arrows. The entrance sequence fires ONCE,
       when the section first comes into view: the tape slaps across left
       to right (~0.58s), then the photos swing into their tilts. After
       that, all three photos stay exactly where the visitor leaves them —
       centred in the viewport, all three are still there. */
    var gWrap = document.getElementById('hgallery');
    var gViewport = document.getElementById('hgallery-viewport');
    var gTrack = document.getElementById('hgallery-track');
    var gBar = document.getElementById('hgallery-bar');
    var gPrev = document.getElementById('hgallery-prev');
    var gNext = document.getElementById('hgallery-next');
    var galleryFired = false;
    var galleryTouched = false;

    function updateGallery() {
      /* Progress bar + arrow states mirror the ROW's own sideways scroll. */
      if (!gViewport) return;
      var max = gViewport.scrollWidth - gViewport.clientWidth;
      var p = max > 0 ? gViewport.scrollLeft / max : 0;
      if (gBar) gBar.style.transform = 'scaleX(' + p + ')';
      if (gPrev) gPrev.disabled = gViewport.scrollLeft <= 4;
      if (gNext) gNext.disabled = max <= 0 || gViewport.scrollLeft >= max - 4;
    }

    if (gWrap && gViewport) {
      if (reduceMotion.matches || !('IntersectionObserver' in window)) {
        galleryFired = true;
        gWrap.classList.add('tape-in', 'photos-on');
      } else {
        /* Panels are NOT pre-hidden on load: until the section first
           scrolls into view they sit in their natural, fully visible
           state, so the photos and the quote button are never stuck
           invisible if this observer never runs. The moment the section
           enters, the armed (tipped-back) state and the tape slap land
           in the same beat — the panels themselves are still below the
           fold, under the section heading, at that point — and the
           photos swing in once the tape has landed. */
        var gObs = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting && !galleryFired) {
              galleryFired = true;
              gObs.disconnect();
              /* 1) Arm + tape slap in one beat. */
              gWrap.classList.add('gallery-armed', 'tape-in');
              /* 2) Only after the tape lands do the photos rotate in. */
              window.setTimeout(function () {
                gWrap.classList.add('photos-on');
                /* 3) Scroll cue: nudge the row right and ease it back, so
                   visitors see there is more to swipe — unless they have
                   already grabbed the row themselves. */
                window.setTimeout(function () {
                  if (!galleryTouched && gViewport.scrollLeft <= 4) {
                    gViewport.scrollTo({ left: 72, behavior: 'smooth' });
                    window.setTimeout(function () {
                      if (!galleryTouched && gViewport.scrollLeft > 4) {
                        gViewport.scrollTo({ left: 0, behavior: 'smooth' });
                      }
                    }, 700);
                  }
                }, 550);
              }, 620);
              break;
            }
          }
        }, { threshold: 0.25, rootMargin: '0px 0px -10% 0px' });
        gObs.observe(gWrap);
      }

      ['pointerdown', 'touchstart', 'wheel'].forEach(function (ev) {
        gViewport.addEventListener(ev, function () { galleryTouched = true; }, { passive: true });
      });
      gViewport.addEventListener('scroll', updateGallery, { passive: true });
      window.addEventListener('resize', updateGallery);

      function stepGallery(dir) {
        var panel = gTrack.querySelector('.hpanel');
        var w = panel ? panel.getBoundingClientRect().width + 20 : gViewport.clientWidth * 0.85;
        gViewport.scrollBy({ left: dir * w, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }
      if (gPrev) gPrev.addEventListener('click', function () { stepGallery(-1); });
      if (gNext) gNext.addEventListener('click', function () { stepGallery(1); });

      /* Mouse drag-to-scroll for desktop; touch swipe is native. Vertical
         page scrolling is untouched — drags only move the row sideways. */
      var dragOn = false, dragX = 0, dragStart = 0, dragMoved = false;
      gViewport.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse') return;
        dragOn = true; dragMoved = false;
        dragX = e.clientX; dragStart = gViewport.scrollLeft;
        gViewport.classList.add('is-dragging');
      });
      gViewport.addEventListener('pointermove', function (e) {
        if (!dragOn) return;
        var dx = e.clientX - dragX;
        if (Math.abs(dx) > 4) dragMoved = true;
        gViewport.scrollLeft = dragStart - dx;
      });
      function dragEnd() { dragOn = false; gViewport.classList.remove('is-dragging'); }
      gViewport.addEventListener('pointerup', dragEnd);
      gViewport.addEventListener('pointercancel', dragEnd);
      gViewport.addEventListener('click', function (e) { if (dragMoved) { e.preventDefault(); e.stopPropagation(); dragMoved = false; } }, true);

      updateGallery();
    }

    /* ---------- Header menu toggle (small widths) ---------- */
    var navToggle = document.getElementById('nav-toggle');
    var topNav = document.getElementById('top-nav');
    if (navToggle && topNav) {
      navToggle.addEventListener('click', function () {
        var open = topNav.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      var navLinks = topNav.querySelectorAll('a');
      for (var m = 0; m < navLinks.length; m++) {
        navLinks[m].addEventListener('click', function () {
          topNav.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
        });
      }
    }
    fromHash();
    updateGallery();

    /* ---------- Quote form -> mailto ---------- */
    var form = document.getElementById('quote-form');
    var done = document.getElementById('form-done');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = new FormData(form);
      var lines = [
        'Full Name: ' + (data.get('name') || ''),
        'Phone Number: ' + (data.get('phone') || ''),
        'Email Address: ' + (data.get('email') || ''),
        'Vehicle / Project: ' + (data.get('vehicle') || ''),
        'Service Needed: ' + (data.get('service') || ''),
        'Project Details / Notes:',
        (data.get('details') || '(none)')
      ];
      var subject = 'Quote Request — Indigo Wraps (' + (data.get('service') || 'Wrap') + ')';
      var href = 'mailto:wrapsbyindigo@proton.me'
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(lines.join('\n'));
      done.innerHTML = '<strong>Almost done!</strong> Your email app is opening with your quote request addressed to wrapsbyindigo@proton.me — attach a few photos of your vehicle to that email before you send, and your quote comes back the same day. Nothing came up? Email us at wrapsbyindigo@proton.me or call (617) 855-8876.';
      done.classList.add('show');
      window.location.href = href;
      done.scrollIntoView({ block: 'center' });
    });
  })();