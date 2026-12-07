/* GAME HUB interactive promotions and modal instructions */
(() => {
  const games = {
    aviator: { title: "AVIATOR", lead: "Перед началом ознакомьтесь с правилами игры и условиями площадки.", steps: ["Откройте страницу регистрации по официальной ссылке партнёра.", "Создайте аккаунт и подтвердите данные, если этого требуют правила площадки.", "Проверьте условия приветственного предложения и выполните их самостоятельно."] },
    falling: { title: "FALLING PICKAXE", lead: "Здесь будет размещена информация о Falling Pickaxe и условиях доступа к игре.", steps: ["Перейдите по ссылке партнёра.", "Ознакомьтесь с правилами и доступностью игры в вашем регионе.", "Завершите регистрацию, только если согласны с условиями площадки."] },
    tower: { title: "TOWER RUSH", lead: "Перед переходом к игре изучите правила, ограничения и условия площадки.", steps: ["Откройте страницу партнёра по размещённой здесь ссылке.", "Изучите правила игры и условия регистрации.", "Проверьте требования к бонусам до выполнения каких-либо действий."] },
    avia: { title: "AVIA MASTERS 2", lead: "В этом окне будут опубликованы проверенные сведения об игре и переходе на площадку.", steps: ["Перейдите на страницу партнёра по официальной ссылке.", "Ознакомьтесь с условиями регистрации и правилами.", "Убедитесь, что сервис доступен в вашей стране."] }
  };
  // Registration URLs will be supplied later. Keep null until verified.
  const registrationUrls = {
    aviator: "https://r1wqqtz.com/v3/aviator-fire?p=r0cm",
    falling: "https://r1wqqtz.com/v3/landing-page/casino?p=evxw",
    tower: "https://r1wqqtz.com/v3/5768/tower-rush?p=jl1a",
    avia: "https://r1wqqtz.com/v3/5651/landing-aviamasters-demo?p=lmrj"
  };
  const backdrop = document.createElement("div");
  backdrop.className = "game-modal-backdrop";
  backdrop.id = "gameModalBackdrop";
  backdrop.innerHTML = '<section class="game-modal" role="dialog" aria-modal="true" aria-labelledby="gameModalTitle"><div class="game-modal-head"><button class="game-modal-close" type="button" aria-label="Закрыть">×</button><h2 class="game-modal-title" id="gameModalTitle"></h2></div><div class="game-modal-body"><p class="game-modal-lead"></p><h3 class="game-modal-subtitle">Как начать</h3><ol class="game-modal-steps"></ol><p class="game-modal-note">Бонусы и акции действуют только при наличии соответствующего предложения и выполнении его официальных условий. Не вносите деньги, пока не изучили правила.</p><button class="game-modal-cta" type="button" disabled>Ссылка появится позже</button><p class="game-modal-age">18+ · Играйте ответственно. Возможны финансовые потери.</p></div></section>';
  document.body.appendChild(backdrop);
  const title = backdrop.querySelector(".game-modal-title");
  const lead = backdrop.querySelector(".game-modal-lead");
  const steps = backdrop.querySelector(".game-modal-steps");
  const cta = backdrop.querySelector(".game-modal-cta");
  const closeBtn = backdrop.querySelector(".game-modal-close");
  let previousFocus = null;
  function openGame(key) {
    const game = games[key];
    if (!game) return;
    previousFocus = document.activeElement;
    title.textContent = game.title;
    lead.textContent = game.lead;
    steps.innerHTML = game.steps.map(s => "<li>" + s + "</li>").join("");
    const url = registrationUrls[key];
    cta.disabled = !url;
    cta.textContent = url ? "Перейти к регистрации" : "Ссылка появится позже";
    cta.onclick = url ? () => {
      const webApp = window.Telegram && window.Telegram.WebApp;
      if (webApp && typeof webApp.openLink === "function") webApp.openLink(url);
      else window.open(url, "_blank", "noopener,noreferrer");
    } : null;
    backdrop.classList.add("open");
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  }
  function closeModal() {
    backdrop.classList.remove("open");
    document.body.style.overflow = "";
    if (previousFocus && previousFocus.focus) previousFocus.focus();
  }
  // Capture phase prevents the old click handler from scrolling to the legacy detail block.
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-open]");
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openGame(button.dataset.open);
  }, true);
  closeBtn.addEventListener("click", closeModal);
  backdrop.addEventListener("click", event => { if (event.target === backdrop) closeModal(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && backdrop.classList.contains("open")) closeModal(); });

  // Two-second image carousel: automatic rotation, dots and touch-swipe navigation.
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const sportsUrl = "https://r1wqqtz.com/v3/landing-page/casino?p=evxw";
  const originalBackground = getComputedStyle(hero).backgroundImage;
  const slides = [
    { image: originalBackground, url: null, label: "Главный баннер GAME HUB" },
    { image: 'url("/E90F3C8E-5CD0-42DF-B859-7AFCAABC95B0.png")', url: sportsUrl, label: "Спортивные события — регистрация" }
  ];
  const dots = document.createElement("div");
  dots.className = "hero-dots";
  dots.setAttribute("aria-label", "Слайды баннера");
  slides.forEach((slide, i) => {
    const dot = document.createElement("button");
    dot.className = "hero-dot" + (i === 0 ? " active" : "");
    dot.type = "button";
    dot.setAttribute("aria-label", slide.label);
    dot.addEventListener("click", event => { event.stopPropagation(); showSlide(i, true); });
    dots.appendChild(dot);
  });
  hero.appendChild(dots);
  let current = 0;
  let timer = null;
  let startX = 0;
  let startY = 0;
  let moved = false;
  function showSlide(index, resetTimer) {
    current = (index + slides.length) % slides.length;
    hero.classList.add("is-switching");
    window.setTimeout(() => {
      hero.style.backgroundImage = slides[current].image;
      dots.querySelectorAll(".hero-dot").forEach((dot, i) => dot.classList.toggle("active", i === current));
      hero.classList.remove("is-switching");
    }, 90);
    if (resetTimer) restartTimer();
  }
  function restartTimer() {
    window.clearInterval(timer);
    timer = window.setInterval(() => showSlide(current + 1, false), 2000);
  }
  function openCurrentSlide() {
    const url = slides[current].url;
    if (url) {
      const webApp = window.Telegram && window.Telegram.WebApp;
      if (webApp && typeof webApp.openLink === "function") webApp.openLink(url);
      else window.open(url, "_blank", "noopener,noreferrer");
    } else {
      document.getElementById("games").scrollIntoView({ behavior: "smooth" });
    }
  }
  hero.addEventListener("click", event => {
    if (event.target.closest(".hero-dot")) return;
    if (moved) { moved = false; return; }
    openCurrentSlide();
  });
  hero.addEventListener("pointerdown", event => {
    startX = event.clientX;
    startY = event.clientY;
    moved = false;
  }, { passive: true });
  hero.addEventListener("pointerup", event => {
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      moved = true;
      showSlide(current + (dx < 0 ? 1 : -1), true);
    }
  }, { passive: true });
  let touchStartX = 0;
  hero.addEventListener("touchstart", event => { touchStartX = event.changedTouches[0].clientX; }, { passive: true });
  hero.addEventListener("touchend", event => {
    const dx = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 35) { moved = true; showSlide(current + (dx < 0 ? 1 : -1), true); }
  }, { passive: true });
  restartTimer();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) window.clearInterval(timer);
    else restartTimer();
  });
})();
