(function () {
  "use strict";

  var THEME_KEY = "clearbig-theme";
  var root = document.documentElement;

  function applyTheme(theme) {
    var normalized = theme === "daylight" ? "daylight" : "night";
    root.setAttribute("data-theme", normalized);
    try {
      window.localStorage.setItem(THEME_KEY, normalized);
    } catch (err) {
      // Ignore storage errors in restricted browsing modes.
    }

    var buttons = document.querySelectorAll("[data-theme-choice]");
    buttons.forEach(function (btn) {
      var isSelected = btn.getAttribute("data-theme-choice") === normalized;
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
  }

  function initThemeControls() {
    var current = root.getAttribute("data-theme") || "night";
    applyTheme(current);

    document.querySelectorAll("[data-theme-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-theme-choice"));
      });
    });
  }

  function initScrolledHeader() {
    var header = document.querySelector(".site-header");
    if (!header || header.classList.contains("site-header--doc")) {
      return;
    }

    function updateHeader() {
      if (window.scrollY > 18) {
        header.classList.add("is-scrolled");
      } else {
        header.classList.remove("is-scrolled");
      }
    }

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  function initKioskStage() {
    var stage = document.getElementById("kiosk-stage");
    if (!stage) {
      return;
    }

    var slider = document.getElementById("caption-size-slider");
    var sizeReadout = document.getElementById("caption-size-readout");
    var canvas = document.getElementById("kiosk-canvas");
    var frame = document.getElementById("kiosk-frame");
    var statusText = document.getElementById("kiosk-status-text");
    var scenarioButtons = document.querySelectorAll("[data-scenario]");
    var replyButtons = document.querySelectorAll("[data-reply-text]");
    var overlay = document.getElementById("reply-overlay");
    var overlayText = document.getElementById("reply-overlay-text");
    var flipBtn = document.getElementById("reply-flip-btn");
    var closeBtn = document.getElementById("reply-close-btn");

    var scenarios = {
      doctor: {
        status: "Listening Live (Offline, Airplane Mode)",
        lines: [
          {
            speaker: "previous",
            html: 'Your blood pressure is <span class="vocab-mark">118/74</span> today, looking steady.'
          },
          {
            speaker: "primary",
            html: '<span class="vocab-mark">Dr. Patel</span> says keep taking <span class="vocab-mark">Metformin</span> with breakfast.'
          }
        ],
        actionLabel: null
      },
      dinner: {
        status: "Listening Live (Offline, Hearing-Aid Safe)",
        lines: [
          {
            speaker: "previous",
            html: '<span class="vocab-mark">Eleanor</span>: Should we pass the warm bread over to <span class="vocab-mark">Grandma</span>?'
          },
          {
            speaker: "primary",
            html: 'Lucas: Hey <span class="vocab-mark">Grandma</span>, tell us about your garden this week!'
          }
        ],
        actionLabel: "Test visual name alert flash (zero sound)"
      },
      reply: {
        status: "Quick Reply 180-Degree Flip Ready",
        lines: [
          {
            speaker: "primary",
            html: "Tap any large reply card below to fill the screen and flip 180 degrees for someone across the table."
          }
        ],
        actionLabel: "Open 180-degree reply preview"
      }
    };

    var currentScenario = "doctor";
    var flashTimeout = null;

    function updateCaptionScale() {
      if (!slider || !sizeReadout || !canvas) {
        return;
      }
      var pt = parseInt(slider.value, 10) || 90;
      sizeReadout.textContent = pt + " pt";

      // Map 60..120pt proportionally for desktop and mobile stage legibility
      var isNarrow = window.innerWidth < 640;
      var minPx = isNarrow ? 21 : 28;
      var maxPx = isNarrow ? 34 : 52;
      var ratio = (pt - 60) / 60;
      var livePx = Math.round(minPx + ratio * (maxPx - minPx));
      var prevPx = Math.round(livePx * 0.78);

      canvas.querySelectorAll(".caption-line").forEach(function (el) {
        if (el.classList.contains("caption-line--previous")) {
          el.style.fontSize = prevPx + "px";
        } else {
          el.style.fontSize = livePx + "px";
        }
      });
    }

    function triggerNameFlash() {
      if (!frame) {
        return;
      }
      frame.classList.add("is-name-flashing");
      if (flashTimeout) {
        window.clearTimeout(flashTimeout);
      }
      flashTimeout = window.setTimeout(function () {
        frame.classList.remove("is-name-flashing");
      }, 900);
    }

    function openReplyCard(text, startFlipped) {
      if (!overlay || !overlayText || !flipBtn) {
        return;
      }
      overlayText.textContent = text;
      overlay.classList.toggle("is-flipped", Boolean(startFlipped));
      flipBtn.textContent = startFlipped
        ? "Flip back upright"
        : "Flip 180° for person across";
      overlay.hidden = false;
      closeBtn.focus();
    }

    function closeReplyCard() {
      if (!overlay) {
        return;
      }
      overlay.hidden = true;
      overlay.classList.remove("is-flipped");
    }

    function renderScenario(key) {
      currentScenario = scenarios[key] ? key : "doctor";
      var data = scenarios[currentScenario];
      closeReplyCard();

      scenarioButtons.forEach(function (btn) {
        var active = btn.getAttribute("data-scenario") === currentScenario;
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });

      if (statusText) {
        statusText.textContent = data.status;
      }

      if (!canvas) {
        return;
      }

      canvas.innerHTML = "";
      data.lines.forEach(function (line) {
        var p = document.createElement("p");
        p.className =
          line.speaker === "previous"
            ? "caption-line caption-line--previous"
            : "caption-line";
        p.style.margin = "0";
        p.innerHTML = line.html;
        canvas.appendChild(p);
      });

      if (data.actionLabel) {
        var actionBtn = document.createElement("button");
        actionBtn.type = "button";
        actionBtn.className = "kiosk-stage-action";
        actionBtn.textContent = data.actionLabel;
        actionBtn.addEventListener("click", function () {
          if (currentScenario === "dinner") {
            triggerNameFlash();
          } else if (currentScenario === "reply") {
            openReplyCard("Please speak a little slower.", true);
          }
        });
        canvas.appendChild(actionBtn);
      }

      updateCaptionScale();
    }

    scenarioButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        renderScenario(btn.getAttribute("data-scenario"));
      });
    });

    if (slider) {
      slider.addEventListener("input", updateCaptionScale);
    }

    window.addEventListener("resize", updateCaptionScale);

    replyButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var phrase = btn.getAttribute("data-reply-text") || btn.textContent;
        openReplyCard(phrase, currentScenario === "reply");
      });
    });

    if (flipBtn) {
      flipBtn.addEventListener("click", function () {
        var flipped = overlay.classList.toggle("is-flipped");
        flipBtn.textContent = flipped
          ? "Flip back upright"
          : "Flip 180° for person across";
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener("click", closeReplyCard);
    }

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && overlay && !overlay.hidden) {
        closeReplyCard();
      }
    });

    renderScenario("doctor");
  }

  document.addEventListener("DOMContentLoaded", function () {
    initThemeControls();
    initScrolledHeader();
    initKioskStage();
  });
})();
