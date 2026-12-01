/* ==========================================================================
   Attention Router — Interactive E-Paper & Deterministic Router Engine
   ========================================================================== */

(function () {
  "use strict";

  // ---------- 1. State ----------
  const state = {
    theme: "light",
    flashEnabled: true,
    activeScene: "workspace",
    contextOverride: "AUTO",
    tiboForecast24h: 11,
    tiboAutoTriggered: false,
    eventSeq: 3,
    lastActionNote: "initial_boot_snapshot",
    events: [
      {
        id: "evt_01",
        title: "Preview reminder · 检查 v0.1.0 演示流程",
        auth: "explicit_interrupt_authorization",
        urgency: "normal",
        kind: "interrupt",
        acknowledged: false,
        route: "NOW",
        reason: "authorized_active_now"
      },
      {
        id: "evt_02",
        title: "快递到了，路过驿站可以顺便取",
        auth: "passive_context",
        urgency: "low",
        kind: "digest",
        acknowledged: false,
        route: "DIGEST",
        reason: "non_intrusive_digest_bucket"
      }
    ]
  };

  // ---------- 2. DOM References ----------
  const projectRoot = document.querySelector("[data-attention-router]");
  if (!projectRoot) return;
  const themeToggleBtn = projectRoot.querySelector("#theme-toggle");
  const themeIconEl = projectRoot.querySelector("#theme-icon");
  const themeLabelEl = projectRoot.querySelector("#theme-label");

  const epaperScreen = projectRoot.querySelector("#epaper-screen");
  const epaperContent = projectRoot.querySelector("#epaper-content");
  const epaperCaption = projectRoot.querySelector("#epaper-caption");
  const flashToggleBtn = projectRoot.querySelector("#flash-toggle");
  const sceneTabs = Array.from(projectRoot.querySelectorAll(".scene-tab"));

  const ctxButtons = Array.from(projectRoot.querySelectorAll(".ctx-btn"));
  const presetButtons = Array.from(projectRoot.querySelectorAll(".preset-btn"));
  const wbCtxPill = projectRoot.querySelector("#wb-ctx-pill");
  const wbScenePill = projectRoot.querySelector("#wb-scene-pill");
  const routerTraceEl = projectRoot.querySelector("#router-trace");

  const videoModal = projectRoot.querySelector("#video-modal");
  const videoIframe = projectRoot.querySelector("#video-iframe");
  const videoModalClose = projectRoot.querySelector("#video-modal-close");
  const videoStandaloneLink = projectRoot.querySelector("#video-standalone-link");
  const vmChapBtns = Array.from(projectRoot.querySelectorAll("[data-vm-chapter]"));

  // ---------- 3. Theme Toggle ----------
  function applyTheme(nextTheme) {
    state.theme = nextTheme;
    projectRoot.dataset.theme = nextTheme;
    if (nextTheme === "dark") {
      themeIconEl.textContent = "☀";
      themeLabelEl.textContent = "纸感浅色";
    } else {
      themeIconEl.textContent = "☾";
      themeLabelEl.textContent = "暗色控制台";
    }
  }

  themeToggleBtn.addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  // ---------- 4. E-Ink Refresh Wave & Scene Renderer ----------
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function triggerEinkFlash() {
    if (!state.flashEnabled) return;
    epaperScreen.classList.remove("flashing");
    // Force reflow so rapid scene switches replay the tri-color refresh wave cleanly
    void epaperScreen.offsetWidth;
    epaperScreen.classList.add("flashing");
  }

  function getActiveNowEvent() {
    return state.events.find((e) => e.route === "NOW") || null;
  }

  function renderEpaper(scene, shouldFlash = true) {
    state.activeScene = scene;
    sceneTabs.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.scene === scene);
    });

    if (shouldFlash) {
      triggerEinkFlash();
    }

    const nowEvt = getActiveNowEvent();
    let html = "";
    let caption = "";

    if (scene === "home") {
      caption = "GDEY042Z98 400×300 · Home 视图：日期天气、Morning Radar 与前三条未完成待办";
      html = `
        <div class="ep-topbar">
          <span>OCT 20 * TUE</span>
          <span>HOME · LOCAL</span>
          <span class="ep-badge-red">RADAR OK</span>
        </div>
        <div class="ep-home-hero">
          <div>
            <div class="ep-weather-row">
              <span class="ep-temp">30°</span>
              <span style="font-size:10.5px;">CLEAR</span>
            </div>
            <div style="font-size:9.5px;color:var(--epaper-ink-soft);margin-top:3px;">
              WEATHER · LOCAL CACHE
            </div>
          </div>
          <div class="ep-radar-box">
            <strong style="font-size:10.5px;">MORNING RADAR</strong>
            <span class="ep-badge-red">SUCCESS · VERIFIED</span>
            <span style="color:var(--epaper-ink-soft);">2026-10-20 SNAPSHOT</span>
          </div>
        </div>
        <div style="margin:6px 0;">
          <div class="ep-section-label">
            <span>TODAY · TOP 3 USER ORDER</span>
            <span>3 / 40 PENDING</span>
          </div>
          <ul class="ep-todo-list">
            <li class="ep-todo-item"><span class="ep-checkbox"></span>开源 ESP32 项目 | 本周主线</li>
            <li class="ep-todo-item"><span class="ep-checkbox"></span>写给校长和书记的信 | 今天周二</li>
            <li class="ep-todo-item"><span class="ep-checkbox"></span>做 askmyai</li>
          </ul>
        </div>
        <div class="ep-footer">
          <span>+37 MORE IN HUB</span>
          <span>A CALMER, BRIGHTER YOU</span>
        </div>
      `;
    } else if (scene === "workspace") {
      caption = "GDEY042Z98 400×300 · Workspace 视图：当前推进主线、Next 顺序与 Agent 建议";
      html = `
        <div class="ep-topbar">
          <span>WORKSPACE</span>
          <span>CTX: ${escapeHtml(state.contextOverride)}</span>
          <span class="ep-badge-red">CODEX 92%</span>
        </div>
        <div>
          <div class="ep-section-label" style="margin-top:4px;">
            <span>CURRENT FOCUS</span>
            <span>ACTIVE</span>
          </div>
          <div class="ep-current-title">开源 ESP32 项目 | 本周主线</div>
        </div>
        <div class="ep-divider"></div>
        <div>
          <div class="ep-section-label">
            <span>NEXT / USER ORDER</span>
            <span>+36 MORE IN HUB</span>
          </div>
          <ul class="ep-todo-list">
            <li class="ep-todo-item"><span class="ep-checkbox"></span>写给校长和书记的信 | 今天周二</li>
            <li class="ep-todo-item"><span class="ep-checkbox"></span>服务器部署 | 本周主线优先</li>
          </ul>
        </div>
        <div class="ep-agent-note">
          <strong>AGENT SUGGESTION:</strong> Check the trace before acknowledging
        </div>
        <div class="ep-footer">
          <span>127.0.0.1:8765</span>
          <span>POLL ~30S · SYNCED</span>
        </div>
      `;
    } else if (scene === "interrupt") {
      const displayTitle = nowEvt
        ? nowEvt.title
        : "你今天内裤洗了没有？再不洗就要睡觉了";
      const subText = nowEvt
        ? `${nowEvt.id} · ${nowEvt.auth}`
        : "DEMO PREVIEW · explicit_interrupt_authorization";
      caption = "GDEY042Z98 400×300 · Interrupt 视图：三色屏红色墨水主动提醒（点击按钮可模拟 ACK）";
      html = `
        <div class="ep-topbar">
          <span class="ep-badge-red">INTERRUPT · NOW</span>
          <span>MAX 1 ACTIVE</span>
          <span>ACTION REQ</span>
        </div>
        <div class="ep-interrupt-wrap">
          <div class="ep-warn-triangle" aria-hidden="true"></div>
          <div class="ep-interrupt-headline">${escapeHtml(displayTitle)}</div>
          <div class="ep-interrupt-sub">${escapeHtml(subText)}</div>
          <button type="button" class="ep-ack-pill" id="ep-inline-ack" title="点击模拟在 Web Console 中确认该版本">
            ${nowEvt ? "ACK IN HUB WEB (点击确认)" : "ACK IN HUB WEB"}
          </button>
        </div>
        <div class="ep-footer">
          <span>ACK ≠ COMPLETE TODO</span>
          <span>HUB VERIFIED</span>
        </div>
      `;
    } else if (scene === "tibo") {
      const pct24 = state.tiboForecast24h;
      const pct48 = Math.min(96, pct24 + 16);
      const pct72 = Math.min(99, pct24 + 34);
      const isHot = pct24 > 70;
      caption = "GDEY042Z98 400×300 · Tibo Reset Watch：社区重置预测与阈值（>70%）自动浮现彩蛋";
      html = `
        <div class="ep-topbar">
          <span>TIBO RESET WATCH</span>
          <span>FEED: FRESH</span>
          <span class="${isHot ? "ep-badge-red" : ""}">${isHot ? "THRESHOLD >70%" : "STANDBY"}</span>
        </div>
        <div style="margin-top:4px;">
          <div class="ep-section-label">
            <span>EXPERIMENTAL FORECAST</span>
            <span>REGULAR WINDOW</span>
          </div>
          <div class="ep-tibo-grid">
            <div class="ep-tibo-cell">
              <div style="font-size:9.5px;color:var(--epaper-ink-soft);">24H</div>
              <div class="ep-tibo-pct ${isHot ? "hot" : ""}">${pct24}%</div>
            </div>
            <div class="ep-tibo-cell">
              <div style="font-size:9.5px;color:var(--epaper-ink-soft);">48H</div>
              <div class="ep-tibo-pct">${pct48}%</div>
            </div>
            <div class="ep-tibo-cell">
              <div style="font-size:9.5px;color:var(--epaper-ink-soft);">72H</div>
              <div class="ep-tibo-pct">${pct72}%</div>
            </div>
          </div>
          <div style="font-size:10px;line-height:1.45;color:var(--epaper-ink-soft);">
            ${
              isHot
                ? "⚡ 接近社区预测重置窗口：要不要先把这轮额度用完？（活动提醒仍优先）"
                : "Community estimate; not an official promise. Account quota is separate."
            }
          </div>
        </div>
        <div class="ep-footer">
          <span>codex-resets / nextreset</span>
          <span>OPTIONAL MODULE</span>
        </div>
      `;
    }

    epaperContent.innerHTML = html;
    epaperCaption.textContent = caption;

    const inlineAckBtn = projectRoot.querySelector("#ep-inline-ack");
    if (inlineAckBtn) {
      inlineAckBtn.addEventListener("click", () => {
        if (nowEvt) {
          ackEvent(nowEvt.id);
        } else {
          renderEpaper("workspace", true);
        }
      });
    }
  }

  sceneTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      renderEpaper(btn.dataset.scene, true);
    });
  });

  flashToggleBtn.addEventListener("click", () => {
    state.flashEnabled = !state.flashEnabled;
    flashToggleBtn.classList.toggle("enabled", state.flashEnabled);
  });

  // Keyboard shortcuts 1-4 for quick scene inspection
  document.addEventListener("keydown", (e) => {
    if (!(e.target instanceof HTMLElement) ||
        (e.target !== document.body && !projectRoot.contains(e.target)) ||
        e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (videoModal && videoModal.classList.contains("open")) {
      if (e.key === "Escape") {
        closeVideoModal();
      } else if (/^[1-9]$/.test(e.key)) {
        sendVideoCommand({ cmd: "chapter", index: Number(e.key) - 1 });
      }
      return;
    }
    if (e.key === "1") renderEpaper("home", true);
    if (e.key === "2") renderEpaper("workspace", true);
    if (e.key === "3") renderEpaper("interrupt", true);
    if (e.key === "4") renderEpaper("tibo", true);
    if (e.key === "Escape") closeLightbox();
  });

  // ---------- 5. Deterministic Attention Router Engine ----------
  function evaluateRouter(syncScreen = true) {
    let nowOccupied = false;

    state.events.forEach((evt) => {
      if (evt.acknowledged) {
        evt.route = "DROP";
        evt.reason = "acknowledged_by_user_web_ack";
        return;
      }

      if (evt.kind === "digest") {
        evt.route = "DIGEST";
        evt.reason = "passive_notice_no_interrupt";
        return;
      }

      // Interrupt-capable event evaluation based on Context Override
      if (state.contextOverride === "QUIET") {
        evt.route = "QUEUE";
        evt.reason = "deferred_by_QUIET_override";
        return;
      }

      if (state.contextOverride === "CODING" && evt.urgency !== "critical") {
        evt.route = "QUEUE";
        evt.reason = "queued_during_CODING_focus";
        return;
      }

      if (!nowOccupied) {
        evt.route = "NOW";
        evt.reason =
          state.contextOverride === "CODING"
            ? "critical_auth_pierced_CODING"
            : "explicit_interrupt_authorization";
        nowOccupied = true;
      } else {
        evt.route = "QUEUE";
        evt.reason = "queued_single_NOW_slot_busy";
      }
    });

    // Determine desired scene according to README priority rules:
    // Active NOW interrupt > Optional Tibo >70% auto-page > Context-matched scene
    let desiredScene = "workspace";
    const activeNow = getActiveNowEvent();

    if (activeNow) {
      desiredScene = "interrupt";
    } else if (state.tiboAutoTriggered && state.tiboForecast24h > 70 && state.contextOverride !== "QUIET") {
      desiredScene = "tibo";
    } else if (state.contextOverride === "IDLE") {
      desiredScene = "home";
    } else {
      desiredScene = "workspace";
    }

    wbCtxPill.textContent = `Context Override · ${state.contextOverride}`;
    wbScenePill.textContent = `Desired Scene · ${desiredScene.toUpperCase()}`;

    renderBuckets();
    renderRouterTrace(desiredScene, activeNow);

    if (syncScreen) {
      renderEpaper(desiredScene, true);
    }
  }

  function renderBuckets() {
    const buckets = ["NOW", "QUEUE", "DIGEST", "DROP"];
    buckets.forEach((b) => {
      const listEl = projectRoot.querySelector(`#items-${b}`);
      const countEl = projectRoot.querySelector(`#count-${b}`);
      const cardWrap = projectRoot.querySelector(`#bucket-${b}`);
      const matched = state.events.filter((e) => e.route === b);

      countEl.textContent = `${matched.length} 个`;
      cardWrap.classList.toggle("has-items", matched.length > 0);

      if (matched.length === 0) {
        listEl.innerHTML = `<div class="bucket-empty">无事件</div>`;
        return;
      }

      listEl.innerHTML = matched
        .map((evt) => {
          const showAck = b === "NOW" || b === "QUEUE";
          return `
            <div class="event-card">
              <div>
                <div class="event-card-title">${escapeHtml(evt.title)}</div>
                <div class="event-card-reason">${escapeHtml(evt.id)} · ${escapeHtml(evt.reason)}</div>
              </div>
              ${
                showAck
                  ? `<button type="button" class="ack-btn" data-ack-id="${escapeHtml(evt.id)}">确认此版本 (ACK)</button>`
                  : ""
              }
            </div>
          `;
        })
        .join("");
    });

    projectRoot.querySelectorAll("[data-ack-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ackEvent(btn.getAttribute("data-ack-id"));
      });
    });
  }

  function renderRouterTrace(desiredScene, activeNow) {
    const snapshot = {
      hub_endpoint: "http://127.0.0.1:8765",
      llm_invoked_in_hub: false,
      context_override: state.contextOverride,
      desired_scene: desiredScene,
      last_transition: state.lastActionNote,
      active_now_event: activeNow ? { id: activeNow.id, title: activeNow.title } : null,
      tibo_watch: {
        forecast_24h_pct: state.tiboForecast24h,
        threshold_pct: 70,
        auto_surface_active: !activeNow && state.tiboAutoTriggered && state.tiboForecast24h > 70
      },
      counts: {
        NOW: state.events.filter((e) => e.route === "NOW").length,
        QUEUE: state.events.filter((e) => e.route === "QUEUE").length,
        DIGEST: state.events.filter((e) => e.route === "DIGEST").length,
        DROP: state.events.filter((e) => e.route === "DROP").length
      },
      todos_mutated_by_ack: false
    };
    routerTraceEl.textContent = JSON.stringify(snapshot, null, 2);
  }

  function ackEvent(eventId) {
    const target = state.events.find((e) => e.id === eventId);
    if (!target) return;
    target.acknowledged = true;
    state.lastActionNote = `ack_event(${eventId}) -> moved_to_DROP_todo_untouched`;
    evaluateRouter(true);
  }

  ctxButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.contextOverride = btn.dataset.ctx;
      ctxButtons.forEach((b) => b.classList.toggle("active", b === btn));
      state.lastActionNote = `set_context_override(${state.contextOverride})`;
      evaluateRouter(true);
    });
  });

  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = btn.dataset.preset;
      if (type === "tibo_spike") {
        state.tiboForecast24h = 78;
        state.tiboAutoTriggered = true;
        // Clear existing NOW only if none, otherwise show priority rule in trace!
        const activeNow = getActiveNowEvent();
        state.lastActionNote = activeNow
          ? "tibo_78pct_received (held_behind_active_NOW)"
          : "tibo_78pct_exceeded_70pct -> surface_TIBO_scene";
        evaluateRouter(true);
        return;
      }

      const id = `evt_0${state.eventSeq++}`;
      if (type === "laundry") {
        state.events.unshift({
          id,
          title: "你今天内裤洗了没有？再不洗就要睡觉了",
          auth: "explicit_interrupt_authorization",
          urgency: "critical",
          kind: "interrupt",
          acknowledged: false,
          route: "QUEUE",
          reason: "pending_eval"
        });
      } else if (type === "takeout") {
        state.events.unshift({
          id,
          title: "外卖快到了，该下去拿了",
          auth: "explicit_interrupt_authorization",
          urgency: "normal",
          kind: "interrupt",
          acknowledged: false,
          route: "QUEUE",
          reason: "pending_eval"
        });
      } else if (type === "parcel") {
        state.events.unshift({
          id,
          title: "社区快递已入柜，顺路记得取",
          auth: "passive_context",
          urgency: "low",
          kind: "digest",
          acknowledged: false,
          route: "DIGEST",
          reason: "pending_eval"
        });
      }

      state.lastActionNote = `ingested_${type}_as_${id}`;
      evaluateRouter(true);
    });
  });

  // ---------- 6. Architecture Layer Inspector ----------
  const archDetails = {
    agent: {
      badge: "LAYER 01 · BRING YOUR OWN AGENT",
      title: "你的外部 Agent：理解自然语言与整理事项",
      body: "Attention Router 不强迫你换掉顺手的 AI。无论你平时用 GrokBot、DeepSeekBot、Claude Code、Codex 还是自己写的 Python 脚本，都可以作为上游大脑：由它理解你的语音或文字、结合你明确授权的记录提出排序建议，再将确认后的结构化事项交给路由器。",
      boundary: "职责边界：智能理解与任务拆解属于你接入的外部 Agent；基础仓库不会替你内置昂贵或强制联网的大模型。"
    },
    bridge: {
      badge: "LAYER 02 · EXPLICIT AUTHENTICATED BRIDGE",
      title: "本地 HTTP API / 实验性 MCP / Gateway",
      body: "上游 Agent 或脚本通过受控的本地接口写入待办、更新 Current 主线或投递带授权标记的提醒事件。你可以先在隔离目录用本地 API 跑通一条 Todo 与一条提醒，再按需扩展 MCP 工具或 Bot 适配器。",
      boundary: "安全红线：切勿将私有 Token、Wi-Fi 密码或私人任务库贴入公共聊天，也不要把本地 Hub 或 Gateway 直接暴露到公网。"
    },
    hub: {
      badge: "LAYER 03 · DETERMINISTIC ATTENTION ROUTER",
      title: "Windows Hub：确定性规则决定何时敲门",
      body: "Hub 汇总待办队列、前台工作状态信号（或人工覆盖的 AUTO / CODING / IDLE / QUIET）以及事件时间窗口，严格计算出 NOW / QUEUE / DIGEST / DROP 路由归属与最新 Scene 快照，保证同一时刻最多只有一条 NOW 提醒打断你。",
      boundary: "核心克制：基础 Hub 完全基于确定性规则运行，不会在后台静默扫盘读取你电脑上的所有聊天与隐私软件。"
    },
    surface: {
      badge: "LAYER 04 · CALM PHYSICAL & WEB SURFACES",
      title: "4.2\" 三色电子纸 + Daily Driver Web Console",
      body: "ESP32 墨水屏默认约 30 秒在局域网拉取一次 Scene 快照，无背光频闪、不抢占显示器焦点，断电也能保留最后一帧静态画面；需要查看完整决策链路、覆盖状态或确认提醒（ACK）时，打开本地 Web Console 即可精准操作。",
      boundary: "物理边界：电子纸有刷新耗时与轮询间隔，定位为低干扰桌面注意力入口，不可用于紧急生命安全告警。"
    }
  };

  const archNodes = Array.from(projectRoot.querySelectorAll(".arch-node"));
  const archInspector = projectRoot.querySelector("#arch-inspector");

  function renderArchInspector(key) {
    const item = archDetails[key] || archDetails.agent;
    archNodes.forEach((n) => n.classList.toggle("active", n.dataset.arch === key));
    archInspector.innerHTML = `
      <div>
        <span class="arch-detail-badge">${escapeHtml(item.badge)}</span>
        <h3 class="arch-detail-title">${escapeHtml(item.title)}</h3>
        <p class="arch-detail-body">${escapeHtml(item.body)}</p>
      </div>
      <div class="arch-boundary-box">
        <strong>⚠ 工程与安全边界</strong>
        <span>${escapeHtml(item.boundary)}</span>
      </div>
    `;
  }

  archNodes.forEach((node) => {
    node.addEventListener("click", () => renderArchInspector(node.dataset.arch));
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        renderArchInspector(node.dataset.arch);
      }
    });
  });

  // ---------- 7. Capability Matrix Filter ----------
  const filterBtns = Array.from(projectRoot.querySelectorAll(".filter-btn"));
  const matrixCards = Array.from(projectRoot.querySelectorAll(".matrix-card"));

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      matrixCards.forEach((card) => {
        const match = filter === "all" || card.dataset.tier === filter;
        card.classList.toggle("hidden", !match);
      });
    });
  });

  // ---------- 8. Quickstart Terminal Tabs & Copy ----------
  const terminalSnippets = {
    step1: {
      raw: `git clone https://github.com/Tkkdy/attention-router.git
cd attention-router
py -3.13 -m venv .venv
.\\.venv\\Scripts\\python.exe -m pip install -r requirements.lock.txt
Copy-Item config.example.json config.local.json
.\\.venv\\Scripts\\python.exe hub\\run_preview.py`,
      html: `<span class="cmd-line cmd-comment"># 在隔离目录启动本地预览 Hub（Windows + Python 3.13，无需 ESP32 硬件）</span>
<span class="cmd-line"><span class="cmd-prompt">PS&gt; </span>git clone https://github.com/Tkkdy/attention-router.git</span>
<span class="cmd-line"><span class="cmd-prompt">PS&gt; </span>cd attention-router</span>
<span class="cmd-line"><span class="cmd-prompt">PS&gt; </span>py -3.13 -m venv .venv</span>
<span class="cmd-line"><span class="cmd-prompt">PS&gt; </span>.\\.venv\\Scripts\\python.exe -m pip install -r requirements.lock.txt</span>
<span class="cmd-line"><span class="cmd-prompt">PS&gt; </span>Copy-Item config.example.json config.local.json</span>
<span class="cmd-line"><span class="cmd-prompt">PS&gt; </span>.\\.venv\\Scripts\\python.exe hub\\run_preview.py</span>
<span class="cmd-line cmd-comment"># 随后浏览器访问 http://127.0.0.1:8765/ 打开 Daily Driver Console</span>`
    },
    step2: {
      raw: `.\\.venv\\Scripts\\python.exe examples\\local_demo.py`,
      html: `<span class="cmd-line cmd-comment"># 保持第一个终端运行 Hub，新开一个 PowerShell 注入合成演示数据</span>
<span class="cmd-line"><span class="cmd-prompt">PS&gt; </span>.\\.venv\\Scripts\\python.exe examples\\local_demo.py</span>
<span class="cmd-line cmd-comment"># 数据默认写入隔离目录 .build/preview-data/，不会污染任何私人数据</span>
<span class="cmd-line cmd-comment"># 可直接在 http://127.0.0.1:8765/ 体验 Todo、Current、NOW 提醒与 ACK 确认</span>`
    },
    byoa: {
      raw: `# 推荐的 Bring Your Own Agent 四步接入顺序：
# 1. 先在隔离目录启动 Hub，打开 Web Console，不接私人生产数据
# 2. 用本地 HTTP API 跑通 1 条 Todo + 1 条授权提醒，验证 ACK 不误销 Todo
# 3. 按需选择本地 HTTP、实验性 MCP 工具或 GrokBot / DeepSeekBot 适配器
# 4. 最后再核对硬件指南（docs/HARDWARE.md）编译源码连接 ESP32 电子纸`,
      html: `<span class="cmd-line cmd-comment"># 可以把仓库交给你的编码 Agent 阅读 docs/AGENTS.md 与 docs/FEATURES.md：</span>
<span class="cmd-line">1. 隔离启动  -&gt; 先在干净目录跑通 Hub 与 Console，不挂私人生产库</span>
<span class="cmd-line">2. 最小闭环  -&gt; 本地 API 写入 1 条 Todo 与 1 条授权提醒，验证 ACK 行为</span>
<span class="cmd-line">3. 选择协议  -&gt; 本地脚本 HTTP / 受控读写 MCP / 自定义 Bot Gateway</span>
<span class="cmd-line">4. 实体上屏  -&gt; 核对板卡引脚与电压后，使用私有配置从源码编译固件</span>`
    }
  };

  let currentTermTab = "step1";
  const termTabs = Array.from(projectRoot.querySelectorAll(".term-tab"));
  const termBody = projectRoot.querySelector("#terminal-body");
  const termCopyBtn = projectRoot.querySelector("#term-copy-btn");

  function renderTerminal(key) {
    currentTermTab = key;
    termTabs.forEach((t) => t.classList.toggle("active", t.dataset.term === key));
    termBody.innerHTML = terminalSnippets[key].html;
  }

  termTabs.forEach((tab) => {
    tab.addEventListener("click", () => renderTerminal(tab.dataset.term));
  });

  async function copyTextWithFeedback(text, btnEl, defaultLabel) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    btnEl.classList.add("copied");
    btnEl.textContent = "已复制 ✓";
    setTimeout(() => {
      btnEl.classList.remove("copied");
      btnEl.textContent = defaultLabel;
    }, 1600);
  }

  termCopyBtn.addEventListener("click", () => {
    copyTextWithFeedback(terminalSnippets[currentTermTab].raw, termCopyBtn, "复制代码");
  });

  projectRoot.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyTextWithFeedback(btn.getAttribute("data-copy"), btn, "复制");
    });
  });

  // ---------- 9. Cursor-Tracked Specular Spotlight on Bento Cards ----------
  projectRoot.querySelectorAll(".bento-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  // ---------- 10. Photo Lightbox ----------
  const lightbox = projectRoot.querySelector("#lightbox");
  const lightboxImg = projectRoot.querySelector("#lightbox-img");
  const lightboxCaption = projectRoot.querySelector("#lightbox-caption");
  const lightboxClose = projectRoot.querySelector("#lightbox-close");

  function openLightbox(src, caption, rotated) {
    lightboxImg.src = src;
    lightboxImg.alt = caption || "预览图";
    lightboxImg.classList.toggle("rotated-interrupt", Boolean(rotated));
    lightboxCaption.textContent = caption || "";
    lightbox.classList.add("open");
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightboxImg.src = "";
  }

  projectRoot.querySelectorAll("[data-lightbox]").forEach((el) => {
    el.addEventListener("click", () => {
      openLightbox(
        el.getAttribute("data-lightbox"),
        el.getAttribute("data-caption"),
        el.getAttribute("data-rotated") === "true"
      );
    });
  });

  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // ---------- 11. Pure-Code 64s Film Theater Modal ----------
  function setActiveModalChapter(idx) {
    vmChapBtns.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.getAttribute("data-vm-chapter")) === idx);
    });
  }

  function sendVideoCommand(payload) {
    if (!videoIframe || !videoIframe.contentWindow) return;
    try {
      videoIframe.contentWindow.postMessage({ type: "ar-video-cmd", ...payload }, window.location.origin);
      videoIframe.focus();
    } catch (_) {}
  }

  let videoTrigger;
  let savedBodyOverflow;

  function openVideoModal(chapterOneBased, trigger) {
    closeLightbox();
    const chapNum = Number(chapterOneBased || 0);
    const chapParam = chapNum >= 1 && chapNum <= 9 ? `&chapter=${chapNum}` : "";
    setActiveModalChapter(chapNum >= 1 && chapNum <= 9 ? chapNum - 1 : 0);
    videoIframe.src = `./video.html?embed=1&autoplay=1${chapParam}`;
    videoTrigger = trigger;
    savedBodyOverflow = document.body.style.overflow;
    videoModal.classList.add("open");
    document.body.style.overflow = "hidden";
    setTimeout(() => {
      try {
        if (videoModal.classList.contains("open")) videoIframe.focus();
      } catch (_) {}
    }, 80);
  }

  function closeVideoModal() {
    if (!videoModal.classList.contains("open")) return;
    videoModal.classList.remove("open");
    document.body.style.overflow = savedBodyOverflow;
    // Unload iframe cleanly so Web Audio synthesizer and rAF loop stop immediately
    videoIframe.src = "about:blank";
    videoTrigger?.focus({ preventScroll: true });
  }

  projectRoot.querySelectorAll("[data-open-video]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openVideoModal(btn.getAttribute("data-chapter"), btn);
    });
  });

  vmChapBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-vm-chapter"));
      setActiveModalChapter(idx);
      sendVideoCommand({ cmd: "chapter", index: idx });
    });
  });

  videoModalClose.addEventListener("click", closeVideoModal);
  videoModal.addEventListener("click", (e) => {
    if (e.target === videoModal) closeVideoModal();
  });

  if (videoStandaloneLink) {
    videoStandaloneLink.addEventListener("click", () => {
      sendVideoCommand({ cmd: "pause" });
    });
  }

  window.addEventListener("message", (e) => {
    if (e.origin !== window.location.origin || e.source !== videoIframe.contentWindow) return;
    const msg = e.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "ar-video-close") {
      closeVideoModal();
    } else if (msg.type === "ar-video-navigate") {
      closeVideoModal();
      if (msg.hash === "#workbench") {
        projectRoot.querySelector("#workbench")?.scrollIntoView({ behavior: "smooth" });
      }
    } else if (msg.type === "ar-video-state") {
      if (typeof msg.chapterIndex === "number" && msg.chapterIndex >= 0) {
        setActiveModalChapter(msg.chapterIndex);
      }
    }
  });

  // ---------- 12. Initial Boot ----------
  renderArchInspector("agent");
  renderTerminal("step1");
  // Render initial state onto Workbench (keep Hero E-Paper on Workspace at boot so user sees the signature view first!)
  evaluateRouter(false);
  renderEpaper("workspace", false);

  if (window.location.hash === "#watch") {
    openVideoModal(0);
  }
})();
