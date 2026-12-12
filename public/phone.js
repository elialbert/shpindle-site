(() => {
  const phone = document.querySelector('.phone-frame');
  const screen = phone.querySelector('.phone-screen');
  const track = phone.querySelector('.phone-pages');
  const pages = [...track.children];
  const announcement = document.querySelector('.phone-announcement');
  let current = 1;
  let drag = null;

  function render(offset = 0) {
    track.style.transform = `translateX(calc(${-current * 100}% + ${offset}px))`;
  }

  function select(index) {
    current = Math.max(0, Math.min(pages.length - 1, index));
    pages.forEach((page, i) => {
      page.inert = i !== current;
      if (i === current) page.removeAttribute('aria-hidden');
      else page.setAttribute('aria-hidden', 'true');
    });
    announcement.textContent = `Page ${current + 1} of ${pages.length}`;
    render();
  }

  function finish(event, cancelled = false) {
    if (!drag || event.pointerId !== drag.id) return;
    const gesture = drag;
    drag = null;
    phone.classList.remove('is-dragging');
    if (phone.hasPointerCapture(event.pointerId)) {
      phone.releasePointerCapture(event.pointerId);
    }
    const resized = gesture.viewportWidth !== window.innerWidth
      || gesture.viewportHeight !== window.innerHeight;
    if (!cancelled && !resized && gesture.horizontal) {
      const distance = event.clientX - gesture.x;
      // Only recent movement counts as a flick; pausing before release cancels it.
      const recent = gesture.samples.find(sample => event.timeStamp - sample.time <= 100);
      const velocity = recent
        ? (event.clientX - recent.x) / Math.max(1, event.timeStamp - recent.time)
        : 0;
      const flick = Math.abs(distance) > 10 && Math.abs(velocity) > 0.5
        && Math.sign(velocity) === Math.sign(distance);
      if (Math.abs(distance) > screen.clientWidth * 0.25 || flick) {
        select(current + (distance < 0 ? 1 : -1));
        return;
      }
    }
    render();
  }

  phone.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      viewportWidth: window.innerWidth, viewportHeight: window.innerHeight,
      horizontal: false, samples: [{ x: event.clientX, time: event.timeStamp }]
    };
    phone.setPointerCapture(event.pointerId);
    phone.focus({ preventScroll: true });
  });

  phone.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        finish(event, true);
        return;
      }
      drag.horizontal = true;
      phone.classList.add('is-dragging');
    }
    drag.samples.push({ x: event.clientX, time: event.timeStamp });
    drag.samples = drag.samples.filter(sample => event.timeStamp - sample.time <= 120);
    const width = screen.clientWidth;
    const atEnd = (current === 0 && dx > 0) || (current === pages.length - 1 && dx < 0);
    const offset = atEnd
      ? Math.sign(dx) * width * 0.12 * (1 - Math.exp(-Math.abs(dx) / width))
      : Math.max(-width, Math.min(width, dx));
    render(offset);
  });

  phone.addEventListener('pointerup', event => finish(event));
  phone.addEventListener('pointercancel', event => finish(event, true));
  phone.addEventListener('lostpointercapture', event => finish(event, true));
  phone.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (drag) finish({ pointerId: drag.id }, true);
    select(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  window.addEventListener('resize', () => {
    if (drag) finish({ pointerId: drag.id }, true);
  });
  select(current);

  // Nudge: scrolling away from the top turns the mockup forward a page;
  // returning to the top turns it back.
  let turnTimer = null;
  function turn(step) {
    const target = current + step;
    if (drag || target < 0 || target > pages.length - 1) return false;
    const leaving = pages[current];
    const arriving = pages[target];
    const dir = step > 0 ? 'is-turning-forward' : 'is-turning-back';
    clearTimeout(turnTimer);
    pages.forEach(page => page.classList.remove('is-leaving', 'is-arriving'));
    phone.classList.remove('is-turning-forward', 'is-turning-back');
    phone.classList.add('is-turning', dir);
    leaving.classList.add('is-leaving');
    arriving.classList.add('is-arriving');
    select(target);
    turnTimer = setTimeout(() => {
      phone.classList.remove('is-turning', dir);
      leaving.classList.remove('is-leaving');
      arriving.classList.remove('is-arriving');
    }, 320);
    return true;
  }

  // px scrolled before the forward turn fires: further on the stacked
  // mobile layout (matches the 860px breakpoint in style.css).
  const mobile = window.matchMedia('(max-width: 860px)');
  const turnAt = () => (mobile.matches ? 400 : 100);
  const startY = window.scrollY;
  let turned = false;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (!turned) {
      // Ignore scroll events from restored positions; wait for real movement.
      if (Math.abs(y - startY) < 2 || y < turnAt()) return;
      turned = true;
      turn(1);
    } else if (y <= 2) {
      turned = false;
      turn(-1);
    }
  }, { passive: true });
})();
