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
  let trackingToken = null;
  const tgApp = () => window.Telegram && window.Telegram.WebApp;
  const trackedUrl = key => "/go/" + key + (trackingToken ? "?t=" + encodeURIComponent(trackingToken) : "");
  const sendOpenEvent = async () => {
    const app = tgApp();
    if (!app || !app.initData) { console.warn("[GAME HUB analytics] Telegram initData is not available"); return; }
    app.ready();
    try {
      const response = await fetch("/api/track/open", {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData:app.initData}),cache:"no-store"});
      const result = await response.json().catch(()=>({}));
      if (response.ok && result.ok) {
        trackingToken = result.token;
        const banner = document.querySelector(".sports-banner-link");
        if (banner) banner.href = trackedUrl("sports");
        console.info("[GAME HUB analytics] app open recorded");
      } else {
        console.error("[GAME HUB analytics] open event rejected", response.status, result.error || "unknown");
      }
    } catch (error) { console.error("[GAME HUB analytics] request failed", error); }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sendOpenEvent, {once:true});
  else sendOpenEvent();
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
      if (webApp && typeof webApp.openLink === "function") webApp.openLink(trackedUrl(key));
      else window.open(trackedUrl(key), "_blank", "noopener,noreferrer");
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

  const sportsLink = document.querySelector(".sports-banner-link");\n  if (sportsLink) sportsLink.href = trackedUrl("sports");\n\n  const sportsLink = document.querySelector(".sports-banner-link");\n  if (sportsLink) sportsLink.href = trackedUrl("sports");\n\n  // Two preloaded hero slides with a smooth crossfade every 2.5 seconds.
  const hero = document.querySelector(".hero");
  if (hero) {
    const slides = ["/assets/hero-previous.webp", "/assets/hero-banner.webp"];
    const layers = slides.map((src, index) => {
      const layer = document.createElement("div");
      layer.className = "hero-slide-layer" + (index === 0 ? " is-active" : "");
      layer.setAttribute("aria-hidden", "true");
      layer.style.backgroundImage = 'url("' + src + '")';
      hero.prepend(layer);
      return layer;
    });
    let active = 0;
    const rotate = () => {
      active = (active + 1) % layers.length;
      layers.forEach((layer, index) => layer.classList.toggle("is-active", index === active));
    };
    const timer = window.setInterval(() => {
      if (!document.hidden) rotate();
    }, 2500);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        // Keep the cadence stable when returning to the app.
      }
    });
    hero.addEventListener("click", event => {
      if (event.target.closest(".hero-play")) return;
      document.getElementById("games")?.scrollIntoView({ behavior: "smooth" });
    });
  }
})();
