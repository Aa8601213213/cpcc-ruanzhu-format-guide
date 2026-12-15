// ==UserScript==
// @name         中国版权保护中心(CPCC)软著网报自检与60页源码/30页说明书核对助手
// @name:zh-CN   中国版权保护中心(CPCC)软著网报自检与60页源码/30页说明书核对助手
// @name:en      CPCC China Software Copyright (Ruanzhu) Filing & 60p/30p Checklist Helper
// @namespace    https://github.com/Aa8601213213/cpcc-ruanzhu-format-guide
// @version      1.0.0
// @description  在中国版权保护中心(ccopyright.com.cn)线上办理R11软著登记时，提供右侧悬浮「软件全称+版本号三处逐字一致性比对器」与「60页×50行0空行源码+30页带图说明书10项防补正自检清单」，减少退件补正返工。
// @description:en  Floating self-check panel on ccopyright.com.cn for R11 software copyright filing: 3-way software title/version consistency diff & 60-page source / 30-page manual compliance checklist.
// @author       Aa8601213213
// @license      MIT
// @match        *://*.ccopyright.com.cn/*
// @homepageURL  https://github.com/Aa8601213213/cpcc-ruanzhu-format-guide
// @supportURL   https://github.com/Aa8601213213/cpcc-ruanzhu-format-guide/issues
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
  "use strict";
  if (document.getElementById("cpcc-rz-helper-root")) return;

  const STORAGE_KEY = "cpcc_rz_checklist_state_v1";
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch (_) {}

  const CHECK_ITEMS = [
    ["c1", "源程序整 60 页（不足 3000 行全交），转 PDF 后无第 61 页溢出"],
    ["c2", "源程序每页严格 ≥ 50 行，全文已彻底清除空行与纯空白段落"],
    ["c3", "第 1 页第 1 行为主程序入口，第 60 页末行为完整闭合结束标记"],
    ["c4", "已关闭 Word「对齐到文档网格」，无超宽代码软折行顶歪行距"],
    ["c5", "源程序与说明书页眉左侧均为「软件全称 + 版本号」且页码连续"],
    ["c6", "操作说明书目录各章页码与导出 PDF 的实际页码 100% 一致"],
    ["c7", "说明书内嵌 ≥ 10 张清晰真实界面图，无大面积 85% 空白溢出页"],
    ["c8", "全部界面截图顶部软件名与网报申请表、页眉三处逐字一致"],
    ["c9", "运行环境与部署章节真实匹配所填开发语言（如小程序/Python/Java）"],
    ["c10", "代码中不含第三方开源版权声明、私人手机号、密钥或无关网址"]
  ];

  const root = document.createElement("div");
  root.id = "cpcc-rz-helper-root";
  root.style.cssText = "position:fixed;right:16px;bottom:20px;z-index:2147483640;font-family:-apple-system,BlinkMacSystemFont,'Microsoft YaHei',sans-serif;";

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.textContent = "📋 软著防补正自检";
  toggleBtn.style.cssText = "background:linear-gradient(135deg,#1e3a8a,#2563eb);color:#fff;border:none;border-radius:999px;padding:9px 16px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 6px 18px rgba(30,58,138,0.35);";

  const panel = document.createElement("div");
  panel.style.cssText = "display:none;width:360px;max-height:82vh;overflow-y:auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 16px 40px rgba(15,23,42,0.22);margin-bottom:10px;color:#0f172a;font-size:12.5px;line-height:1.5;";

  panel.innerHTML = `
    <div style="background:linear-gradient(90deg,#0f172a,#1e3a8a);color:#fff;padding:12px 14px;border-radius:13px 13px 0 0;display:flex;justify-content:space-between;align-items:center;">
      <strong style="font-size:13.5px;">📋 R11 软著材料防补正自检助手</strong>
      <span id="cpcc-rz-close" style="cursor:pointer;font-size:16px;padding:0 4px;">×</span>
    </div>
    <div style="padding:12px 14px;">
      <div style="font-weight:700;color:#1e3a8a;margin-bottom:6px;">1. 软件全称 + 版本号「三处逐字比对」</div>
      <input id="cpcc-n1" placeholder="① 网报申请表软件全称+版本 (如: XX管理系统 V1.0)" style="width:100%;box-sizing:border-box;padding:6px 8px;margin-bottom:5px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;" />
      <input id="cpcc-n2" placeholder="② 60页源码 Word 页眉左上角文字" style="width:100%;box-sizing:border-box;padding:6px 8px;margin-bottom:5px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;" />
      <input id="cpcc-n3" placeholder="③ 30页说明书页眉 / 截图标题栏文字" style="width:100%;box-sizing:border-box;padding:6px 8px;margin-bottom:6px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;" />
      <div id="cpcc-diff-res" style="padding:6px 8px;border-radius:6px;background:#f8fafc;color:#475569;font-size:12px;margin-bottom:10px;">填入三处名称自动校验是否一字不差</div>

      <div style="font-weight:700;color:#1e3a8a;margin-bottom:6px;">2. 上传 PDF 前 10 项必检红线 (<span id="cpcc-cnt">0</span>/10)</div>
      <div id="cpcc-chk-list"></div>

      <div style="margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1;display:flex;gap:8px;flex-wrap:wrap;">
        <a href="https://aa8601213213.github.io/exilelens/ruanzhu/" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;background:#eff6ff;border:1px solid #93c5fd;color:#1d4ed8;text-decoration:none;padding:6px 8px;border-radius:7px;font-weight:700;font-size:12px;">🔍 在线排版实样参考</a>
        <a href="https://github.com/Aa8601213213/cpcc-ruanzhu-format-guide" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;background:#f8fafc;border:1px solid #cbd5e1;color:#334155;text-decoration:none;padding:6px 8px;border-radius:7px;font-weight:700;font-size:12px;">🐍 本地 .docx 自检脚本</a>
      </div>
    </div>
  `;

  root.appendChild(panel);
  root.appendChild(toggleBtn);
  document.body.appendChild(root);

  const chkBox = panel.querySelector("#cpcc-chk-list");
  const cntEl = panel.querySelector("#cpcc-cnt");

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch (_) {}
    const checkedCount = CHECK_ITEMS.filter(([k]) => !!saved[k]).length;
    cntEl.textContent = String(checkedCount);
  }

  CHECK_ITEMS.forEach(([key, text]) => {
    const row = document.createElement("label");
    row.style.cssText = "display:flex;align-items:flex-start;gap:6px;margin-bottom:5px;cursor:pointer;color:#334155;";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = !!saved[key];
    cb.style.marginTop = "3px";
    cb.addEventListener("change", () => {
      saved[key] = cb.checked;
      saveState();
    });
    const sp = document.createElement("span");
    sp.textContent = text;
    row.appendChild(cb);
    row.appendChild(sp);
    chkBox.appendChild(row);
  });
  saveState();

  function runDiff() {
    const a = panel.querySelector("#cpcc-n1").value.trim();
    const b = panel.querySelector("#cpcc-n2").value.trim();
    const c = panel.querySelector("#cpcc-n3").value.trim();
    const box = panel.querySelector("#cpcc-diff-res");
    if (!a && !b && !c) {
      box.style.background = "#f8fafc";
      box.style.color = "#475569";
      box.textContent = "填入三处名称自动校验是否一字不差";
      return;
    }
    if (a && b && c && a === b && b === c) {
      box.style.background = "#ecfdf5";
      box.style.color = "#065f46";
      box.textContent = "✅ 三处名称与版本号逐字完全一致！";
    } else {
      box.style.background = "#fef2f2";
      box.style.color = "#991b1b";
      box.textContent = "⚠️ 三处文字尚未完全一致，请检查后缀(系统/平台)与版本号空格大小写！";
    }
  }

  ["#cpcc-n1", "#cpcc-n2", "#cpcc-n3"].forEach(sel => {
    panel.querySelector(sel).addEventListener("input", runDiff);
  });

  toggleBtn.addEventListener("click", () => {
    panel.style.display = panel.style.display === "none" ? "block" : "none";
  });
  panel.querySelector("#cpcc-rz-close").addEventListener("click", () => {
    panel.style.display = "none";
  });
})();
