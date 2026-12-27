(function () {
  var STORAGE_KEY = "zjh-site-theme";

  var SUN_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  var MOON_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  var toastEl = document.getElementById("site-toast");
  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("visible");
    }, 2400);
  }

  function applyThemeUI(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var btn = document.getElementById("theme-toggle-btn");
    var icon = document.getElementById("theme-icon");
    var label = document.getElementById("theme-label");
    if (!btn || !icon || !label) return;
    if (theme === "dark") {
      icon.innerHTML = SUN_SVG;
      label.textContent = "纸感浅色";
      btn.setAttribute("aria-label", "切换到纸感浅色主题");
      btn.setAttribute("aria-pressed", "true");
    } else {
      icon.innerHTML = MOON_SVG;
      label.textContent = "暗房深色";
      btn.setAttribute("aria-label", "切换到暗房深色主题");
      btn.setAttribute("aria-pressed", "false");
    }
  }

  function initTheme() {
    var current = document.documentElement.getAttribute("data-theme") || "light";
    applyThemeUI(current);
    var btn = document.getElementById("theme-toggle-btn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (_e) {
        // Ignore storage restrictions
      }
      applyThemeUI(next);
    });
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_e) {
        // Fallback below
      }
    }
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, area.value.length);
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function initCopyButtons() {
    var promptEl = document.getElementById("ai-copy-payload");
    var aiPromptText = promptEl ? promptEl.textContent : "";

    document.querySelectorAll("[data-copy-ai]").forEach(function (btn) {
      var labelEl = btn.querySelector("[data-copy-label]");
      var original = labelEl ? labelEl.textContent : btn.textContent;
      var timer;
      btn.addEventListener("click", async function () {
        var customText = btn.getAttribute("data-copy-text");
        var payload = customText || aiPromptText;
        if (!payload) return;
        var ok = await copyText(payload);
        if (!ok) {
          showToast("复制失败，可直接打开 /llms-full.txt");
          return;
        }
        clearTimeout(timer);
        btn.classList.add("btn-copied");
        if (labelEl) {
          labelEl.textContent = "已复制";
        }
        showToast(customText ? "已复制文章摘要和原文链接" : "已复制名片和完整资料链接");
        timer = setTimeout(function () {
          btn.classList.remove("btn-copied");
          if (labelEl) labelEl.textContent = original;
        }, 2200);
      });
    });

    document.querySelectorAll("[data-copy-cmd]").forEach(function (btn) {
      var original = btn.textContent;
      var timer;
      btn.addEventListener("click", async function () {
        var cmd = btn.getAttribute("data-copy-cmd");
        if (!cmd) return;
        var ok = await copyText(cmd);
        if (!ok) return showToast("复制失败，请手动选中命令复制");
        clearTimeout(timer);
        btn.classList.add("copied");
        btn.textContent = "已复制";
        showToast("已复制命令：" + cmd);
        timer = setTimeout(function () {
          btn.classList.remove("copied");
          btn.textContent = original;
        }, 1800);
      });
    });
  }

  function initNotesFilter() {
    var buttons = document.querySelectorAll("[data-filter-tag]");
    var rows = document.querySelectorAll("[data-note-category]");
    if (!buttons.length || !rows.length) return;

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tag = btn.getAttribute("data-filter-tag");
        buttons.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        rows.forEach(function (row) {
          var cat = row.getAttribute("data-note-category");
          row.style.display = tag === "all" || cat === tag ? "" : "none";
        });
      });
    });
  }

  function initLightbox() {
    var dialog = document.getElementById("watch-lightbox");
    if (!dialog || typeof dialog.showModal !== "function") return;
    var stageEl = document.getElementById("lightbox-stage");
    var capEl = document.getElementById("lightbox-caption");
    var closeBtn = document.getElementById("lightbox-close");

    function clearStage() {
      if (stageEl) stageEl.innerHTML = "";
    }

    document.querySelectorAll("[data-lightbox-src]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var src = trigger.getAttribute("data-lightbox-src");
        var alt = trigger.getAttribute("data-lightbox-alt") || "";
        var cap = trigger.getAttribute("data-lightbox-caption") || "";
        if (!src || !stageEl) return;
        clearStage();
        var img = document.createElement("img");
        img.className = "lightbox-img";
        img.src = src;
        img.alt = alt;
        stageEl.appendChild(img);
        if (capEl) capEl.textContent = cap;
        dialog.showModal();
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        dialog.close();
      });
    }
    dialog.addEventListener("close", clearStage);
    dialog.addEventListener("click", function (ev) {
      if (ev.target === dialog) dialog.close();
    });
  }

  function initSoundtracks() {
    var resetActive;

    function clock(seconds) {
      return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
    }

    document.querySelectorAll("[data-soundtrack]").forEach(function (strip) {
      var audio = strip.querySelector("audio");
      var button = strip.querySelector("button");
      var range = strip.querySelector("input");
      var time = strip.querySelector(".soundtrack-progress span");
      var title = strip.querySelector("strong").textContent;
      var note = strip.querySelector(".soundtrack-note");
      var original = note.textContent;
      var pendingSeek = 0;

      function update() {
        var duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
        var position = audio.readyState ? audio.currentTime : pendingSeek;
        range.max = Math.ceil(duration);
        range.value = Math.floor(position);
        range.style.setProperty("--played", (position / duration) * 100 + "%");
        time.textContent = clock(position) + " / " + clock(duration);
        range.setAttribute("aria-valuetext", time.textContent);
        strip.classList.toggle("is-playing", !audio.paused);
        button.setAttribute("aria-label", (audio.paused ? "播放" : "暂停") + "《" + title + "》");
      }

      function reset() {
        audio.pause();
        pendingSeek = 0;
        if (audio.readyState) audio.currentTime = 0;
        if (resetActive === reset) resetActive = null;
        update();
      }

      function unavailable() {
        reset();
        note.textContent = "试听暂不可用，可点击右侧收听完整版";
      }

      button.addEventListener("click", async function () {
        if (!audio.paused) {
          audio.pause();
          return;
        }
        if (resetActive && resetActive !== reset) resetActive();
        resetActive = reset;
        note.textContent = original;
        if (!audio.src || audio.error) audio.src = audio.dataset.src;
        try {
          await audio.play();
        } catch (error) {
          if (error.name !== "AbortError") unavailable();
        }
      });
      range.addEventListener("input", function () {
        if (audio.readyState) audio.currentTime = range.valueAsNumber;
        else pendingSeek = range.valueAsNumber;
        update();
      });
      audio.addEventListener("loadedmetadata", function () {
        if (pendingSeek) audio.currentTime = Math.min(pendingSeek, audio.duration);
        pendingSeek = 0;
        update();
      });
      ["play", "pause", "timeupdate", "durationchange"].forEach(function (event) {
        audio.addEventListener(event, update);
      });
      audio.addEventListener("ended", reset);
      audio.addEventListener("error", unavailable);
      update();
    });
  }

  initTheme();
  initCopyButtons();
  initNotesFilter();
  initLightbox();
  initSoundtracks();
})();
