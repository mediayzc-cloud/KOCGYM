document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
  document.querySelector('.navbar')?.classList.toggle('menu-open');
});

document.querySelectorAll('.nav-links a').forEach((link) => {
  link.addEventListener('click', () => {
    document.querySelector('.navbar')?.classList.remove('menu-open');
  });
});
