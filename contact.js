export function initContact(directory) {
  const contact = document.querySelector('#contact');
  const form = contact.querySelector('form');
  const status = form.querySelector('[role="status"]');
  const hint = status.textContent;
  const fields = form.querySelectorAll('[required]');
  const copy = form.querySelector('.contact-copy-button');
  const message = form.elements.message;

  contact.querySelector('[aria-controls="journey-summary"]').addEventListener('click', () => directory.showModal());
  directory.querySelector('.products-close').addEventListener('click', () => directory.close());

  // Keep the plane at rest while the last panel is offscreen.
  const observer = new IntersectionObserver(([entry]) => {
    contact.classList.toggle('is-visible', entry.intersectionRatio >= .45);
  }, { threshold: .45 });
  observer.observe(contact);

  // Menu jumps bypass the Smart Board transition. Give the form its own entrance.
  function reveal() {
    const timing = { duration: 640, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' };
    const copy = contact.querySelector('.contact-copy');
    copy.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], timing);
    form.animate([
      { opacity: 0, transform: 'translateY(28px) scale(.98)' },
      { opacity: 1, transform: 'none' }
    ], { ...timing, delay: 95 });
  }

  for (const field of fields) {
    field.setAttribute('aria-invalid', 'false');
    const sync = () => field.setAttribute('aria-invalid', String(field.matches(':user-invalid')));
    field.addEventListener('invalid', () => field.setAttribute('aria-invalid', 'true'));
    field.addEventListener('blur', sync);
    field.addEventListener('input', () => {
      field.setCustomValidity(field.value && !field.value.trim() ? 'Please enter more than spaces.' : '');
      sync();
    });
  }
  form.addEventListener('input', () => { status.textContent = hint; });

  function draft() {
    const { name, email, topic } = form.elements;
    const subject = 'Inquiry — ' + topic.value;
    const body = [message.value.trim(), '', name.value.trim(), email.value.trim()].join('\n').replace(/\n/g, '\r\n');
    return { subject, body };
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const { subject, body } = draft();
    const params = 'subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    status.textContent = 'No email app? Copy your message to hello@azze.ai.';
    location.href = form.action + '?' + params;
  });

  copy.addEventListener('click', async () => {
    if (!form.reportValidity()) return;
    const { subject, body } = draft();
    try {
      await navigator.clipboard.writeText(subject + '\n\n' + body);
      status.textContent = 'Copied. Paste into an email to hello@azze.ai.';
    } catch {
      message.select();
      status.textContent = 'Copy the selected text and email hello@azze.ai.';
    }
  });
  return reveal;
}
