/* artemdesign.ru — год, часы Владивостока, появление блоков, нижняя панель на телефоне */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Время во Владивостоке
  var clock = document.getElementById('clock');
  if (clock && window.Intl) {
    var fmt = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Vladivostok', hour: '2-digit', minute: '2-digit' });
    var tick = function () { clock.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 30000);
  }

  // Появление при прокрутке
  var items = document.querySelectorAll('[data-reveal]');
  if (reduce || !hasIO) {
    items.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  // Нижняя панель: видна, когда кнопки первого экрана ушли вверх, и скрыта у блока контактов
  var dock = document.getElementById('dock');
  var heroCta = document.getElementById('hero-cta');
  var contacts = document.getElementById('contacts');
  if (dock && heroCta && contacts && hasIO) {
    var heroGone = false, atContacts = false;
    var update = function () {
      var show = heroGone && !atContacts;
      dock.classList.toggle('is-shown', show);
      dock.setAttribute('aria-hidden', show ? 'false' : 'true');
      dock.querySelectorAll('a').forEach(function (a) { a.tabIndex = show ? 0 : -1; });
    };
    new IntersectionObserver(function (e) {
      heroGone = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; update();
    }).observe(heroCta);
    new IntersectionObserver(function (e) {
      atContacts = e[0].isIntersecting; update();
    }, { threshold: 0.15 }).observe(contacts);
  }
})();
