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

  // Three-second rotating hero promotions. No unverified bonus amounts or promises.
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const h1 = hero.querySelector("h1");
  const p = hero.querySelector("p");
  const play = hero.querySelector(".hero-play");
  const slides = [
    { kicker: "GAME HUB", title: 'GAME <span>HUB</span>', text: "Игры и спортивные события<br>в одном месте", button: "▶ PLAY NOW", game: null },
    { kicker: "AVIATOR", title: 'ГОТОВ <span>К ПОЛЁТУ?</span>', text: "Откройте Aviator и ознакомьтесь с инструкцией", button: "УЗНАТЬ БОЛЬШЕ", game: "aviator" },
    { kicker: "НОВЫЕ ПРЕДЛОЖЕНИЯ", title: 'АКЦИИ <span>И БОНУСЫ</span>', text: "Информация о предложениях появится после подтверждения условий", button: "СМОТРЕТЬ ИГРЫ", game: null }
  ];
  const kicker = document.createElement("span");
  kicker.className = "hero-kicker";
  kicker.textContent = slides[0].kicker;
  h1.before(kicker);
  const dots = document.createElement("div");
  dots.className = "hero-dots";
  dots.setAttribute("aria-label", "Слайды баннера");
  slides.forEach((slide, i) => {
    const dot = document.createElement("button");
    dot.className = "hero-dot" + (i === 0 ? " active" : "");
    dot.type = "button";
    dot.setAttribute("aria-label", "Баннер " + (i + 1));
    dot.addEventListener("click", () => showSlide(i, true));
    dots.appendChild(dot);
  });
  hero.appendChild(dots);
  let current = 0;
  let timer = null;
  function showSlide(index, resetTimer) {
    current = (index + slides.length) % slides.length;
    const slide = slides[current];
    hero.classList.add("is-switching");
    window.setTimeout(() => {
      kicker.textContent = slide.kicker;
      h1.innerHTML = slide.title;
      p.innerHTML = slide.text;
      play.textContent = slide.button;
      play.onclick = () => slide.game ? openGame(slide.game) : document.getElementById("games").scrollIntoView({ behavior: "smooth" });
      dots.querySelectorAll(".hero-dot").forEach((d, i) => d.classList.toggle("active", i === current));
      hero.classList.remove("is-switching");
    }, 140);
    if (resetTimer) restartTimer();
  }
  function restartTimer() {
    window.clearInterval(timer);
    timer = window.setInterval(() => showSlide(current + 1, false), 3000);
  }
  play.onclick = () => document.getElementById("games").scrollIntoView({ behavior: "smooth" });
  restartTimer();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) window.clearInterval(timer);
    else restartTimer();
  });
})();
