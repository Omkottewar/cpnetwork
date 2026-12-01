document.addEventListener('DOMContentLoaded', () => {

  /* ---------- Mobile nav ---------- */
  const hamburger = document.getElementById('hamburger');
  const navMenu = document.getElementById('nav-menu');

  if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('active');
      hamburger.classList.toggle('active', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('active');
        hamburger.classList.remove('active');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Header scroll effect ---------- */
  const header = document.getElementById('header');
  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll('.faq-item').forEach(item => {
    const trigger = item.querySelector('.faq-trigger');
    const body = item.querySelector('.faq-body');
    if (!trigger || !body) return;

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.toggle('open');
      trigger.setAttribute('aria-expanded', String(isOpen));
      body.style.maxHeight = isOpen ? body.scrollHeight + 'px' : '0';
    });
  });

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------- QR Sticker Carousel ---------- */
  const qrCarousel = document.getElementById('qr-carousel');
  if (qrCarousel) {
    const track = document.getElementById('qr-carousel-track');
    const slides = track ? track.querySelectorAll('.qr-carousel-slide') : [];
    const dotsContainer = document.getElementById('qr-carousel-dots');
    const prevBtn = document.getElementById('qr-carousel-prev');
    const nextBtn = document.getElementById('qr-carousel-next');
    const total = slides.length;

    if (track && total > 1) {
      let idx = 0;
      let autoTimer = null;
      const INTERVAL = 4500;

      for (let i = 0; i < total; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'qr-carousel-dot' + (i === 0 ? ' active' : '');
        dot.setAttribute('aria-label', 'Go to slide ' + (i + 1));
        dot.setAttribute('role', 'tab');
        dot.addEventListener('click', () => { goTo(i); resetAuto(); });
        dotsContainer.appendChild(dot);
      }
      const dots = dotsContainer.querySelectorAll('.qr-carousel-dot');

      const goTo = (n) => {
        idx = ((n % total) + total) % total;
        track.style.transform = 'translateX(-' + (idx * 100) + '%)';
        dots.forEach((d, i) => d.classList.toggle('active', i === idx));
      };

      const startAuto = () => { autoTimer = setInterval(() => goTo(idx + 1), INTERVAL); };
      const stopAuto = () => { if (autoTimer) { clearInterval(autoTimer); autoTimer = null; } };
      const resetAuto = () => { stopAuto(); startAuto(); };

      if (prevBtn) prevBtn.addEventListener('click', () => { goTo(idx - 1); resetAuto(); });
      if (nextBtn) nextBtn.addEventListener('click', () => { goTo(idx + 1); resetAuto(); });

      qrCarousel.addEventListener('mouseenter', stopAuto);
      qrCarousel.addEventListener('mouseleave', startAuto);

      let touchStartX = 0;
      qrCarousel.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; stopAuto(); }, { passive: true });
      qrCarousel.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 40) goTo(idx + (dx < 0 ? 1 : -1));
        startAuto();
      });

      startAuto();
    }
  }

  /* ---------- Certifications: emblem -> detail popup ---------- */
  const certDialog = document.getElementById('cert-dialog');
  if (certDialog) {
    const titleEl = certDialog.querySelector('#cert-dialog-title');
    const summaryEl = certDialog.querySelector('.cert-dialog-summary');
    const factsEl = certDialog.querySelector('.cert-dialog-facts');
    const FACTS = [
      ['entity', 'Legal entity'],
      ['reg', 'Registration no.'],
      ['issuedBy', 'Issued by'],
      ['issuedOn', 'Issued on'],
      ['validUntil', 'Valid until'],
      ['scope', 'Scope'],
    ];
    document.querySelectorAll('.cert-tile').forEach((tile) => {
      tile.addEventListener('click', () => {
        const d = tile.dataset;
        titleEl.textContent = d.fullTitle || '';
        summaryEl.textContent = d.summary || '';
        factsEl.replaceChildren();
        FACTS.forEach(([key, label]) => {
          if (!d[key]) return;
          const dt = document.createElement('dt');
          dt.textContent = label;
          const dd = document.createElement('dd');
          dd.textContent = d[key];
          factsEl.append(dt, dd);
        });
        if (typeof certDialog.showModal === 'function') certDialog.showModal();
        else certDialog.setAttribute('open', '');
      });
    });
    // Click on the dimmed backdrop closes the popup.
    certDialog.addEventListener('click', (e) => { if (e.target === certDialog) certDialog.close(); });
  }

  /* ---------- Contact form ---------- */
  const contactForm = document.getElementById('contact-form');
  const formSuccess = document.getElementById('form-success');

  if (contactForm) {
    // "Join our distributor network" on the home page links here with
    // ?enquiry=distributor — start the message for them.
    const enquiry = new URLSearchParams(window.location.search).get('enquiry');
    const messageBox = document.getElementById('message');
    if (enquiry === 'distributor' && messageBox && !messageBox.value) {
      messageBox.value = 'Hi, I would like to become a QR 4 Emergency distributor.\nMy city: \nBusiness / experience: ';
    }

    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';

    const setFeedback = (msg, isError) => {
      if (!formSuccess) return;
      formSuccess.textContent = msg;
      formSuccess.style.display = 'block';
      formSuccess.style.background = isError ? '#fee2e2' : '';
      formSuccess.style.color = isError ? '#991b1b' : '';
      formSuccess.style.borderColor = isError ? '#fecaca' : '';
      formSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      let isValid = true;
      let firstInvalid = null;
      const firstName = document.getElementById('first-name');
      const lastName  = document.getElementById('last-name');
      const email     = document.getElementById('email');
      const mobile    = document.getElementById('mobile');
      const message   = document.getElementById('message');

      // Accept the ways people actually type a mobile number:
      // "98765 43210", "+91 98765-43210", "09876543210" -> "9876543210".
      const normalizeMobile = (val) => {
        let d = val.replace(/\D/g, '');
        if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
        else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
        return d;
      };

      const validateField = (field, validationFn, errorId) => {
        const errorEl = document.getElementById(errorId);
        const ok = validationFn(field.value.trim());
        if (errorEl) errorEl.style.display = ok ? 'none' : 'block';
        field.style.borderColor = ok ? '' : '#e11d48';
        field.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok) {
          isValid = false;
          if (!firstInvalid) firstInvalid = field;
        }
      };

      validateField(firstName, val => val.length >= 1, 'first-name-error');
      validateField(lastName,  val => val.length >= 1, 'last-name-error');
      validateField(mobile,    val => /^[6-9]\d{9}$/.test(normalizeMobile(val)), 'mobile-error');
      validateField(email,     val => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), 'email-error');
      validateField(message,   val => val.length >= 10, 'message-error');

      if (!isValid) {
        // The field errors are small; take the visitor to the first one so
        // clicking "Send" never looks like nothing happened.
        setFeedback('✕ Please fix the highlighted fields and try again.', true);
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstInvalid.focus({ preventScroll: true });
        return;
      }
      if (formSuccess) formSuccess.style.display = 'none';

      const payload = {
        firstName: firstName.value.trim(),
        lastName:  lastName.value.trim(),
        email:     email.value.trim(),
        mobile:    normalizeMobile(mobile.value.trim()),
        message:   message.value.trim(),
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = 'Sending…';
      }

      // Give up after 20 s so a slow or stuck server shows an error instead
      // of leaving the button on "Sending…" forever.
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Could not send message. Please email support@qr4emergency.com directly.');
        }

        setFeedback('✓ Message sent — we\'ll reply within one business day.', false);
        contactForm.reset();
      } catch (err) {
        const msg = err.name === 'AbortError'
          ? 'The server took too long to respond. Please try again, or email support@qr4emergency.com.'
          : (err.message || 'Network error. Please try again.');
        setFeedback('✕ ' + msg, true);
      } finally {
        clearTimeout(timeout);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHTML;
        }
        setTimeout(() => {
          if (formSuccess) formSuccess.style.display = 'none';
        }, 8000);
      }
    });
  }

});
