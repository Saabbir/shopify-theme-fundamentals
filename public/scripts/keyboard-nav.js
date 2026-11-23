// Lets ← / → move to the previous / next page in the sidebar order, for
// presenting the site like a slide deck. Off by default and opt-in via a
// small floating toggle button, rather than always-on, for two reasons:
//  - Arrow keys already do real work inside a form field, the search
//    dialog, a <select>, or a horizontally-scrollable code block (Starlight's
//    code blocks are keyboard-focusable specifically so arrow keys can
//    scroll a long line) — this is guarded below, but belt-and-suspenders.
//  - A screen reader's own "browse mode" virtual cursor can use arrow keys
//    to move through text without that always showing up as DOM focus,
//    which a page-level keydown listener can't reliably detect. Making this
//    opt-in means it never changes arrow-key behavior for anyone who hasn't
//    deliberately turned it on for a presentation.
(function () {
  var STORAGE_KEY = 'presentationMode';

  function isEnabled() {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function setEnabled(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
    } catch (e) {
      // localStorage unavailable (private browsing, quota) — toggle still
      // works for the rest of this page view, it just won't persist.
    }
  }

  function updateButton(button) {
    var on = isEnabled();
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.classList.toggle('presentation-toggle--on', on);
    button.textContent = on ? '⌨ Presentation mode: On (← →)' : '⌨ Presentation mode: Off';
    button.title = on
      ? 'Arrow keys move between pages. Click to turn off.'
      : 'Click to navigate pages with ← / → (useful when presenting).';
  }

  function ensureButton() {
    // Defensive only, same reasoning as checklist.js: avoids a duplicate
    // button if this script's top-level code ever runs more than once for
    // the same page view.
    var existing = document.querySelector('.presentation-toggle');
    if (existing) return existing;

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'presentation-toggle';
    button.addEventListener('click', function () {
      setEnabled(!isEnabled());
      updateButton(button);
      // Without this, the button itself is the focused element right after
      // the click, which the keydown guard below treats as "something else
      // is focused" and refuses to navigate on the very next arrow press.
      button.blur();
    });
    document.body.appendChild(button);
    updateButton(button);
    return button;
  }

  function navigate(rel) {
    // Starlight's own Pagination.astro (node_modules/@astrojs/starlight/components/Pagination.astro)
    // renders exactly `<a href="..." rel="prev">` / `<a href="..." rel="next">`
    // at the bottom of every page that has one — reusing that real link
    // means this always matches the site's actual sidebar order, including
    // any future reordering, with nothing to keep in sync by hand.
    var link = document.querySelector('a[rel="' + rel + '"]');
    if (link && link.href) {
      window.location.href = link.href;
    }
  }

  function onKeydown(event) {
    if (!isEnabled()) return;
    if (event.defaultPrevented) return;
    // Never fire alongside a modifier — those are other browser/OS shortcuts
    // (e.g. Alt+Left/Right for browser history on some setups), not this one.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // The real guard: only act when nothing more specific has focus. Covers
    // the search dialog's input, any form field, a <select>, a focused link
    // or button, and Starlight's keyboard-scrollable code blocks, all in one
    // check, without needing to special-case each one individually.
    if (document.activeElement && document.activeElement !== document.body) return;

    if (event.key === 'ArrowRight') {
      navigate('next');
    } else if (event.key === 'ArrowLeft') {
      navigate('prev');
    }
  }

  function init() {
    ensureButton();
  }

  // The keydown listener is bound exactly once for the life of the document,
  // even if this script re-executes on an Astro view-transition navigation —
  // re-binding it on every navigation would fire the navigation twice per
  // keypress after a few page changes.
  if (!window.__presentationModeKeydownBound) {
    window.__presentationModeKeydownBound = true;
    document.addEventListener('keydown', onKeydown);
  }

  // Covers both a plain full page load and an Astro view-transition
  // navigation, whichever this site ends up using (same as checklist.js).
  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('astro:page-load', init);
})();
