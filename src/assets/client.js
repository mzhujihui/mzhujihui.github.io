import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PET_SAMPLE,
  SAFE_INSET,
  buildProtectedZone,
  clampTitleBox,
  solveTitleAvoidance,
} from "./folio-avoidance.js";
import {
  DEFAULT_ANGLE,
  MAX_ANGLE,
  MIN_ANGLE,
  buildPaperField,
  clampAngle,
  describeLightAngle,
  shadePaperField,
} from "./raking-light.js";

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

  function initFolioEarsDemo() {
    document.querySelectorAll("[data-folio-ears]").forEach(function (root) {
      var stage = root.querySelector("[data-folio-stage]");
      var titleEl = root.querySelector("[data-folio-title]");
      var guideEl = root.querySelector("[data-folio-guide]");
      var statusEl = root.querySelector("[data-folio-status]");
      var modeButtons = root.querySelectorAll("[data-folio-mode]");
      if (!stage || !titleEl) return;

      var mode = "ears";
      var centerX = PET_SAMPLE.initialCenter.x;
      var centerY = PET_SAMPLE.initialCenter.y;
      var drag = null;
      var guideTimer = null;

      function getTitleSize() {
        var stageRect = stage.getBoundingClientRect();
        var titleRect = titleEl.getBoundingClientRect();
        if (!stageRect.width || !stageRect.height || !titleRect.width || !titleRect.height) {
          return { w: PET_SAMPLE.titleBox.w, h: PET_SAMPLE.titleBox.h };
        }
        return {
          w: Math.max(360, Math.min(980, (titleRect.width / stageRect.width) * CANVAS_WIDTH)),
          h: Math.max(84, Math.min(220, (titleRect.height / stageRect.height) * CANVAS_HEIGHT)),
        };
      }

      function syncGuide(show) {
        if (!guideEl) return;
        var zone = buildProtectedZone(mode).safeRect;
        guideEl.style.left = (zone.x / CANVAS_WIDTH) * 100 + "%";
        guideEl.style.top = (zone.y / CANVAS_HEIGHT) * 100 + "%";
        guideEl.style.width = (zone.w / CANVAS_WIDTH) * 100 + "%";
        guideEl.style.height = (zone.h / CANVAS_HEIGHT) * 100 + "%";
        if (guideTimer) clearTimeout(guideTimer);
        if (show) {
          guideEl.classList.add("is-visible");
          guideTimer = setTimeout(function () {
            guideEl.classList.remove("is-visible");
          }, 1400);
        } else {
          guideEl.classList.remove("is-visible");
        }
      }

      function paint(cx, cy) {
        var sz = getTitleSize();
        var box = clampTitleBox(
          { x: cx - sz.w * 0.5, y: cy - sz.h * 0.5, w: sz.w, h: sz.h },
          SAFE_INSET,
        );
        centerX = box.x + box.w * 0.5;
        centerY = box.y + box.h * 0.5;
        titleEl.style.left = (centerX / CANVAS_WIDTH) * 100 + "%";
        titleEl.style.top = (centerY / CANVAS_HEIGHT) * 100 + "%";
      }

      function describe(res) {
        if (!statusEl) return;
        if (!res.avoided) {
          statusEl.textContent = "这一处留得下标题。试着把它拖向小狗的脸，或点一下耳朵附近。";
          return;
        }
        if (mode === "ears") {
          if (res.directionId === "up" || res.directionId === "up-left" || res.directionId === "up-right") {
            statusEl.textContent = "标题往留白处退了一步，脸和两边飞起的耳尖都完整露了出来。";
          } else {
            statusEl.textContent = "标题避开面部与双耳，落在了画面下方的留白里。";
          }
        } else {
          if (res.directionId === "up" || res.directionId === "up-left" || res.directionId === "up-right") {
            statusEl.textContent = "只避开眼睛时，字虽然没盖住眼珠，却压在了额头和飞起的耳朵上。";
          } else {
            statusEl.textContent = "只避开眼睛时，标题落得太近，鼻子与嘴角仍被挡住。";
          }
        }
      }

      function commit(cx, cy, announce, flashGuide) {
        titleEl.classList.remove("is-dragging");
        var sz = getTitleSize();
        var res = solveTitleAvoidance({
          centerX: cx,
          centerY: cy,
          mode: mode,
          titleWidth: sz.w,
          titleHeight: sz.h,
        });
        paint(res.center.x, res.center.y);
        if (announce) describe(res);
        if (flashGuide && res.avoided) syncGuide(true);
      }

      function pointToCanvas(ev) {
        var r = stage.getBoundingClientRect();
        return {
          x: ((ev.clientX - r.left) / r.width) * CANVAS_WIDTH,
          y: ((ev.clientY - r.top) / r.height) * CANVAS_HEIGHT,
        };
      }

      modeButtons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          mode = btn.getAttribute("data-folio-mode") === "eyes" ? "eyes" : "ears";
          modeButtons.forEach(function (b) {
            b.setAttribute("aria-pressed", b === btn ? "true" : "false");
          });
          commit(PET_SAMPLE.faceDropCenter.x, PET_SAMPLE.faceDropCenter.y, true, true);
        });
      });

      titleEl.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (titleEl.setPointerCapture) titleEl.setPointerCapture(ev.pointerId);
        var pt = pointToCanvas(ev);
        drag = {
          dx: pt.x - centerX,
          dy: pt.y - centerY,
          originX: centerX,
          originY: centerY,
          moved: false,
        };
        titleEl.classList.add("is-dragging");
        syncGuide(true);
        if (guideTimer) clearTimeout(guideTimer);
      });

      titleEl.addEventListener("pointermove", function (ev) {
        if (!drag) return;
        var pt = pointToCanvas(ev);
        var nx = pt.x - drag.dx;
        var ny = pt.y - drag.dy;
        if (Math.hypot(nx - drag.originX, ny - drag.originY) > 6) drag.moved = true;
        paint(nx, ny);
      });

      titleEl.addEventListener("pointerup", function (ev) {
        if (!drag) return;
        var pt = pointToCanvas(ev);
        var nx = pt.x - drag.dx;
        var ny = pt.y - drag.dy;
        drag = null;
        commit(nx, ny, true, true);
      });

      titleEl.addEventListener("pointercancel", function () {
        if (!drag) return;
        var ox = drag.originX;
        var oy = drag.originY;
        drag = null;
        titleEl.classList.remove("is-dragging");
        paint(ox, oy);
        syncGuide(false);
      });

      stage.addEventListener("click", function (ev) {
        if (ev.target === titleEl || drag) return;
        var pt = pointToCanvas(ev);
        commit(pt.x, pt.y, true, true);
      });

      titleEl.addEventListener("keydown", function (ev) {
        var key = ev.key;
        if (
          key !== "ArrowUp" &&
          key !== "ArrowDown" &&
          key !== "ArrowLeft" &&
          key !== "ArrowRight" &&
          key !== "Home" &&
          key !== "End" &&
          key !== " " &&
          key !== "Enter"
        ) {
          return;
        }
        ev.preventDefault();
        if (key === " " || key === "Enter") {
          commit(PET_SAMPLE.faceDropCenter.x, PET_SAMPLE.faceDropCenter.y, true, true);
          return;
        }
        if (key === "Home") {
          commit(PET_SAMPLE.initialCenter.x, PET_SAMPLE.initialCenter.y, true, false);
          return;
        }
        if (key === "End") {
          commit(CANVAS_WIDTH * 0.5, CANVAS_HEIGHT - 180, true, false);
          return;
        }
        var step = 90;
        var nx = centerX + (key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0);
        var ny = centerY + (key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0);
        var zone = buildProtectedZone(mode).safeRect;
        var sz = getTitleSize();
        var targetTop = ny - sz.h * 0.5;
        var targetBottom = ny + sz.h * 0.5;
        if (key === "ArrowDown" && targetBottom > zone.y && targetTop < zone.y + zone.h) {
          ny = zone.y + zone.h + sz.h * 0.5 + 4;
        } else if (key === "ArrowUp" && targetTop < zone.y + zone.h && targetBottom > zone.y) {
          ny = zone.y - sz.h * 0.5 - 4;
        }
        commit(nx, ny, true, true);
      });

      // Initialize at calm resting position above the flying ears
      paint(centerX, centerY);
      syncGuide(false);
    });
  }

  function initHomeFilter() {
    var buttons = document.querySelectorAll("[data-home-filter]");
    var stream = document.querySelector("[data-home-stream]");
    if (!buttons.length || !stream) return;
    var items = stream.querySelectorAll("[data-home-kind]");
    var rows = stream.querySelectorAll("[data-home-row]");

    function applyFilter(kind) {
      var isAll = kind === "all";
      stream.classList.toggle("is-filtered", !isAll);

      items.forEach(function (el) {
        var match = isAll || el.getAttribute("data-home-kind") === kind;
        el.hidden = !match;
      });

      var cover = stream.firstElementChild;
      var coverVisible = cover && !cover.hidden;
      var firstRowMarked = false;

      rows.forEach(function (row) {
        var visibleInRow = row.querySelectorAll("[data-home-kind]:not([hidden])");
        var hasVisible = visibleInRow.length > 0;
        row.classList.toggle("has-visible", hasVisible);
        row.classList.toggle("ed-row-first-visible", !isAll && !coverVisible && hasVisible && !firstRowMarked);
        if (!isAll && !coverVisible && hasVisible && !firstRowMarked) {
          firstRowMarked = true;
        }
        row.querySelectorAll(".ed-stack").forEach(function (stack) {
          var visibleEssays = stack.querySelectorAll("[data-home-kind]:not([hidden])");
          stack.classList.toggle("has-visible", visibleEssays.length > 0);
          visibleEssays.forEach(function (essay, idx) {
            essay.classList.toggle("is-first-in-stack", !isAll && idx === 0);
          });
        });
      });
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var kind = btn.getAttribute("data-home-filter") || "all";
        buttons.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        applyFilter(kind);
      });
    });
  }

  function initRakingLightStudies() {
    var instances = [];
    document.querySelectorAll("[data-raking-light]").forEach(function (root) {
      var canvas = root.querySelector("[data-raking-canvas]");
      var range = root.querySelector("[data-raking-range]");
      var readout = root.querySelector("[data-raking-readout]");
      var noteEl = root.querySelector("[data-raking-note]");
      if (!canvas || !canvas.getContext) return;
      var ctx = canvas.getContext("2d");
      if (!ctx) return;

      var width = canvas.width || 420;
      var height = canvas.height || 315;
      var field = buildPaperField(width, height);
      var imgData = ctx.createImageData(width, height);
      var angle = clampAngle(root.getAttribute("data-default-angle") || DEFAULT_ANGLE);
      var scrub = null;

      function updateUI(deg) {
        angle = clampAngle(deg);
        var dark = document.documentElement.getAttribute("data-theme") === "dark";
        shadePaperField(field, imgData.data, angle, dark);
        ctx.putImageData(imgData, 0, 0);

        var info = describeLightAngle(angle);
        var pct = ((angle - MIN_ANGLE) / (MAX_ANGLE - MIN_ANGLE)) * 100;
        if (range) {
          range.value = String(angle);
          range.style.setProperty("--played", pct + "%");
          range.setAttribute("aria-valuetext", angle + "度，" + info.label);
        }
        if (readout) readout.textContent = angle + "° · " + info.label;
        if (noteEl) noteEl.textContent = info.note;
      }

      if (range) {
        range.addEventListener("input", function () {
          updateUI(range.valueAsNumber);
        });
      }

      canvas.addEventListener("pointerdown", function (ev) {
        scrub = {
          id: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
          startAngle: angle,
          locked: false,
        };
      });

      canvas.addEventListener("pointermove", function (ev) {
        if (!scrub || ev.pointerId !== scrub.id) return;
        var dx = ev.clientX - scrub.startX;
        var dy = ev.clientY - scrub.startY;
        if (!scrub.locked) {
          if (Math.hypot(dx, dy) < 6) return;
          // Yield to vertical page scrolling on touchscreens
          if (Math.abs(dy) > Math.abs(dx)) {
            scrub = null;
            return;
          }
          scrub.locked = true;
          if (canvas.setPointerCapture) canvas.setPointerCapture(ev.pointerId);
        }
        var rect = canvas.getBoundingClientRect();
        var deltaDeg = (dx / Math.max(160, rect.width)) * (MAX_ANGLE - MIN_ANGLE) * 1.15;
        updateUI(scrub.startAngle + deltaDeg);
      });

      function endScrub(ev) {
        if (scrub && ev.pointerId === scrub.id) scrub = null;
      }
      canvas.addEventListener("pointerup", endScrub);
      canvas.addEventListener("pointercancel", endScrub);

      updateUI(angle);
      instances.push(function () {
        updateUI(angle);
      });
    });

    if (instances.length && typeof MutationObserver === "function") {
      var observer = new MutationObserver(function () {
        instances.forEach(function (fn) {
          fn();
        });
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    }
  }

  initTheme();
  initCopyButtons();
  initNotesFilter();
  initHomeFilter();
  initLightbox();
  initSoundtracks();
  initFolioEarsDemo();
  initRakingLightStudies();
})();
