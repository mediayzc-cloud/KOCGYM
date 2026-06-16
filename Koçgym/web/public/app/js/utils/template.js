function fillTemplate(template, contact) {
  if (!template || !contact) return template || '';
  return template
    .replace(/\{AdSoyad\}/gi, contact.name || '')
    .replace(/\{Telefon\}/gi, contact.phone || '')
    .replace(/\{Sehir\}/gi, contact.city || '')
    .replace(/\{Not\}/gi, contact.note || '');
}

function getPlaceholders() {
  return [
    { key: '{AdSoyad}', label: 'Ad Soyad' },
    { key: '{Telefon}', label: 'Telefon' },
    { key: '{Sehir}', label: 'Şehir' },
    { key: '{Not}', label: 'Not' }
  ];
}

function renderPlaceholderTags(containerId, textareaId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = getPlaceholders()
    .map(
      (p) =>
        `<button type="button" class="placeholder-tag" data-placeholder="${p.key}">${p.label}</button>`
    )
    .join('');

  container.querySelectorAll('.placeholder-tag').forEach((btn) => {
    btn.addEventListener('click', () => {
      const textarea = document.getElementById(textareaId);
      if (!textarea) return;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = textarea.value;
      textarea.value = text.slice(0, start) + btn.dataset.placeholder + text.slice(end);
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd = start + btn.dataset.placeholder.length;
    });
  });
}
