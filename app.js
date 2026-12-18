// ══════════════════════════════════════════════════════════════
// تطبيق شخصي: مصروفات، أهداف مالية، عربية، فرد من العائلة، وزن وتخسيس
// كل مستخدم بحسابه (إيميل + باسورد)، وبياناته محمية في السحابة بسياسات RLS.
// ══════════════════════════════════════════════════════════════
const SUPABASE_URL = "https://nkcfosifswvaoqlfliww.supabase.co";
const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5rY2Zvc2lmc3d2YW9xbGZsaXd3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2NjY3ODksImV4cCI6MjA5NzI0Mjc4OX0.mKg8mXOrfDayAKuGGm9GzU-F2jnONp8hb0tJ9XmsMCI"; // مفتاح anon العام (مش سر) — الحماية الحقيقية من سياسات RLS
const AI_URL = "https://allinone.mohamedhossamomara01.workers.dev/ai"; // الـ Worker بتاع الذكاء الاصطناعي (شوف README)
const CLD_CLOUD = "tpzkvsa6";
const CLD_PRESET = "Mohamed";
const APP_NAME = "AllinOne"; // ← اسم التطبيق (غيّره هنا + في index.html و manifest.json)

const {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useContext,
  createContext,
} = React;
const h = React.createElement;

(function boot() {
  const fail = (e) => {
    const r = document.getElementById("root");
    if (r)
      r.innerHTML =
        "<div style='padding:20px;color:#fff;font-family:monospace;direction:ltr;white-space:pre-wrap'>⚠️ " +
        String((e && e.message) || e) +
        "</div>";
  };
  window.addEventListener("error", (ev) => {
    if (!window.__ready) fail(ev.error || ev.message);
  });
  let tries = 0;
  const wait = () => {
    if (window.React && window.ReactDOM && window.supabase) return start();
    if (++tries > 200) return fail("تعذّر تحميل المكتبات. اتأكد من النت.");
    setTimeout(wait, 50);
  };
  wait();
})();

function start() {
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  const APP_VERSION = "v2026.12.18-b";
  if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
    let rl = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (rl) return;
      rl = true;
      location.reload();
    });
  }
  if ("serviceWorker" in navigator) {
    const reg = () =>
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    if (document.readyState === "complete") reg();
    else window.addEventListener("load", reg);
  }

  // ── أدوات صغيرة ─────────────────────────────────────────────
  const uid8 = () =>
    Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const pad = (n) => String(n).padStart(2, "0");
  const todayStr = () => {
    const d = new Date();
    return (
      d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate())
    );
  };
  let START_DAY = 1; // يوم بداية الشهر المالي (1 = الشهر العادي). بيتظبط من الإعدادات.
  const monthOf = (ds) => {
    const m = ds.slice(0, 7);
    if (START_DAY > 1 && +ds.slice(8, 10) >= START_DAY) {
      const y = +m.slice(0, 4),
        mo = +m.slice(5, 7);
      return mo === 12
        ? y + 1 + "-01"
        : y + "-" + String(mo + 1).padStart(2, "0");
    }
    return m;
  };
  const addMonths = (m, k) => {
    const [y, mo] = m.split("-").map(Number);
    const d = new Date(y, mo - 1 + k, 1);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1);
  };
  const MONTHS_AR = [
    "يناير",
    "فبراير",
    "مارس",
    "أبريل",
    "مايو",
    "يونيو",
    "يوليو",
    "أغسطس",
    "سبتمبر",
    "أكتوبر",
    "نوفمبر",
    "ديسمبر",
  ];
  const monthLabel = (m) => {
    const [y, mo] = m.split("-").map(Number);
    return MONTHS_AR[mo - 1] + " " + y;
  };
  const dayLabel = (ds) => {
    const [y, m, d] = ds.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const names = [
      "الأحد",
      "الاثنين",
      "الثلاثاء",
      "الأربعاء",
      "الخميس",
      "الجمعة",
      "السبت",
    ];
    return names[dt.getDay()] + " " + d + " " + MONTHS_AR[m - 1];
  };
  const fmt = (n, dec) => {
    const v = Number(n) || 0;
    return v.toLocaleString("en-US", {
      maximumFractionDigits: dec == null ? 2 : dec,
    });
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v) => {
    const n = parseFloat(
      String(v)
        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
        .replace(",", ".")
    );
    return isFinite(n) ? n : NaN;
  };
  const lsGet = (k, d) => {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  };
  const lsSet = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };

  // ── ثيم (ألوان بمتغيرات CSS، داكن/فاتح) ─────────────────────
  const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&family=Amiri+Quran&display=swap');
:root{--bg:#fef7e5;--surface:#fffdf6;--card:#ffffff;--card2:#f7eed6;--line:#e8dcb8;--text:#17323a;--muted:#6a7f80;--accent:#1f7a80;--accent-ink:#ffffff;--accent2:#d9a441;--danger:#c8433a;--ok:#23966a;--warn:#b27a14;--shadow:0 6px 20px rgba(60,80,60,.10)}
[data-theme="dark"]{--bg:#0d2326;--surface:#12303a;--card:#153a40;--card2:#1c4a51;--line:#2b5b62;--text:#f6eed8;--muted:#9fbab7;--accent:#e2b351;--accent-ink:#1a2a26;--accent2:#3fb3b3;--danger:#ff7b72;--ok:#4cd6a0;--warn:#ffc15e;--shadow:0 8px 28px rgba(0,0,0,.38)}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;overflow-x:clip;overscroll-behavior-y:contain;background:var(--bg);color:var(--text);font-family:'Cairo',system-ui,sans-serif}
button,input,select,textarea{font-family:inherit;font-size:15px;color:var(--text)}
input,select,textarea{background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:11px 13px;width:100%;outline:none}
input:focus,select:focus,textarea:focus{border-color:var(--accent)}
input[type=number]{-moz-appearance:textfield}input::-webkit-outer-spin-button,input::-webkit-inner-spin-button{-webkit-appearance:none}
.btn{border:none;border-radius:12px;padding:12px 16px;font-weight:800;cursor:pointer;transition:transform .08s,opacity .15s}
.btn:active{transform:scale(.97)}.btn[disabled]{opacity:.5;cursor:default}
.btn-primary{background:linear-gradient(135deg,var(--accent),var(--accent2));color:var(--accent-ink)}
.btn-ghost{background:var(--card2);color:var(--text);border:1px solid var(--line)}
.btn-danger{background:transparent;color:var(--danger);border:1px solid var(--danger)}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px;box-shadow:var(--shadow)}
.chip{border:1px solid var(--line);background:var(--card2);color:var(--text);border-radius:999px;padding:7px 13px;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap}
.chip.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.fade{animation:fade .25s ease}@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.spin{width:22px;height:22px;border:3px solid var(--line);border-top-color:var(--accent);border-radius:50%;animation:sp .8s linear infinite;display:inline-block}@keyframes sp{to{transform:rotate(360deg)}}
::-webkit-scrollbar{width:4px;height:4px}::-webkit-scrollbar-thumb{background:var(--line);border-radius:9px}
/* ── مدرّبي: مكوّنات الواجهة (ٱلاتجاه RTL) ── */
.fx-tabs{display:flex;gap:4px;background:var(--card2);border:1px solid var(--line);border-radius:16px;padding:4px;margin-bottom:14px;position:sticky;top:58px;z-index:10}
.fx-tab{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px 5px;border:none;background:transparent;color:var(--muted);font-weight:800;font-size:10.5px;border-radius:12px;cursor:pointer;line-height:1.25}
.fx-tab.on{background:var(--accent);color:var(--accent-ink);box-shadow:0 3px 10px rgba(0,0,0,.16)}
.fx-hero{position:relative;overflow:hidden;border-radius:22px;padding:15px 14px 13px;margin-bottom:12px;background:linear-gradient(155deg,#12525a 0%,#0d3a41 58%,#0a2c31 100%);border:1px solid rgba(255,255,255,.10);box-shadow:0 16px 34px rgba(5,32,34,.32);color:#fff}
.fx-hero:after{content:"";position:absolute;left:-40px;bottom:-70px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,rgba(226,179,81,.30),transparent 68%);pointer-events:none}
.fx-hbadge{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:800;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.13);color:#fff;border:1px solid rgba(255,255,255,.15)}
.fx-htitle{font-size:23px;font-weight:900;line-height:1.25;margin:8px 0 0;letter-spacing:-.2px}
.fx-hmeta{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 11px}
.fx-hpill{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:800;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.10);color:rgba(255,255,255,.93)}
.fx-cta{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;padding:13px;border:none;border-radius:14px;background:linear-gradient(135deg,#eec472,#d9a441);color:#241b07;font-weight:900;font-size:15px;cursor:pointer;box-shadow:0 8px 20px rgba(217,164,65,.28);transition:transform .08s}
.fx-cta:active{transform:scale(.985)}
.fx-thumb{width:46px;height:46px;border-radius:13px;object-fit:cover;flex-shrink:0;box-shadow:0 6px 14px rgba(0,0,0,.30)}
.fx-tiles{display:flex;gap:8px}
.fx-tile{flex:1;min-width:0;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:9px 6px;text-align:center}
.fx-tile b{display:block;font-size:19px;font-weight:900;line-height:1.25;margin-top:2px}
.fx-tile span{display:block;font-size:10.5px;font-weight:700;color:var(--muted);margin-top:1px}
.fx-etile{width:44px;height:44px;border-radius:12px;background:var(--card2);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0}
.fx-etile img,.fx-etile svg,.fx-etile canvas,.fx-etile>div,.fx-etile>span{background:transparent !important;box-shadow:none !important;border-radius:0 !important;border:none !important}
.fx-etile img{width:44px !important;height:44px !important;object-fit:contain;transform:scale(1.04)}
.fx-etile svg{transform:scale(1.06)}
.fx-sec{display:flex;align-items:center;gap:8px;margin:14px 0 2px;font-size:11px;font-weight:900;color:var(--muted)}
.fx-sec em{flex:1;height:1px;background:var(--line);font-style:normal}
.fx-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line);cursor:pointer;min-height:52px}
.fx-sec+.fx-row{border-top:none}
.fx-ix{width:22px;height:22px;border-radius:7px;background:var(--card2);border:1px solid var(--line);color:var(--muted);font-weight:900;font-size:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.fx-name{font-weight:800;font-size:14px;line-height:1.35}
.fx-meta{font-size:11px;color:var(--muted);margin-top:2px}
.fx-chip{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:800;color:var(--muted);background:var(--card2);border:1px solid var(--line);border-radius:999px;padding:3px 8px;white-space:nowrap}
.fx-num{direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums;display:inline-block;white-space:nowrap}
.fx-btn{display:flex;align-items:center;gap:10px;width:100%;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 13px;font-weight:800;font-size:13.5px;color:var(--text);cursor:pointer;text-align:right;min-height:48px}
.fx-btn .fx-chev{color:var(--muted);margin-inline-start:auto;display:flex}
.fx-week{display:flex;gap:5px}
.fx-day{flex:1;min-width:0;text-align:center}
.fx-day b{display:flex;align-items:center;justify-content:center;height:32px;border-radius:11px;background:var(--card2);border:1px solid var(--line);font-size:10.5px;font-weight:800;color:var(--muted);white-space:nowrap;overflow:hidden}
.fx-day b.on{background:var(--ok);border-color:var(--ok);color:#fff}
.fx-day b.planned{border-color:var(--accent2)}
.fx-day i{display:block;font-size:9px;color:var(--muted);margin-top:3px;font-style:normal;font-weight:700}
`;

  // ── الداتا: مخزن بيانات المستخدم (محلي فوري + مزامنة سحابية) ────
  const DataCtx = createContext(null);
  const useData = () => useContext(DataCtx);

  function DataProvider({ user, children }) {
    const lsKey = (k) => "allinone:" + user.id + ":" + k;
    const [docs, setDocs] = useState(null); // null = لسه بيحمّل
    const [sync, setSync] = useState("idle"); // idle | saving | error | offline
    const docsRef = useRef({});
    const timers = useRef({});
    const dirtyKey = "allinone:" + user.id + ":__dirty";

    const flush = useCallback(async () => {
      const dirty = lsGet(dirtyKey, []);
      if (!dirty.length) return;
      setSync("saving");
      const left = [];
      for (const k of dirty) {
        const v = docsRef.current[k];
        if (v === undefined) continue;
        const { error } = await sb
          .from("allinone_data")
          .upsert(
            {
              user_id: user.id,
              key: k,
              value: v,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,key" }
          );
        if (error) left.push(k);
      }
      lsSet(dirtyKey, left);
      setSync(left.length ? (navigator.onLine ? "error" : "offline") : "idle");
    }, [user.id]);

    useEffect(() => {
      let dead = false;
      // 1) من الكاش المحلي فورًا
      const cached = lsGet("allinone:" + user.id + ":__all", null);
      if (cached) {
        docsRef.current = cached;
        setDocs(cached);
      }
      // 2) من السحابة
      (async () => {
        const { data, error } = await sb
          .from("allinone_data")
          .select("key,value")
          .eq("user_id", user.id)
          .not("key", "like", "snap:%");
        if (dead) return;
        if (error) {
          if (!cached) {
            docsRef.current = {};
            setDocs({});
          }
          setSync(navigator.onLine ? "error" : "offline");
          return;
        }
        const dirty = lsGet(dirtyKey, []);
        const merged = {};
        (data || []).forEach((r) => {
          merged[r.key] = r.value;
        });
        dirty.forEach((k) => {
          if (docsRef.current[k] !== undefined) merged[k] = docsRef.current[k];
        }); // التعديلات اللي لسه ماتبعتتش بتفضل
        docsRef.current = merged;
        setDocs(merged);
        lsSet("allinone:" + user.id + ":__all", merged);
        flush();
      })();
      const on = () => flush();
      window.addEventListener("online", on);
      return () => {
        dead = true;
        window.removeEventListener("online", on);
      };
    }, [user.id]);

    const get = useCallback(
      (k, d) => (docs && docs[k] !== undefined ? docs[k] : d),
      [docs]
    );
    const set = useCallback(
      (k, updater) => {
        const prev = docsRef.current[k];
        const next = typeof updater === "function" ? updater(prev) : updater;
        docsRef.current = { ...docsRef.current, [k]: next };
        setDocs(docsRef.current);
        lsSet("allinone:" + user.id + ":__all", docsRef.current);
        const dirty = new Set(lsGet(dirtyKey, []));
        dirty.add(k);
        lsSet(dirtyKey, [...dirty]);
        clearTimeout(timers.current[k]);
        timers.current[k] = setTimeout(flush, 700);
      },
      [user.id, flush]
    );
    const wipe = useCallback(async () => {
      await sb.from("allinone_data").delete().eq("user_id", user.id);
      docsRef.current = {};
      setDocs({});
      lsSet("allinone:" + user.id + ":__all", {});
      lsSet(dirtyKey, []);
    }, [user.id]);

    if (docs === null) return h(Splash, { text: "بنجهّز بياناتك…" });
    return h(
      DataCtx.Provider,
      {
        value: {
          get,
          set,
          wipe,
          sync,
          flush,
          user,
          all: () => docsRef.current,
        },
      },
      children
    );
  }

  // ── مكوّنات واجهة مشتركة ────────────────────────────────────
  function Splash({ text }) {
    return h(
      "div",
      {
        style: {
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          color: "var(--muted)",
        },
      },
      h("span", { className: "spin" }),
      h("div", { style: { fontSize: 13 } }, text || "…")
    );
  }
  function Field({ label, children, hint }) {
    return h(
      "label",
      { style: { display: "block", marginBottom: 12 } },
      label &&
        h(
          "div",
          {
            style: {
              fontSize: 12,
              color: "var(--muted)",
              fontWeight: 700,
              marginBottom: 6,
            },
          },
          label
        ),
      children,
      hint &&
        h(
          "div",
          {
            style: {
              fontSize: 11,
              color: "var(--muted)",
              marginTop: 5,
              lineHeight: 1.7,
            },
          },
          hint
        )
    );
  }
  function Sheet({ title, onClose, children }) {
    useEffect(() => {
      const k = (e) => {
        if (e.key === "Escape") onClose();
      };
      document.addEventListener("keydown", k);
      return () => document.removeEventListener("keydown", k);
    }, []);
    return h(
      "div",
      {
        onClick: onClose,
        style: {
          position: "fixed",
          inset: 0,
          background: "rgba(3,6,16,.62)",
          zIndex: 60,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
        },
      },
      h(
        "div",
        {
          onClick: (e) => e.stopPropagation(),
          className: "fade",
          style: {
            width: "100%",
            maxWidth: 520,
            maxHeight: "90vh",
            overflowY: "auto",
            background: "var(--surface)",
            borderRadius: "22px 22px 0 0",
            padding: "18px 16px calc(22px + env(safe-area-inset-bottom))",
            borderTop: "1px solid var(--line)",
          },
        },
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 14,
            },
          },
          h("div", { style: { fontSize: 17, fontWeight: 900 } }, title),
          h(
            "button",
            {
              onClick: onClose,
              className: "btn btn-ghost",
              style: { padding: "6px 12px" },
              "aria-label": "إغلاق",
            },
            "✕"
          )
        ),
        children
      )
    );
  }
  function Stat({ label, value, sub, color }) {
    return h(
      "div",
      {
        className: "card",
        style: { flex: 1, minWidth: 0, padding: "12px 12px" },
      },
      h(
        "div",
        { style: { fontSize: 11, color: "var(--muted)", fontWeight: 700 } },
        label
      ),
      h(
        "div",
        {
          style: {
            fontSize: 20,
            fontWeight: 900,
            color: color || "var(--text)",
            marginTop: 4,
            wordBreak: "break-word",
          },
        },
        value
      ),
      sub &&
        h(
          "div",
          { style: { fontSize: 11, color: "var(--muted)", marginTop: 3 } },
          sub
        )
    );
  }
  function Bar({ pct, color }) {
    return h(
      "div",
      {
        style: {
          height: 8,
          background: "var(--card2)",
          borderRadius: 99,
          overflow: "hidden",
          border: "1px solid var(--line)",
        },
      },
      h("div", {
        style: {
          width: clamp(pct, 0, 100) + "%",
          height: "100%",
          background:
            color || "linear-gradient(90deg,var(--accent),var(--accent2))",
          borderRadius: 99,
          transition: "width .4s",
        },
      })
    );
  }
  function Empty({ icon, text }) {
    return h(
      "div",
      {
        style: {
          textAlign: "center",
          color: "var(--muted)",
          padding: "34px 10px",
          fontSize: 13,
          lineHeight: 1.9,
        },
      },
      h("div", { style: { fontSize: 34, marginBottom: 6 } }, icon || "🗒️"),
      text
    );
  }
  function MonthNav({ m, setM }) {
    return h(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          margin: "4px 0 12px",
        },
      },
      h(
        "button",
        {
          className: "btn btn-ghost",
          style: { padding: "8px 14px" },
          onClick: () => setM(addMonths(m, -1)),
          "aria-label": "الشهر اللي فات",
        },
        "›"
      ),
      h("div", { style: { fontWeight: 900, fontSize: 15 } }, monthLabel(m)),
      h(
        "button",
        {
          className: "btn btn-ghost",
          style: { padding: "8px 14px" },
          onClick: () => setM(addMonths(m, 1)),
          "aria-label": "الشهر الجاي",
        },
        "‹"
      )
    );
  }
  function useToast() {
    const [msg, setMsg] = useState("");
    const t = useRef(null);
    const show = (m) => {
      setMsg(m);
      clearTimeout(t.current);
      t.current = setTimeout(() => setMsg(""), 2600);
    };
    const node = msg
      ? h(
          "div",
          {
            className: "fade",
            style: {
              position: "fixed",
              bottom: "calc(24px + env(safe-area-inset-bottom))",
              left: "50%",
              transform: "translateX(-50%)",
              background: "var(--text)",
              color: "var(--bg)",
              padding: "10px 18px",
              borderRadius: 99,
              fontWeight: 800,
              fontSize: 13,
              zIndex: 90,
              maxWidth: "90vw",
              textAlign: "center",
            },
          },
          msg
        )
      : null;
    return [show, node];
  }
  function confirmDo(msg) {
    return window.confirm(msg);
  }

  // ══════════════════════════════════════════════════════════════
  // الدخول والتسجيل
  // ══════════════════════════════════════════════════════════════
  function PwInput(props) {
    const [show, setShow] = useState(false);
    return h(
      "div",
      { style: { position: "relative" } },
      h("input", {
        ...props,
        type: show ? "text" : "password",
        dir: "ltr",
        style: { paddingRight: 46 },
      }),
      h(
        "button",
        {
          type: "button",
          onClick: () => setShow((v) => !v),
          "aria-label": show ? "إخفاء كلمة السر" : "إظهار كلمة السر",
          "aria-pressed": show,
          style: {
            position: "absolute",
            right: 6,
            top: "50%",
            transform: "translateY(-50%)",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: 18,
            padding: "6px 8px",
            lineHeight: 1,
            opacity: show ? 1 : 0.65,
          },
        },
        show ? "🙈" : "👁️"
      )
    );
  }
  const authErr = (m) => {
    m = String(m || "");
    if (/Invalid login credentials/i.test(m))
      return "الإيميل أو كلمة السر غلط.";
    if (/already registered|already been registered/i.test(m))
      return "الإيميل ده مسجّل قبل كده. جرّب تسجّل دخول.";
    if (/Password should be at least/i.test(m))
      return "كلمة السر لازم تكون ٨ حروف على الأقل.";
    if (/Email not confirmed/i.test(m))
      return "فعّل الإيميل الأول من الرسالة اللي وصلتك.";
    if (/rate limit|too many/i.test(m))
      return "محاولات كتير. استنى شوية وجرّب تاني.";
    if (/valid email|invalid format/i.test(m)) return "الإيميل مش مكتوب صح.";
    if (/network|fetch/i.test(m)) return "مفيش اتصال بالنت.";
    return "حصلت مشكلة: " + m;
  };
  function usePullReload() {
    useEffect(() => {
      let y0 = null;
      const ok = (t) =>
        !(t && t.closest && t.closest("input,textarea,select,[role=dialog]"));
      const ts = (e) => {
        y0 =
          window.scrollY <= 0 && e.touches.length === 1 && ok(e.target)
            ? e.touches[0].clientY
            : null;
      };
      const tm = (e) => {
        if (y0 != null && window.scrollY > 0) y0 = null;
      };
      const te = (e) => {
        if (y0 == null) return;
        const dy = (e.changedTouches[0] || {}).clientY - y0;
        y0 = null;
        if (dy >= 100) location.reload();
      };
      document.addEventListener("touchstart", ts, { passive: true });
      document.addEventListener("touchmove", tm, { passive: true });
      document.addEventListener("touchend", te, { passive: true });
      return () => {
        document.removeEventListener("touchstart", ts);
        document.removeEventListener("touchmove", tm);
        document.removeEventListener("touchend", te);
      };
    }, []);
  }
  function AuthScreen() {
    usePullReload();
    const [mode, setMode] = useState("in"); // in | up | reset
    const [email, setEmail] = useState("");
    const [pw, setPw] = useState("");
    const [name, setName] = useState("");
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const [info, setInfo] = useState("");
    const go = async (e) => {
      e.preventDefault();
      setErr("");
      setInfo("");
      if (!email.trim()) return setErr("اكتب الإيميل.");
      if (mode !== "reset" && pw.length < 8)
        return setErr("كلمة السر لازم تكون ٨ حروف على الأقل.");
      setBusy(true);
      try {
        if (mode === "in") {
          const { error } = await sb.auth.signInWithPassword({
            email: email.trim(),
            password: pw,
          });
          if (error) throw error;
        } else if (mode === "up") {
          const { data, error } = await sb.auth.signUp({
            email: email.trim(),
            password: pw,
            options: {
              data: { name: name.trim() },
              emailRedirectTo: location.origin + location.pathname,
            },
          });
          if (error) throw error;
          if (
            data.user &&
            Array.isArray(data.user.identities) &&
            data.user.identities.length === 0
          ) {
            setBusy(false);
            setErr(
              "الإيميل ده عليه حساب بالفعل. سجّل دخول بدل ما تعمل حساب جديد — أو دوس «نسيت كلمة السر؟»."
            );
            setMode("in");
            return;
          }
          if (!data.session)
            setInfo(
              "✅ الحساب اتعمل. لو التفعيل مطلوب هتلاقي رسالة في إيميلك — دوس على اللينك وبعدين سجّل دخول."
            );
        } else {
          const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: location.origin + location.pathname,
          });
          if (error) throw error;
          setInfo("✅ لو الإيميل مسجّل هيوصلك لينك لتغيير كلمة السر.");
        }
      } catch (ex) {
        setErr(authErr(ex.message));
      }
      setBusy(false);
    };
    const tab = (k, l) =>
      h(
        "button",
        {
          type: "button",
          onClick: () => {
            setMode(k);
            setErr("");
            setInfo("");
          },
          className: "chip" + (mode === k ? " on" : ""),
          style: { flex: 1, padding: "10px" },
        },
        l
      );
    return h(
      "div",
      {
        className: "fade",
        style: {
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "24px 18px",
          maxWidth: 440,
          margin: "0 auto",
        },
      },
      h(
        "div",
        { style: { textAlign: "center", marginBottom: 26 } },
        h("img", {
          src: "icon-192.png",
          alt: "",
          width: 84,
          height: 84,
          style: { borderRadius: 22, boxShadow: "var(--shadow)" },
        }),
        h(
          "div",
          { style: { fontSize: 30, fontWeight: 900, marginTop: 12 } },
          APP_NAME
        ),
        h(
          "div",
          {
            style: {
              color: "var(--muted)",
              fontSize: 13,
              marginTop: 4,
              lineHeight: 1.8,
            },
          },
          "فلوسك وأهدافك ووزنك وعربيتك في مكان واحد، وكل حاجة خاصة بيك بس."
        )
      ),
      h(
        "form",
        { onSubmit: go, className: "card", style: { padding: 18 } },
        mode !== "reset" &&
          h(
            "div",
            { style: { display: "flex", gap: 8, marginBottom: 16 } },
            tab("in", "تسجيل دخول"),
            tab("up", "حساب جديد")
          ),
        mode === "reset" &&
          h(
            "div",
            { style: { fontWeight: 900, marginBottom: 12 } },
            "استرجاع كلمة السر"
          ),
        mode === "up" &&
          h(
            Field,
            { label: "اسمك" },
            h("input", {
              value: name,
              onChange: (e) => setName(e.target.value),
              placeholder: "مثلاً: أحمد",
              autoComplete: "name",
              maxLength: 40,
            })
          ),
        h(
          Field,
          { label: "الإيميل" },
          h("input", {
            type: "email",
            dir: "ltr",
            value: email,
            onChange: (e) => setEmail(e.target.value),
            placeholder: "you@example.com",
            autoComplete: "email",
            inputMode: "email",
          })
        ),
        mode !== "reset" &&
          h(
            Field,
            {
              label: "كلمة السر",
              hint: mode === "up" ? "٨ حروف على الأقل." : null,
            },
            h(PwInput, {
              value: pw,
              onChange: (e) => setPw(e.target.value),
              autoComplete: mode === "in" ? "current-password" : "new-password",
            })
          ),
        err &&
          h(
            "div",
            {
              role: "alert",
              style: {
                color: "var(--danger)",
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 10,
                lineHeight: 1.7,
              },
            },
            err
          ),
        info &&
          h(
            "div",
            {
              style: {
                color: "var(--ok)",
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 10,
                lineHeight: 1.7,
              },
            },
            info
          ),
        h(
          "button",
          {
            className: "btn btn-primary",
            style: { width: "100%" },
            disabled: busy,
          },
          busy
            ? "لحظة…"
            : mode === "in"
            ? "دخول"
            : mode === "up"
            ? "إنشاء الحساب"
            : "ابعتلي اللينك"
        ),
        mode === "in" &&
          h(
            "button",
            {
              type: "button",
              onClick: () => {
                setMode("reset");
                setErr("");
                setInfo("");
              },
              style: {
                background: "none",
                border: "none",
                color: "var(--accent2)",
                fontWeight: 700,
                marginTop: 12,
                width: "100%",
                cursor: "pointer",
                fontSize: 13,
              },
            },
            "نسيت كلمة السر؟"
          ),
        mode === "reset" &&
          h(
            "button",
            {
              type: "button",
              onClick: () => setMode("in"),
              style: {
                background: "none",
                border: "none",
                color: "var(--accent2)",
                fontWeight: 700,
                marginTop: 12,
                width: "100%",
                cursor: "pointer",
                fontSize: 13,
              },
            },
            "رجوع لتسجيل الدخول"
          )
      ),
      h(
        "div",
        {
          style: {
            textAlign: "center",
            color: "var(--muted)",
            fontSize: 11,
            marginTop: 16,
            lineHeight: 1.9,
          },
        },
        "بياناتك مرتبطة بحسابك."
      )
    );
  }

  // ══════════════════════════════════════════════════════════════
  // الوحدات (الأقسام) المتاحة
  // ══════════════════════════════════════════════════════════════
  const MODULES = [
    {
      id: "expenses",
      icon: "💳",
      title: "مصروفاتي",
      desc: "سجّل دخلك ومصاريفك وشوف الشهر ماشي إزاي وفاضل كام.",
    },
    {
      id: "family",
      icon: "👨‍👩‍👧",
      title: "ميزانية فرد من العائلة",
      desc: "مصاريف شخص بعينه (زوجة، ابن…) في ميزانية منفصلة، وتظهر باسمه.",
    },
    {
      id: "goals",
      icon: "🎯",
      title: "أهداف السنة",
      desc: "قائمة أهداف السنة (بتتجدد كل سنة) + أهداف مالية بتحوّش ليها وتتابع التقدّم.",
    },
    {
      id: "car",
      icon: "🚗",
      title: "عربيتي",
      desc: "سجل الصيانة، عداد ومواعيد بالكيلومتر، احتياجات، النقل الذكي، وتقرير شامل.",
    },
    {
      id: "fit",
      icon: "🏋️",
      title: "مدرّبي",
      desc: "مدرّب تمارين وأكل ذكي: خطة كاملة على قدّك، مرتبط بالميزان والأهداف اليومية.",
    },
    {
      id: "weight",
      icon: "⚖️",
      title: "وزني وتخسيسي",
      desc: "تابع وزنك وصورك، وحلّل تقدّمك بالذكاء الاصطناعي.",
    },
    {
      id: "meals",
      icon: "🍽️",
      title: "تنظيم الوجبات",
      desc: "جدول أسبوعي لأكلك، مع حساب سعرات تقريبي وخطة أكل بالذكاء الاصطناعي.",
    },
    {
      id: "athkar",
      icon: "📿",
      title: "الأذكار والمصحف",
      desc: "أذكار الصباح والمساء، المصحف بالصوت والتفسير، السبحة، والأدعية.",
    },
    {
      id: "daily",
      icon: "✅",
      title: "الأهداف اليومية",
      desc: "محاسبة نفسك كل يوم: تتأشّر تلقائيًا من الأذكار وقراءة السور، وتقرير للشهر.",
    },
    {
      id: "period",
      icon: "🩸",
      title: "متابعة الدورة",
      desc: "سجّلي بداية ونهاية الدورة وتابعي المسافة بينها.",
      only: "f",
    },
  ];
  const modsFor = (p) =>
    MODULES.filter((m) => !m.only || m.only === (p && p.gender));
  const SOON = [];
  const modTitle = (id, prof) =>
    id === "family"
      ? prof.familyName || "ميزانية العائلة"
      : id === "goals"
      ? "أهداف " + new Date().getFullYear()
      : (MODULES.find((m) => m.id === id) || {}).title;

  // ── المدن (محافظات مصر) وطريقة حساب مواقيت الصلاة ─────────────
  // المدينة بتتستخدم لما إذن الموقع يكون مقفول: المواقيت والأذان بيطلعوا بتوقيت مدينته.
  // رقم طريقة الحساب هو نفس ترقيم aladhan: 5 = الهيئة المصرية العامة للمساحة (الافتراضي).
  const CITIES = [
    ["cairo", "القاهرة", 30.0444, 31.2357, 5],
    ["giza", "الجيزة", 30.0131, 31.2089, 5],
    ["alexandria", "الإسكندرية", 31.2001, 29.9187, 5],
    ["qalyubia", "القليوبية", 30.4641, 31.1848, 5],
    ["sharqia", "الشرقية", 30.5877, 31.502, 5],
    ["dakahlia", "الدقهلية", 31.0409, 31.3785, 5],
    ["gharbia", "الغربية", 30.7865, 31.0004, 5],
    ["monufia", "المنوفية", 30.5556, 31.009, 5],
    ["kafrelsheikh", "كفر الشيخ", 31.1107, 30.9388, 5],
    ["beheira", "البحيرة", 31.0341, 30.4682, 5],
    ["damietta", "دمياط", 31.4165, 31.8133, 5],
    ["portsaid", "بورسعيد", 31.2653, 32.3019, 5],
    ["ismailia", "الإسماعيلية", 30.6043, 32.2715, 5],
    ["suez", "السويس", 29.9668, 32.5498, 5],
    ["northsinai", "شمال سيناء", 31.1316, 33.7984, 5],
    ["southsinai", "جنوب سيناء", 28.241, 33.6222, 5],
    ["benisuef", "بني سويف", 29.0661, 31.0994, 5],
    ["fayoum", "الفيوم", 29.3084, 30.8428, 5],
    ["minya", "المنيا", 28.1099, 30.7503, 5],
    ["assiut", "أسيوط", 27.1809, 31.1837, 5],
    ["sohag", "سوهاج", 26.5591, 31.6957, 5],
    ["qena", "قنا", 26.1551, 32.716, 5],
    ["luxor", "الأقصر", 25.6872, 32.6396, 5],
    ["aswan", "أسوان", 24.0889, 32.8998, 5],
    ["redsea", "البحر الأحمر", 27.2579, 33.8116, 5],
    ["newvalley", "الوادي الجديد", 25.4514, 30.5464, 5],
    ["matrouh", "مطروح", 31.3543, 27.2373, 5],
  ];
  const CITY_BY_ID = {};
  CITIES.forEach((c) => {
    CITY_BY_ID[c[0]] = {
      id: c[0],
      name: c[1],
      lat: c[2],
      lon: c[3],
      method: c[4],
    };
  });
  const cityOf = (p) => CITY_BY_ID[(p && p.city) || ""] || null;
  // طريقة الحساب: اللي المستخدم اختارها (0 = تلقائي) → طريقة المدينة → الهيئة المصرية
  const prayerMethodOf = (p) => {
    const m = Number(p && p.prayerMethod);
    if (m > 0) return m;
    const c = cityOf(p);
    return c ? c.method : 5;
  };
  const PRAYER_METHODS = [
    [0, "تلقائي حسب المدينة"],
    [5, "الهيئة المصرية العامة للمساحة"],
    [4, "أم القرى (السعودية)"],
    [3, "رابطة العالم الإسلامي"],
    [1, "جامعة العلوم الإسلامية — كراتشي"],
    [8, "منطقة الخليج"],
    [13, "تركيا — ديانت"],
    [2, "أمريكا الشمالية — ISNA"],
  ];
  // الأقسام اللي بتظهر لحد جديد: كل الأقسام، واللي مش عايزها بيخفيها من الإعدادات
  const DEFAULT_MODULES = MODULES.filter((m) => !m.only).map((m) => m.id);

  // ══════════════════════════════════════════════════════════════
  // أسئلة البداية (Onboarding)
  // ══════════════════════════════════════════════════════════════
  const SKIP_LINK = {
    background: "none",
    border: "none",
    color: "var(--muted)",
    fontWeight: 700,
    marginTop: 12,
    width: "100%",
    cursor: "pointer",
    fontSize: 13,
  };
  function Onboarding({ onDone, defaultName, email, onLogout }) {
    usePullReload();
    const [step, setStep] = useState(0);
    const [name, setName] = useState(defaultName || "");
    const [city, setCity] = useState("");
    const [cityQ, setCityQ] = useState("");
    const [payday, setPayday] = useState("1");
    const [salary, setSalary] = useState("");
    const finish = () =>
      onDone({
        name: name.trim(),
        city,
        monthStartDay: clamp(parseInt(payday) || 1, 1, 28),
        salary: num(salary) > 0 ? num(salary) : null,
        modules: DEFAULT_MODULES.slice(),
        onboarded: true,
        createdAt: Date.now(),
      });
    const next = () => {
      if (step < 2) setStep(step + 1);
      else finish();
    };
    const back = () => setStep((s) => Math.max(0, s - 1));
    const dots = h(
      "div",
      {
        style: {
          display: "flex",
          gap: 6,
          justifyContent: "center",
          marginBottom: 18,
        },
      },
      [0, 1, 2].map((i) =>
        h("div", {
          key: i,
          style: {
            width: i === step ? 26 : 8,
            height: 8,
            borderRadius: 9,
            background: i <= step ? "var(--accent)" : "var(--line)",
            transition: "all .25s",
          },
        })
      )
    );
    const skip = h(
      "button",
      { type: "button", onClick: next, style: SKIP_LINK },
      "تخطي"
    );
    let body;
    if (step === 0)
      body = h(
        "div",
        { className: "fade" },
        h(
          "div",
          { style: { fontSize: 24, fontWeight: 900, marginBottom: 6 } },
          "أهلاً بيك 👋"
        ),
        h(
          "div",
          {
            style: {
              color: "var(--muted)",
              fontSize: 13,
              lineHeight: 1.9,
              marginBottom: 16,
            },
          },
          "تلات أسئلة قصيرة وندخل على طول. أي حاجة تقدر تغيّرها بعدين من ⚙️ الإعدادات."
        ),
        h(
          Field,
          { label: "اسمك إيه؟", hint: "هو اللي بيظهرلك في الرئيسية." },
          h("input", {
            value: name,
            onChange: (e) => setName(e.target.value),
            placeholder: "اسمك",
            maxLength: 40,
            autoFocus: true,
          })
        ),
        h(
          "button",
          {
            className: "btn btn-primary",
            style: { width: "100%" },
            disabled: !name.trim(),
            onClick: next,
          },
          "التالي"
        ),
        skip
      );
    else if (step === 1) {
      const q = cityQ.trim();
      const list = CITIES.filter((c) => !q || c[1].indexOf(q) > -1);
      body = h(
        "div",
        { className: "fade" },
        h(
          "div",
          { style: { fontSize: 20, fontWeight: 900, marginBottom: 6 } },
          "إنت ساكن فين؟"
        ),
        h(
          "div",
          {
            style: {
              color: "var(--muted)",
              fontSize: 13,
              lineHeight: 1.9,
              marginBottom: 12,
            },
          },
          "عشان مواقيت الصلاة والأذان تطلع صح حتى لو إذن الموقع مقفول."
        ),
        h("input", {
          value: cityQ,
          onChange: (e) => setCityQ(e.target.value),
          placeholder: "دوّر على محافظتك",
          maxLength: 20,
          style: { marginBottom: 10 },
        }),
        h(
          "div",
          {
            style: {
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              maxHeight: 260,
              overflowY: "auto",
              padding: 2,
            },
          },
          list.map((c) =>
            h(
              "button",
              {
                key: c[0],
                type: "button",
                className: "chip" + (city === c[0] ? " on" : ""),
                "aria-pressed": city === c[0],
                onClick: () => setCity(c[0]),
              },
              c[1]
            )
          ),
          !list.length &&
            h(
              "div",
              {
                style: { fontSize: 12, color: "var(--muted)", lineHeight: 1.8 },
              },
              "مفيش نتيجة. تقدر تختارها بعدين من الإعدادات."
            )
        ),
        h(
          "div",
          { style: { display: "flex", gap: 8, marginTop: 14 } },
          h("button", { className: "btn btn-ghost", onClick: back }, "رجوع"),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { flex: 1 },
              disabled: !city,
              onClick: next,
            },
            "التالي"
          )
        ),
        skip
      );
    } else
      body = h(
        "div",
        { className: "fade" },
        h(
          "div",
          { style: { fontSize: 20, fontWeight: 900, marginBottom: 6 } },
          "القبض والمرتب"
        ),
        h(
          "div",
          {
            style: {
              color: "var(--muted)",
              fontSize: 13,
              lineHeight: 1.9,
              marginBottom: 12,
            },
          },
          "عشان الشهر عندك يبدأ يوم ما تقبض، وتقسيم المرتب يبقى جاهز من أول يوم."
        ),
        h(
          Field,
          {
            label: "مرتبك بينزل يوم كام في الشهر؟",
            hint: "1 = الشهر العادي (من أول الشهر). لو بينزل يوم 25، الشهر هيتحسب من 25 لـ 24.",
          },
          h("input", {
            type: "number",
            inputMode: "numeric",
            min: 1,
            max: 28,
            value: payday,
            onChange: (e) => setPayday(e.target.value),
          })
        ),
        h(
          Field,
          {
            label: "المرتب الشهري (اختياري)",
            hint: "بيدخل في تقسيم المرتب 50/30/20. تقدر تسيبه فاضي.",
          },
          h("input", {
            type: "number",
            inputMode: "decimal",
            value: salary,
            onChange: (e) => setSalary(e.target.value),
            placeholder: "مثلاً: 8000",
          })
        ),
        h(
          "div",
          { style: { display: "flex", gap: 8 } },
          h("button", { className: "btn btn-ghost", onClick: back }, "رجوع"),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { flex: 1 },
              onClick: finish,
            },
            "يلا نبدأ"
          )
        ),
        skip
      );
    return h(
      "div",
      {
        style: {
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "24px 18px",
          maxWidth: 480,
          margin: "0 auto",
        },
      },
      dots,
      h("div", { className: "card", style: { padding: 18 } }, body),
      h(
        "div",
        {
          style: {
            textAlign: "center",
            marginTop: 16,
            fontSize: 12,
            color: "var(--muted)",
            lineHeight: 2,
          },
        },
        email && h("div", { dir: "ltr" }, email),
        onLogout &&
          h(
            "button",
            {
              type: "button",
              className: "btn btn-ghost",
              style: { marginTop: 6 },
              onClick: onLogout,
            },
            "🔄 مش حسابي؟ تسجيل خروج / دخول بحساب تاني"
          )
      )
    );
  }

  // ══════════════════════════════════════════════════════════════
  // المصروفات (بتتستخدم كمان لميزانية فرد من العائلة بمفتاح بيانات مختلف)
  // ══════════════════════════════════════════════════════════════
  const EXP_CATS = [
    ["🛒", "أكل وسوبر ماركت"],
    ["🏠", "البيت والفواتير"],
    ["🚗", "مواصلات"],
    ["💊", "صحة"],
    ["👕", "ملابس"],
    ["🎓", "تعليم"],
    ["🎉", "ترفيه"],
    ["🎁", "هدايا"],
    ["📱", "اتصالات ونت"],
    ["🧾", "أخرى"],
  ];
  const INC_CATS = [
    ["💼", "مرتب"],
    ["➕", "دخل إضافي"],
    ["🎁", "هدية"],
    ["💵", "أخرى"],
  ];
  const catIcon = (cat, type, ic) =>
    ic ||
    ((type === "inc" ? INC_CATS : EXP_CATS).find((c) => c[1] === cat) || [
      "🧾",
    ])[0];

  const carInst = (mk) => {
    const y = +mk.slice(0, 4);
    return y <= 2026 ? 7000 : Math.min(10000, 7000 + (y - 2026) * 1000);
  };
  const aptInst = (mk) => {
    const [y, mo] = mk.split("-").map(Number);
    const idx = y * 12 + mo,
      ref = 2026 * 12 + 11;
    const inc = idx < ref ? 0 : Math.floor((idx - ref) / 12) + 1;
    let v = 1030;
    for (let i = 0; i < inc; i++) v = Math.round(v * 1.07);
    return v;
  };
  // زيادة سنوية اختيارية على القسط: نسبة % أو مبلغ ثابت، في شهر معيّن كل سنة، وبحد أقصى اختياري
  const stepInst = (l, mk) => {
    const st = l.step || {};
    const base = Number(l.amount) || 0;
    const [y0, m0] = String(l.asOf).split("-").map(Number),
      [y1, m1] = mk.split("-").map(Number);
    const d = y1 * 12 + m1 - (y0 * 12 + m0);
    const sm = Number(st.month) || 1;
    const o = (sm - m0 + 12) % 12 || 12;
    const n = d >= o ? Math.floor((d - o) / 12) + 1 : 0;
    let v = base;
    for (let i = 0; i < n; i++) {
      v =
        st.type === "pct"
          ? Math.round(v * (1 + (Number(st.val) || 0) / 100))
          : v + (Number(st.val) || 0);
      if (st.cap > 0 && v > st.cap) v = st.cap;
    }
    return v;
  };
  const stepLabel = (l) => {
    const st = l.step || {};
    return (
      (st.type === "pct" ? "+" + st.val + "%" : "+" + fmt(st.val, 0)) +
      " كل " +
      MONTHS_AR[(Number(st.month) || 1) - 1] +
      (st.cap > 0 ? " (لحد " + fmt(st.cap, 0) + ")" : "")
    );
  };
  const loanInst = (l, mk) =>
    l.sched === "car"
      ? carInst(mk)
      : l.sched === "apt"
      ? aptInst(mk)
      : l.sched === "step"
      ? stepInst(l, mk)
      : Number(l.amount) || 0;
  const loanRemAt = (l, upTo) => {
    let rem = Number(l.remaining0) || 0,
      mk = l.asOf,
      n = 0;
    while (mk < upTo && rem > 0 && n++ < 700) {
      mk = addMonths(mk, 1);
      rem -= Math.min(rem, loanInst(l, mk));
    }
    return Math.max(0, Math.round(rem * 100) / 100);
  };
  const loanEnd = (l) => {
    let rem = Number(l.remaining0) || 0,
      mk = l.asOf,
      n = 0;
    if (!(loanInst(l, addMonths(mk, 1)) > 0)) return null;
    while (rem > 0 && n++ < 700) {
      mk = addMonths(mk, 1);
      rem -= loanInst(l, mk);
    }
    return rem <= 0 ? mk : null;
  };
  const payDate = (m) =>
    START_DAY > 1 ? addMonths(m, -1) + "-" + pad(START_DAY) : m + "-01";

  function LoansTab() {
    const { get, set } = useData();
    const items = get("loans", { items: [] }).items || [];
    const cur = monthOf(todayStr());
    const [sheet, setSheet] = useState(false);
    const [f, setF] = useState({
      name: "",
      original: "",
      remaining: "",
      amount: "",
      stepType: "none",
      stepVal: "",
      stepMonth: "1",
      cap: "",
    });
    const upd = (fn) =>
      set("loans", (d) => ({ ...(d || {}), items: fn((d && d.items) || []) }));
    const add = () => {
      const o = num(f.original),
        r = num(f.remaining),
        a = num(f.amount);
      if (!f.name.trim() || !(a > 0) || !(r >= 0))
        return alert("اكتب الاسم والمتبقي والقسط الشهري.");
      const sv = num(f.stepVal);
      if (f.stepType !== "none" && !(sv > 0))
        return alert("اكتب قيمة الزيادة السنوية (أو اختار من غير زيادة).");
      upd((l) => [
        ...l,
        {
          id: uid8(),
          name: f.name.trim(),
          cat: f.name.trim(),
          icon: "💳",
          original: o > 0 ? o : r,
          remaining0: r,
          asOf: cur,
          sched: f.stepType !== "none" ? "step" : "fixed",
          amount: a,
          ...(f.stepType !== "none"
            ? {
                step: {
                  type: f.stepType,
                  val: sv,
                  month: Number(f.stepMonth) || 1,
                  cap: num(f.cap) > 0 ? num(f.cap) : 0,
                },
              }
            : {}),
        },
      ]);
      setSheet(false);
      setF({
        name: "",
        original: "",
        remaining: "",
        amount: "",
        stepType: "none",
        stepVal: "",
        stepMonth: "1",
        cap: "",
      });
    };
    const rows = items.map((l) => ({
      l,
      rem: loanRemAt(l, cur),
      inst: loanInst(l, cur),
      end: loanEnd(l),
    }));
    const totRem = rows.reduce((t, r) => t + r.rem, 0);
    const nextM = addMonths(cur, 1);
    const dueNext = rows.reduce(
      (t, r) => t + Math.min(r.rem, loanInst(r.l, nextM)),
      0
    );
    return h(
      "div",
      { className: "fade" },
      rows.length > 0 &&
        h(
          "div",
          { style: { display: "flex", gap: 8, marginBottom: 10 } },
          h(Stat, {
            label: "إجمالي المتبقي",
            value: fmt(totRem, 0),
            color: "var(--danger)",
          }),
          h(Stat, { label: "أقساط الشهر الجاي", value: fmt(dueNext, 0) })
        ),
      rows.length === 0 &&
        h(Empty, {
          icon: "🏦",
          text: "مفيش قروض أو أقساط لسه.\nضيف قسط وهيتخصم تلقائي من المرتب كل شهر.",
        }),
      rows.map(({ l, rem, inst, end }) => {
        const paid = Math.max(0, (Number(l.original) || 0) - rem),
          pct = l.original ? (paid / l.original) * 100 : 0;
        return h(
          "div",
          { key: l.id, className: "card", style: { marginBottom: 10 } },
          h(
            "div",
            {
              style: {
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              },
            },
            h(
              "div",
              null,
              h(
                "div",
                { style: { fontWeight: 900 } },
                (l.icon || "💳") + " " + l.name
              ),
              h(
                "div",
                {
                  style: { fontSize: 11, color: "var(--muted)", marginTop: 2 },
                },
                l.sched === "car"
                  ? "7,000 → +1,000 كل يناير لحد 10,000"
                  : l.sched === "apt"
                  ? "+7% كل نوفمبر (بيتقرّب لأقرب جنيه)"
                  : l.sched === "step"
                  ? stepLabel(l)
                  : "قسط ثابت شهريًا"
              )
            ),
            h(
              "div",
              { style: { textAlign: "left" } },
              h(
                "div",
                { style: { fontSize: 11, color: "var(--muted)" } },
                "تم السداد"
              ),
              h(
                "div",
                { style: { fontWeight: 900, color: "var(--ok)" } },
                fmt(paid, 0)
              )
            )
          ),
          h(Bar, { pct }),
          h(
            "div",
            {
              style: {
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 6,
                textAlign: "center",
                marginTop: 10,
              },
            },
            [
              ["الأصل", fmt(l.original, 0), "var(--muted)"],
              ["المتبقي", fmt(rem, 0), "var(--danger)"],
              ["القسط", fmt(inst, 0), "var(--accent)"],
            ].map(([k, v, c]) =>
              h(
                "div",
                {
                  key: k,
                  style: {
                    background: "var(--bg)",
                    borderRadius: 10,
                    padding: "8px 4px",
                  },
                },
                h("div", { style: { fontSize: 11, color: "var(--muted)" } }, k),
                h(
                  "div",
                  { style: { fontWeight: 900, fontSize: 14, color: c } },
                  v
                )
              )
            )
          ),
          h(
            "div",
            {
              style: {
                fontSize: 12,
                color: "var(--muted)",
                marginTop: 8,
                lineHeight: 1.8,
              },
            },
            "بيتخصم تلقائي يوم " +
              (START_DAY > 1 ? START_DAY : 1) +
              " من كل شهر في «مصروفاتي».",
            end ? " • آخر قسط متوقع: " + monthLabel(end) : ""
          ),
          h(
            "button",
            {
              className: "btn btn-danger",
              style: { marginTop: 8, padding: "7px 12px", fontSize: 12 },
              onClick: () => {
                if (confirmDo("تمسح القرض ده؟"))
                  upd((a) => a.filter((x) => x.id !== l.id));
              },
            },
            "🗑 مسح"
          )
        );
      }),
      h(
        "button",
        {
          className: "btn btn-primary",
          style: { width: "100%" },
          onClick: () => setSheet(true),
        },
        "+ قرض / قسط جديد"
      ),
      sheet &&
        h(
          Sheet,
          { title: "قرض / قسط جديد", onClose: () => setSheet(false) },
          h(
            Field,
            { label: "الاسم" },
            h("input", {
              value: f.name,
              onChange: (e) => setF({ ...f, name: e.target.value }),
              maxLength: 40,
              autoFocus: true,
            })
          ),
          h(
            Field,
            { label: "المبلغ الأصلي" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: f.original,
              onChange: (e) => setF({ ...f, original: e.target.value }),
            })
          ),
          h(
            Field,
            { label: "المتبقي حاليًا" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: f.remaining,
              onChange: (e) => setF({ ...f, remaining: e.target.value }),
            })
          ),
          h(
            Field,
            { label: "القسط الشهري" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: f.amount,
              onChange: (e) => setF({ ...f, amount: e.target.value }),
            })
          ),
          h(
            Field,
            { label: "زيادة سنوية على القسط (لو محتاجها)" },
            h(
              "select",
              {
                value: f.stepType,
                onChange: (e) => setF({ ...f, stepType: e.target.value }),
              },
              h("option", { value: "none" }, "من غير زيادة"),
              h("option", { value: "pct" }, "نسبة % كل سنة (زي 7%)"),
              h("option", { value: "amt" }, "مبلغ ثابت كل سنة (زي +1000)")
            )
          ),
          f.stepType !== "none" &&
            h(
              Field,
              {
                label:
                  f.stepType === "pct"
                    ? "نسبة الزيادة %"
                    : "مبلغ الزيادة كل سنة",
              },
              h("input", {
                type: "number",
                inputMode: "decimal",
                value: f.stepVal,
                onChange: (e) => setF({ ...f, stepVal: e.target.value }),
              })
            ),
          f.stepType !== "none" &&
            h(
              Field,
              { label: "الزيادة بتحصل في شهر" },
              h(
                "select",
                {
                  value: f.stepMonth,
                  onChange: (e) => setF({ ...f, stepMonth: e.target.value }),
                },
                MONTHS_AR.map((n, i) =>
                  h("option", { key: i, value: String(i + 1) }, n)
                )
              )
            ),
          f.stepType !== "none" &&
            h(
              Field,
              { label: "أقصى قسط (اختياري)" },
              h("input", {
                type: "number",
                inputMode: "decimal",
                value: f.cap,
                onChange: (e) => setF({ ...f, cap: e.target.value }),
              })
            ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: add,
            },
            "إضافة"
          )
        )
    );
  }

  function Fold({ title, badge, open0, children }) {
    const [open, setOpen] = useState(!!open0);
    return h(
      "div",
      {
        className: "card",
        style: { marginBottom: 9, padding: 0, overflow: "hidden" },
      },
      h(
        "div",
        {
          onClick: () => setOpen(!open),
          style: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            cursor: "pointer",
            padding: "13px 14px",
          },
        },
        h("span", { style: { fontWeight: 800, fontSize: 14 } }, title),
        h(
          "span",
          { style: { display: "flex", gap: 9, alignItems: "center" } },
          badge != null &&
            h(
              "span",
              { style: { fontWeight: 900, color: "#8b5cf6", fontSize: 13 } },
              badge
            ),
          h(
            "span",
            { style: { fontSize: 11, color: "var(--muted)" } },
            open ? "▲" : "▼"
          )
        )
      ),
      open &&
        h(
          "div",
          {
            style: {
              padding: "0 14px 14px",
              borderTop: "1px solid var(--line)",
            },
          },
          children
        )
    );
  }
  function SavingsTab({ docKey }) {
    const { get, set } = useData();
    const doc = get(docKey, { log: [], needs: [] });
    const log = doc.log || [],
      needs = doc.needs || [];
    const [sheet, setSheet] = useState(null); // "in" | "out" | "need"
    const [f, setF] = useState({
      amount: "",
      note: "",
      date: todayStr(),
      name: "",
      target: "",
    });
    const upd = (fn) =>
      set(docKey, (d) => fn({ log: [], needs: [], ...(d || {}) }));
    const ins = log.filter((x) => x.type === "in"),
      outs = log.filter((x) => x.type === "out");
    const grand = sumBy(ins),
      spent = sumBy(outs),
      avail = grand - spent;
    const months = useMemo(() => {
      const o = {};
      ins.forEach((x) => {
        const k = monthOf(x.date);
        o[k] = (o[k] || 0) + x.amount;
      });
      return Object.entries(o).sort((a, b) => a[0].localeCompare(b[0]));
    }, [log]);
    const manualSum = needs.reduce(
      (t, n) => t + (n.manual != null ? +n.manual : 0),
      0
    );
    const autoN = needs.filter((n) => n.manual == null);
    const share = autoN.length
      ? Math.max(0, avail - manualSum) / autoN.length
      : 0;
    const allocOf = (n) => (n.manual != null ? +n.manual : share);
    const open = (t) => {
      setF({ amount: "", note: "", date: todayStr(), name: "", target: "" });
      setSheet(t);
    };
    const save = () => {
      if (sheet === "need") {
        const t = num(f.target);
        if (!f.name.trim() || !(t > 0))
          return alert("اكتب الاسم والمبلغ المطلوب.");
        upd((d) => ({
          ...d,
          needs: [
            ...d.needs,
            { id: uid8(), name: f.name.trim(), target: t, manual: null },
          ],
        }));
      } else {
        const a = num(f.amount);
        if (!(a > 0)) return alert("اكتب مبلغ صحيح.");
        upd((d) => ({
          ...d,
          log: [
            {
              id: uid8(),
              date: f.date,
              amount: a,
              type: sheet,
              note: f.note.trim(),
              src: "",
            },
            ...d.log,
          ],
        }));
      }
      setSheet(null);
    };
    const delLog = (id) => {
      if (confirmDo("تمسح العملية دي؟"))
        upd((d) => ({ ...d, log: d.log.filter((x) => x.id !== id) }));
    };
    const logRow = (x) =>
      h(
        "div",
        {
          key: x.id,
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 0",
            borderTop: "1px solid var(--line)",
            fontSize: 13,
          },
        },
        h(
          "div",
          { style: { flex: 1, minWidth: 0 } },
          h(
            "div",
            {
              style: {
                fontWeight: 700,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              },
            },
            x.note || (x.type === "in" ? "تحويش" : "صرف")
          ),
          h("div", { style: { fontSize: 11, color: "var(--muted)" } }, x.date)
        ),
        h(
          "div",
          {
            style: {
              fontWeight: 900,
              color: x.type === "in" ? "var(--ok)" : "var(--danger)",
            },
          },
          (x.type === "in" ? "+" : "−") + fmt(x.amount)
        ),
        h(
          "button",
          {
            onClick: () => delLog(x.id),
            style: {
              background: "none",
              border: "none",
              color: "var(--muted)",
              cursor: "pointer",
              fontSize: 15,
            },
          },
          "✕"
        )
      );
    return h(
      "div",
      { className: "fade" },
      h(
        "div",
        {
          className: "card",
          style: {
            textAlign: "center",
            border: "2px solid #8b5cf6",
            marginBottom: 10,
          },
        },
        h(
          "div",
          { style: { fontSize: 12, color: "#8b5cf6", fontWeight: 700 } },
          "الباقي المتاح من التحويش"
        ),
        h(
          "div",
          {
            style: {
              fontSize: 34,
              fontWeight: 900,
              color: "#8b5cf6",
              margin: "6px 0",
            },
          },
          fmt(avail, 0) + " ج"
        ),
        h(
          "div",
          { style: { fontSize: 12, color: "var(--muted)" } },
          "إجمالي التحويش " +
            fmt(grand, 0) +
            " ج" +
            (spent > 0 ? " − اتصرف " + fmt(spent, 0) + " ج" : "")
        )
      ),
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 12 } },
        h(
          "button",
          {
            className: "btn btn-primary",
            style: { flex: 1 },
            onClick: () => open("in"),
          },
          "+ تحويش"
        ),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { flex: 1 },
            onClick: () => open("out"),
          },
          "− صرف من التحويش"
        )
      ),
      h(
        Fold,
        { title: "📅 التحويش شهر بشهر", badge: fmt(grand, 0) + " ج" },
        months.length === 0
          ? h(
              "div",
              {
                style: {
                  fontSize: 12,
                  color: "var(--muted)",
                  textAlign: "center",
                  padding: 12,
                },
              },
              "مفيش تحويش لسه"
            )
          : months.map(([k, v]) =>
              h(
                "div",
                {
                  key: k,
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "9px 0",
                    borderTop: "1px solid var(--line)",
                    fontSize: 13,
                  },
                },
                h(
                  "span",
                  {
                    style: {
                      fontWeight: k === monthOf(todayStr()) ? 900 : 700,
                    },
                  },
                  monthLabel(k)
                ),
                h(
                  "span",
                  { style: { fontWeight: 900, color: "#8b5cf6" } },
                  fmt(v, 0) + " ج"
                )
              )
            ),
        ins.length > 0 &&
          h(
            "div",
            { style: { marginTop: 8 } },
            ins
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .map(logRow)
          )
      ),
      h(
        Fold,
        {
          title: "💸 المصروف من التحويش",
          badge: spent > 0 ? fmt(spent, 0) + " ج" : null,
        },
        outs.length === 0
          ? h(
              "div",
              {
                style: {
                  fontSize: 12,
                  color: "var(--muted)",
                  textAlign: "center",
                  padding: 12,
                },
              },
              "لسه معتصرفش حاجة من التحويش"
            )
          : outs
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .map(logRow)
      ),
      h(
        Fold,
        {
          title: "🎯 التحويش لهدف معين",
          badge: needs.length
            ? fmt(
                needs.reduce((t, n) => t + allocOf(n), 0),
                0
              ) + " ج"
            : null,
        },
        needs.map((n) => {
          const al = allocOf(n),
            pc = n.target ? (al / n.target) * 100 : 0;
          return h(
            "div",
            {
              key: n.id,
              style: { padding: "10px 0", borderTop: "1px solid var(--line)" },
            },
            h(
              "div",
              {
                style: {
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                  fontWeight: 800,
                  marginBottom: 5,
                },
              },
              h("span", null, n.name),
              h(
                "span",
                { style: { color: "#8b5cf6" } },
                fmt(al, 0) + " / " + fmt(n.target, 0)
              )
            ),
            h(Bar, { pct: pc }),
            h(
              "div",
              { style: { display: "flex", gap: 8, marginTop: 6 } },
              h(
                "button",
                {
                  className: "btn btn-ghost",
                  style: { padding: "5px 10px", fontSize: 12 },
                  onClick: () => {
                    const v = window.prompt(
                      "المبلغ المخصص يدويًا (سيبه فاضي = توزيع تلقائي):",
                      n.manual != null ? String(n.manual) : ""
                    );
                    if (v === null) return;
                    const a = num(v);
                    upd((d) => ({
                      ...d,
                      needs: d.needs.map((z) =>
                        z.id === n.id
                          ? {
                              ...z,
                              manual:
                                v.trim() === "" || !isFinite(a) ? null : a,
                            }
                          : z
                      ),
                    }));
                  },
                },
                "✏️ تخصيص"
              ),
              h(
                "button",
                {
                  className: "btn btn-danger",
                  style: { padding: "5px 10px", fontSize: 12 },
                  onClick: () => {
                    if (confirmDo("تمسح الهدف؟"))
                      upd((d) => ({
                        ...d,
                        needs: d.needs.filter((z) => z.id !== n.id),
                      }));
                  },
                },
                "🗑"
              )
            )
          );
        }),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { width: "100%", marginTop: 10 },
            onClick: () => open("need"),
          },
          "+ هدف للتحويش"
        )
      ),
      sheet &&
        h(
          Sheet,
          {
            title:
              sheet === "in"
                ? "تحويش جديد"
                : sheet === "out"
                ? "صرف من التحويش"
                : "هدف للتحويش",
            onClose: () => setSheet(null),
          },
          sheet === "need"
            ? h(
                React.Fragment,
                null,
                h(
                  Field,
                  { label: "الاسم" },
                  h("input", {
                    value: f.name,
                    autoFocus: true,
                    onChange: (e) => setF({ ...f, name: e.target.value }),
                    maxLength: 40,
                  })
                ),
                h(
                  Field,
                  { label: "المبلغ المطلوب" },
                  h("input", {
                    type: "number",
                    inputMode: "decimal",
                    value: f.target,
                    onChange: (e) => setF({ ...f, target: e.target.value }),
                  })
                )
              )
            : h(
                React.Fragment,
                null,
                h(
                  Field,
                  { label: "المبلغ" },
                  h("input", {
                    type: "number",
                    inputMode: "decimal",
                    value: f.amount,
                    autoFocus: true,
                    onChange: (e) => setF({ ...f, amount: e.target.value }),
                    style: { fontSize: 22, fontWeight: 900 },
                  })
                ),
                h(
                  Field,
                  { label: "ملاحظة (اختياري)" },
                  h("input", {
                    value: f.note,
                    onChange: (e) => setF({ ...f, note: e.target.value }),
                    maxLength: 80,
                  })
                ),
                h(
                  Field,
                  { label: "التاريخ" },
                  h("input", {
                    type: "date",
                    value: f.date,
                    onChange: (e) => setF({ ...f, date: e.target.value }),
                  })
                )
              ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: save,
            },
            "حفظ"
          )
        )
    );
  }

  // الالتزام بيبدأ من شهر إضافته (القديم قبل 2026-12 بيبدأ من الشهر اللي بعده زي ما كان)
  const fixedStart = (f) =>
    !f.from ? "9999-99" : f.from >= "2026-12" ? f.from : addMonths(f.from, 1);
  // قيمة الالتزام في شهر معيّن: الشهور القديمة بتاخد القيمة المحفوظة قبل التعديل
  const fixedAt = (f, m) => {
    if (m < fixedStart(f) || (f.to && m > f.to)) return null;
    return (
      (f.past || [])
        .filter((p) => m <= p.until)
        .sort((a, b) => a.until.localeCompare(b.until))[0] || f
    );
  };
  // ── منع تكرار الأصناف: توحيد الهمزات والتاء المربوطة و«ال» وكلمات محل/مطعم/مصنع ──
  const catKey = (s) => {
    let w = String(s || "")
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .split(/[^0-9a-z\u0621-\u064A\u0660-\u0669]+/)
      .filter(Boolean)
      .map((x) => (x.length > 3 && x.startsWith("ال") ? x.slice(2) : x));
    const core = w.filter((x) => !["محل", "مطعم", "مصنع"].includes(x));
    if (core.length) w = core;
    return (
      w.filter((x, i) => !(x === "باي" && w[i - 1] === "انستا")).join(" ") ||
      String(s || "").trim()
    );
  };
  const sameCat = (name, list) => list.find((n) => catKey(n) === catKey(name));
  const FIXED_NAMES = new Set([
    "قسط العربية",
    "قسط الشقة / الإيجار",
    "الإنترنت",
    "الصدقات",
    "أمي",
    "ضحي — مصروف البيت",
  ]);
  function autoItemsFor(m, ctx, base) {
    const out = [],
      dt = payDate(m);
    if (ctx.ride) {
      const ind = (ctx.car.ind || []).filter((e) => monthOf(e.date) === m);
      const sm = (t) => sumBy(ind.filter((e) => e.type === t));
      const rev = sm("order");
      if (rev > 0)
        out.push({
          id: "auto_rev",
          auto: true,
          sec: "ride",
          type: "inc",
          amount: rev,
          cat: "دخل النقل الذكي (أوردرات)",
          ic: "🚕",
          note: "تلقائي من قسم العربية",
          date: dt,
        });
      [
        ["petrol", "بنزين النقل الذكي", "⛽"],
        ["tax", "ضريبة / عمولة التطبيق", "🧾"],
        ["tire", "نفخ كاوتش", "🛞"],
      ].forEach(([t, c, ic]) => {
        const v = sm(t);
        if (v > 0)
          out.push({
            id: "auto_" + t,
            auto: true,
            sec: "ride",
            type: "exp",
            amount: v,
            cat: c,
            ic,
            note: "تلقائي من قسم العربية",
            date: dt,
          });
      });
    }
    (ctx.loans.items || []).forEach((l) => {
      if (!(m > l.asOf)) return;
      if (base.some((i) => i.cat === l.cat && i.type !== "inc")) return;
      const before = loanRemAt(l, addMonths(m, -1)),
        pay = Math.min(before, loanInst(l, m));
      if (pay > 0)
        out.push({
          id: "auto_loan_" + l.id,
          auto: true,
          sec: "fix",
          type: "exp",
          amount: pay,
          cat: l.cat || l.name,
          ic: l.icon || "💳",
          note:
            "قسط تلقائي — المتبقي بعده " + fmt(Math.max(0, before - pay), 0),
          date: dt,
        });
    });
    (ctx.fixed.items || []).forEach((f) => {
      const v = fixedAt(f, m);
      if (!v) return;
      if (base.some((i) => i.cat === v.cat && i.type !== "inc")) return;
      out.push({
        id: "auto_fx_" + f.id,
        auto: true,
        sec: "fix",
        type: "exp",
        amount: Number(v.amount) || 0,
        cat: v.cat,
        ic: f.icon || "📌",
        note: "التزام ثابت — بيتخصم تلقائي",
        date: dt,
      });
    });
    (ctx.car.entries || [])
      .filter((e) => monthOf(e.date) === m && e.amount > 0)
      .forEach((e) => {
        const c = carCat(e.cat),
          ext =
            e.paidBy === "tahwish"
              ? "tahwish"
              : e.paidBy === "doha"
              ? "doha"
              : null;
        out.push({
          id: "auto_car_" + e.id,
          auto: true,
          sec: "car",
          type: "exp",
          amount: e.amount,
          cat: c.l + (e.name ? " — " + e.name : ""),
          ic: c.ic,
          note: (e.note || "") + (e.km ? " · " + fmt(e.km, 0) + " كم" : ""),
          date: e.date,
          ...(ext ? { ext } : {}),
        });
      });
    return out;
  }
  const itemsOfMonth = (m, ctx) => {
    const base = ctx.items.filter((i) => monthOf(i.date) === m);
    return {
      base,
      all: base.concat(ctx.main ? autoItemsFor(m, ctx, base) : []),
    };
  };
  const totalsOf = (list) => {
    const c = list.filter((i) => !i.ext);
    return {
      inc: sumBy(c.filter((i) => i.type === "inc")),
      exp: sumBy(c.filter((i) => i.type !== "inc")),
    };
  };

  function MonthsSummary({ ctx, history, carry }) {
    const cur = monthOf(todayStr());
    const hist = (history && history.months) || {};
    const upTo = history && history.upTo;
    const keys = [];
    Object.keys(hist)
      .sort()
      .forEach((k) => keys.push(k));
    let start = upTo
      ? addMonths(upTo, 1)
      : ctx.items.length
      ? ctx.items.map((i) => monthOf(i.date)).sort()[0]
      : cur;
    for (let k = start, n = 0; k <= cur && n < 240; k = addMonths(k, 1), n++)
      keys.push(k);
    const rows = keys.map((k) => {
      const old = hist[k] && k <= (upTo || "");
      const t = old ? hist[k] : totalsOf(itemsOfMonth(k, ctx).all);
      const c = old ? 0 : carryFor(k, carry || {}, ctx).val;
      return {
        k,
        c,
        inc: t.inc + Math.max(c, 0),
        exp: t.exp + Math.max(-c, 0),
      };
    });
    const adjI = (history && history.adjInc) || 0,
      adjE = (history && history.adjExp) || 0;
    const totI = sumBy(rows, (r) => r.inc - Math.max(r.c, 0)) + adjI,
      totE = sumBy(rows, (r) => r.exp - Math.max(-r.c, 0)) + adjE; // المرحّل ما يتحسبش مرتين في الإجمالي
    return h(
      "div",
      { style: { marginTop: 14 } },
      h(
        "div",
        { style: { fontWeight: 900, fontSize: 14, margin: "0 2px 8px" } },
        "📅 ملخص الشهور"
      ),
      h(
        "div",
        { className: "card", style: { padding: "4px 14px" } },
        rows.map((r, i) => {
          const net = r.inc - r.exp;
          return h(
            "div",
            {
              key: r.k,
              style: {
                padding: "11px 0",
                borderTop: i ? "1px solid var(--line)" : "none",
              },
            },
            h(
              "div",
              {
                style: {
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                },
              },
              h(
                "span",
                {
                  style: {
                    fontWeight: 900,
                    fontSize: 13,
                    color: r.k === cur ? "var(--accent)" : "var(--text)",
                  },
                },
                (r.k === cur ? "▶ " : "") + monthLabel(r.k)
              ),
              h(
                "span",
                {
                  style: {
                    fontWeight: 900,
                    direction: "ltr",
                    color: net >= 0 ? "var(--ok)" : "var(--danger)",
                  },
                },
                (net >= 0 ? "+" : "−") + fmt(Math.abs(net), 1)
              )
            ),
            h(
              "div",
              {
                style: {
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  color: "var(--muted)",
                  margin: "4px 0 6px",
                },
              },
              h("span", null, "دخل: " + fmt(r.inc, 1)),
              h("span", null, "مصاريف: " + fmt(r.exp, 1))
            ),
            r.c !== 0 &&
              h(
                "div",
                {
                  style: {
                    fontSize: 11,
                    color: "var(--muted)",
                    marginBottom: 6,
                  },
                },
                "↪️ منهم مرحّل " +
                  (r.c > 0 ? "في الدخل " : "في المصاريف ") +
                  fmt(Math.abs(r.c), 1)
              ),
            h(Bar, {
              pct: r.inc > 0 ? Math.min(100, (r.exp / r.inc) * 100) : 100,
              color: r.exp > r.inc ? "var(--danger)" : "var(--warn)",
            })
          );
        })
      ),
      h(
        "div",
        { className: "card", style: { marginTop: 10 } },
        h(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "space-between",
              padding: "4px 0",
            },
          },
          h(
            "span",
            { style: { color: "var(--muted)", fontSize: 13 } },
            "إجمالي الدخل كل الشهور"
          ),
          h(
            "span",
            { style: { fontWeight: 900, color: "var(--ok)" } },
            fmt(totI, 0) + " ج"
          )
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "space-between",
              padding: "4px 0",
              borderTop: "1px solid var(--line)",
              marginTop: 6,
              paddingTop: 10,
            },
          },
          h(
            "span",
            { style: { color: "var(--muted)", fontSize: 13 } },
            "إجمالي المصاريف كل الشهور"
          ),
          h(
            "span",
            { style: { fontWeight: 900, color: "var(--danger)" } },
            fmt(totE, 0) + " ج"
          )
        )
      )
    );
  }

  function FixedSheet({ onClose }) {
    const { get, set } = useData();
    const items = get("fixed", { items: [] }).items || [];
    const [n, setN] = useState("");
    const [a, setA] = useState("");
    const upd = (fn) =>
      set("fixed", (d) => ({ ...(d || {}), items: fn((d && d.items) || []) }));
    const cur = monthOf(todayStr()),
      prev = addMonths(cur, -1);
    const live = items.filter((f) => !f.to || f.to >= cur);
    // قبل أي تعديل بنحفظ القيمة القديمة للشهور اللي فاتت
    const keep = (x) =>
      !fixedAt(x, prev) || (x.past || []).some((p) => p.until === prev)
        ? x
        : {
            ...x,
            past: [
              ...(x.past || []),
              { until: prev, amount: x.amount, cat: x.cat },
            ],
          };
    const edit = (id, p) =>
      upd((l) => l.map((x) => (x.id === id ? { ...keep(x), ...p } : x)));
    const remove = (id) =>
      upd((l) =>
        l.flatMap((x) =>
          x.id !== id
            ? [x]
            : fixedStart(x) <= prev
            ? [{ ...keep(x), to: prev }]
            : []
        )
      );
    return h(
      Sheet,
      {
        title:
          "الالتزامات الثابتة (بتتخصم يوم " +
          (START_DAY > 1 ? START_DAY : 1) +
          ")",
        onClose,
      },
      live.length === 0 &&
        h(
          "div",
          { style: { fontSize: 13, color: "var(--muted)", marginBottom: 10 } },
          "مفيش التزامات ثابتة لسه."
        ),
      live.map((f) =>
        h(
          "div",
          {
            key: f.id,
            style: {
              display: "flex",
              gap: 8,
              alignItems: "center",
              marginBottom: 8,
            },
          },
          h("input", {
            value: f.cat,
            onChange: (e) =>
              edit(f.id, { cat: e.target.value, name: e.target.value }),
            style: { flex: 2, marginBottom: 0 },
          }),
          h("input", {
            type: "number",
            inputMode: "decimal",
            value: f.amount,
            onChange: (e) =>
              edit(f.id, {
                amount: e.target.value === "" ? "" : Number(e.target.value),
              }),
            style: { flex: 1, marginBottom: 0 },
          }),
          h(
            "button",
            {
              onClick: () => {
                if (confirmDo("تمسح الالتزام ده؟")) remove(f.id);
              },
              style: {
                background: "none",
                border: "none",
                color: "var(--danger)",
                fontSize: 16,
                cursor: "pointer",
              },
            },
            "🗑"
          )
        )
      ),
      h(
        "div",
        { style: { fontWeight: 800, fontSize: 13, margin: "12px 0 6px" } },
        "التزام جديد"
      ),
      h(
        "div",
        { style: { display: "flex", gap: 8 } },
        h("input", {
          value: n,
          onChange: (e) => setN(e.target.value),
          placeholder: "الاسم",
          style: { flex: 2, marginBottom: 0 },
        }),
        h("input", {
          type: "number",
          inputMode: "decimal",
          value: a,
          onChange: (e) => setA(e.target.value),
          placeholder: "المبلغ",
          style: { flex: 1, marginBottom: 0 },
        })
      ),
      h(
        "button",
        {
          className: "btn btn-primary",
          style: { width: "100%", marginTop: 10 },
          onClick: () => {
            const v = num(a);
            if (!n.trim() || !(v > 0)) return alert("اكتب الاسم والمبلغ.");
            const dup = sameCat(
              n,
              live.map((f) => f.cat)
            );
            if (dup)
              return alert(
                "الالتزام ده موجود قبل كده باسم «" +
                  dup +
                  "». عدّل المبلغ بتاعه بدل ما تضيفه تاني."
              );
            upd((l) => [
              ...l,
              {
                id: uid8(),
                cat: n.trim(),
                name: n.trim(),
                icon: "📌",
                amount: v,
                from: monthOf(todayStr()),
              },
            ]);
            setN("");
            setA("");
          },
        },
        "إضافة"
      ),
      h(
        "div",
        {
          style: {
            fontSize: 11,
            color: "var(--muted)",
            marginTop: 8,
            lineHeight: 1.7,
          },
        },
        "التغيير بيسري من الشهر الحالي. الشهور اللي فاتت ما بتتغيّرش."
      )
    );
  }

  // ── قراءة الفاتورة من الصورة (Google Gemini — مفتاح مجاني بيتخزن على موبايلك بس) ──
  const RCPT_CATS = [
    ["🥩", "لحوم وفراخ"],
    ["🥬", "خضار وفاكهة"],
    ["🧀", "ألبان وجبن"],
    ["🧂", "عطارة"],
    ["🧼", "منظفات"],
    ["🍞", "مخبوزات"],
    ["🥤", "مشروبات"],
    ["🍫", "سناكس وحلويات"],
    ["🧴", "عناية شخصية"],
  ];
  async function rcptShrink(file, maxPx, q) {
    const url = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const k = Math.min(1, (maxPx || 1400) / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", q || 0.8).split(",")[1];
  }
  async function rcptRead(b64) {
    const catList = RCPT_CATS.map((c) => c[1]).concat(
      EXP_CATS.filter((c) => c[1] !== "أكل وسوبر ماركت").map((c) => c[1])
    );
    const prompt =
      "دي صورة فاتورة شراء (غالبًا من محل في مصر وبالعربي). استخرج منها JSON بالشكل المطلوب.\n" +
      "- store: اسم المحل بس زي مكتوب في الفاتورة من غير اسم الفرع أو المدينة (مثال: 'بيت الجملة - 6 أكتوبر' ← 'بيت الجملة').\n- date: تاريخ الفاتورة بصيغة YYYY-MM-DD لو ظاهر وإلا سيبه فاضي (اسم الفرع زي '6 أكتوبر' مش تاريخ).\n" +
      "- items: كل بند اتشترى. أعمدة الفاتورة: الصنف، السعر (سعر الوحدة أو الكيلو)، الكمية، القيمة (= السعر × الكمية). name = الكمية + اسم الصنف زي مكتوب (مثال: 2 اندومي نكهة الدجاج)، price = رقم عمود السعر، qty = رقم عمود الكمية، amount = رقم عمود القيمة زي مطبوع (قبل الخصم)، discount = لو تحت البند سطر 'خصم' بقيمة (غالبًا بعلامة سالب) حطها هنا كرقم موجب وإلا 0، cat = التصنيف. الخصم تحت أي بند بيتبع البند اللي فوقه بس.\n" +
      "- total: إجمالي الفاتورة النهائي المستحق بعد كل الخصومات.\n" +
      "التصنيف لازم يكون واحد من القايمة دي بالظبط لو مناسب: " +
      catList.join("، ") +
      ". لو مفيش مناسب اعمل تصنيف عربي قصير (كلمتين بالكتير).\n" +
      "أمثلة: لحمة مفرومة أو فراخ → لحوم وفراخ، توابل أو إندومي أو مكرونة أو أرز أو سكر أو زيت أكل → عطارة، شامبو أو زيت شعر أو صابون أو مسحوق غسيل → منظفات.\n" +
      "ماتعتبرش الإجمالي أو المدفوع أو الباقي أو الخصم بند. رسوم التوصيل أو الخدمة أو الضريبة تتحط بند تصنيفه أخرى. اكتب الأسماء بالعربي زي الفاتورة. سطر مش مقروء تجاهله. رجّع JSON بس.";
    const full =
      prompt +
      "\nاقرا الفاتورة سطر سطر بالترتيب وبدقة، وحوّل الأرقام العربية (٠١٢٣) لأرقام إنجليزية، ومتخمّنش أي رقم أو اسم مش واضح (سيب البند ده). رجّع JSON فقط من غير أي شرح ولا علامات كود، بالشكل ده: " +
      '{"store":"اسم المحل","date":"YYYY-MM-DD","total":0,"items":[{"name":"2 ك لحمة مفرومة","price":0,"qty":0,"amount":0,"discount":0,"cat":"لحوم وفراخ"}]}';
    const bin = atob(b64),
      u8 = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
    const blob = new Blob([u8], { type: "image/jpeg" });
    const txt = await Promise.race([
      askAI(full, blob),
      new Promise((_, rej) =>
        setTimeout(() => rej(new Error("timeout")), 40000)
      ),
    ]);
    const mm = /\{[\s\S]*\}/.exec(String(txt || ""));
    if (!mm) throw new Error("parse");
    try {
      return JSON.parse(mm[0]);
    } catch (e) {
      throw new Error("parse");
    }
  }
  function ReceiptScan({ docKey, icons, onSaved }) {
    const { set } = useData();
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const [draft, setDraft] = useState(null);
    const [ask, setAsk] = useState(false);
    const camRef = useRef(null),
      galRef = useRef(null);
    const run = async (f) => {
      setBusy(true);
      setErr("");
      try {
        let out;
        try {
          out = await rcptRead(await rcptShrink(f, 1400, 0.8));
        } catch (e1) {
          if (/سجّل/.test(String((e1 && e1.message) || ""))) throw e1;
          out = await rcptRead(await rcptShrink(f, 1000, 0.65));
        }
        const store = String(out.store || "")
          .trim()
          .slice(0, 40);
        const items = (out.items || [])
          .filter((it) => String(it.name || "").trim())
          .map((it) => {
            const q = num(it.qty),
              pr = num(it.price),
              pq = q > 0 && pr > 0 ? Math.round(q * pr * 100) / 100 : 0;
            let gross = num(it.amount);
            if (
              pq &&
              (gross <= 0 || Math.abs(gross - pq) > Math.max(0.5, pq * 0.01))
            )
              gross = pq;
            const amount = Math.max(
              0,
              Math.round((gross - Math.abs(num(it.discount))) * 100) / 100
            );
            const cat =
              String(it.cat || "")
                .trim()
                .slice(0, 30) || "أخرى";
            const ic =
              (RCPT_CATS.find((c) => c[1] === cat) || [])[0] ||
              icons[cat] ||
              (EXP_CATS.find((c) => c[1] === cat) || [])[0] ||
              "🧾";
            return {
              id: uid8(),
              name:
                String(it.name || "")
                  .trim()
                  .slice(0, 70) + (store ? " (" + store + ")" : ""),
              amount,
              amt: String(amount),
              cat,
              ic,
            };
          })
          .filter((i) => i.name && i.amount > 0);
        if (!items.length) throw new Error("empty");
        let date = /^\d{4}-\d{2}-\d{2}$/.test(out.date || "")
          ? out.date
          : todayStr();
        if (date > todayStr()) date = todayStr();
        setDraft({ store, date, total: num(out.total) || 0, items });
      } catch (ex) {
        const m = String((ex && ex.message) || "");
        if (m === "timeout")
          setErr("الخدمة اتأخرت في الرد. جرّب تاني كمان شوية.");
        else if (m === "empty" || m === "parse")
          setErr("ماقدرتش أقرا بنود من الصورة. صوّرها أوضح وفي إضاءة كويسة.");
        else if (/Failed to fetch|NetworkError|Load failed/i.test(m))
          setErr("اتأكد من النت وجرّب تاني.");
        else
          setErr(
            m ? m.slice(0, 120) : "حصلت مشكلة في قراءة الفاتورة. جرّب تاني."
          );
      }
      setBusy(false);
    };
    const onFile = (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      setAsk(false);
      if (f) run(f);
    };
    const upd = (id, k, v) =>
      setDraft((d) => ({
        ...d,
        items: d.items.map((x) => (x.id === id ? { ...x, [k]: v } : x)),
      }));
    const setStoreName = (v) =>
      setDraft((d) => ({
        ...d,
        store: v,
        items: d.items.map((x) => {
          const old = d.store ? " (" + d.store + ")" : "";
          const base =
            old && x.name.endsWith(old) ? x.name.slice(0, -old.length) : x.name;
          return { ...x, name: base + (v ? " (" + v + ")" : "") };
        }),
      }));
    const sum = draft ? draft.items.reduce((a, i) => a + num(i.amt), 0) : 0;
    const save = () => {
      if (!draft) return;
      const ok = draft.items.filter(
        (i) => num(i.amt) > 0 && String(i.name).trim()
      );
      if (!ok.length) return;
      const rows = ok.map((i) => ({
        id: uid8(),
        type: "exp",
        amount: Math.round(num(i.amt) * 100) / 100,
        cat: String(i.cat || "").trim() || "أخرى",
        note: String(i.name).trim().slice(0, 140),
        date: draft.date,
        ic: i.ic,
      }));
      set(docKey, (d) => ({
        ...(d || { budget: 0 }),
        items: [...rows, ...((d && d.items) || [])],
      }));
      const dt = draft.date,
        n = rows.length;
      setDraft(null);
      onSaved(dt, n);
    };
    const inp = {
      width: "100%",
      boxSizing: "border-box",
      padding: "7px 10px",
      borderRadius: 10,
      border: "1px solid var(--line)",
      background: "var(--card)",
      color: "var(--text)",
      fontSize: 13,
      fontFamily: "inherit",
    };
    return h(
      "div",
      { style: { marginBottom: 10 } },
      h("input", {
        ref: camRef,
        type: "file",
        accept: "image/*",
        capture: "environment",
        onChange: onFile,
        style: { display: "none" },
      }),
      h("input", {
        ref: galRef,
        type: "file",
        accept: "image/*",
        onChange: onFile,
        style: { display: "none" },
      }),
      h(
        "button",
        {
          onClick: () => setAsk(true),
          disabled: busy,
          style: {
            width: "100%",
            padding: 14,
            borderRadius: 16,
            border: "2px dashed var(--line)",
            background: "var(--card)",
            color: "var(--text)",
            fontWeight: 800,
            fontSize: 14,
            cursor: "pointer",
          },
        },
        busy
          ? "⏳ بقرا الفاتورة… (ممكن ياخد نص دقيقة)"
          : "📷 صوّر أو ارفع فاتورة"
      ),
      err &&
        h(
          "div",
          {
            style: {
              color: "var(--danger, #dc2626)",
              fontSize: 12,
              marginTop: 6,
            },
          },
          err
        ),
      ask &&
        h(
          Sheet,
          { title: "إضافة فاتورة", onClose: () => setAsk(false) },
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%", marginBottom: 8 },
              onClick: () => camRef.current && camRef.current.click(),
            },
            "📷 صوّر بالكاميرا"
          ),
          h(
            "button",
            {
              className: "btn btn-ghost",
              style: { width: "100%" },
              onClick: () => galRef.current && galRef.current.click(),
            },
            "🖼️ اختار من المعرض"
          )
        ),
      draft &&
        h(
          Sheet,
          {
            title: "مراجعة الفاتورة" + (draft.store ? " — " + draft.store : ""),
            onClose: () => setDraft(null),
          },
          h(
            Field,
            { label: "التاريخ" },
            h("input", {
              type: "date",
              value: draft.date,
              max: "2100-01-01",
              onChange: (e) =>
                setDraft((d) => ({ ...d, date: e.target.value || d.date })),
            })
          ),
          h(
            Field,
            { label: "اسم المحل (بيتكتب جنب كل صنف)" },
            h("input", {
              type: "text",
              value: draft.store,
              onChange: (e) => setStoreName(e.target.value),
            })
          ),
          h(
            "div",
            {
              style: {
                fontSize: 12,
                color: "var(--muted)",
                margin: "4px 0 8px",
              },
            },
            "راجع البنود وعدّل أي غلط قبل الحفظ."
          ),
          h(
            "div",
            null,
            draft.items.map((i, idx) =>
              h(
                "div",
                {
                  key: i.id,
                  style: {
                    padding: "10px 0",
                    borderTop: idx ? "1px solid var(--line)" : "none",
                  },
                },
                h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      marginBottom: 6,
                    },
                  },
                  h("span", { style: { fontSize: 18 } }, i.ic),
                  h("input", {
                    style: { ...inp, flex: 1, fontWeight: 800 },
                    value: i.cat,
                    onChange: (e) => upd(i.id, "cat", e.target.value),
                  }),
                  h(
                    "button",
                    {
                      onClick: () =>
                        setDraft((d) => ({
                          ...d,
                          items: d.items.filter((x) => x.id !== i.id),
                        })),
                      "aria-label": "شيل",
                      style: {
                        background: "none",
                        border: "none",
                        color: "var(--muted)",
                        cursor: "pointer",
                        fontSize: 18,
                        padding: 4,
                      },
                    },
                    "✕"
                  )
                ),
                h(
                  "div",
                  { style: { display: "flex", gap: 6 } },
                  h("input", {
                    style: { ...inp, flex: 1 },
                    value: i.name,
                    onChange: (e) => upd(i.id, "name", e.target.value),
                  }),
                  h("input", {
                    style: {
                      ...inp,
                      width: 90,
                      textAlign: "center",
                      fontWeight: 800,
                    },
                    inputMode: "decimal",
                    value: i.amt,
                    onChange: (e) => upd(i.id, "amt", e.target.value),
                  })
                )
              )
            )
          ),
          h(
            "div",
            {
              style: {
                display: "flex",
                justifyContent: "space-between",
                fontWeight: 900,
                margin: "12px 0 4px",
              },
            },
            h("span", null, "إجمالي البنود"),
            h("span", null, fmt(sum))
          ),
          draft.total > 0 &&
            Math.abs(draft.total - sum) > Math.max(2, draft.total * 0.02) &&
            h(
              "div",
              {
                style: {
                  fontSize: 12,
                  color: "var(--warn, #d97706)",
                  marginBottom: 8,
                },
              },
              "إجمالي الفاتورة المكتوب " +
                fmt(draft.total) +
                " — راجع البنود لو في حاجة ناقصة."
            ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%", marginTop: 8 },
              disabled: !draft.items.length,
              onClick: save,
            },
            "حفظ كمصروفات (" + draft.items.length + ")"
          )
        )
    );
  }
  // ── ترحيل باقي الشهر للشهر اللي بعده (تلقائي من CARRY_FROM، وتقدر تعدّله أو تلغيه) ──
  const CARRY_FROM = "2026-12";
  function carryFor(m, map, ctx) {
    const res = (k, a) => {
      const c = map[k];
      return c === "off"
        ? 0
        : typeof c === "number"
        ? c
        : k >= CARRY_FROM
        ? a
        : 0;
    };
    let auto = 0;
    if (ctx.main && m > "2026-11") {
      let close = 0,
        first = true;
      for (
        let k = "2026-11", g = 0;
        k < m && g < 60;
        k = addMonths(k, 1), g++
      ) {
        const t = totalsOf(itemsOfMonth(k, ctx).all);
        close = res(k, first ? 0 : close) + t.inc - t.exp;
        first = false;
      }
      auto = close;
    }
    return { auto, val: ctx.main ? res(m, auto) : 0 };
  }
  function CarryRow({ set, docKey, m, val, auto, cfg }) {
    const [sh, setSh] = useState(false);
    const [v, setV] = useState("");
    const put = (x) => {
      set(docKey, (d) => {
        const c = { ...((d && d.carry) || {}) };
        if (x === undefined) delete c[m];
        else c[m] = x;
        return { ...(d || { items: [], budget: 0 }), carry: c };
      });
      setSh(false);
    };
    return h(
      "div",
      {
        className: "card",
        style: {
          marginBottom: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        },
      },
      h(
        "div",
        null,
        h(
          "div",
          { style: { fontWeight: 900, fontSize: 13 } },
          "↪️ مرحّل من الشهر اللي فات"
        ),
        h(
          "div",
          { style: { fontSize: 11, color: "var(--muted)", marginTop: 2 } },
          cfg === "off"
            ? "الترحيل متوقف للشهر ده"
            : typeof cfg === "number"
            ? "قيمة معدّلة يدويًا"
            : m >= CARRY_FROM
            ? "تلقائي من باقي الشهر السابق"
            : "مش مفعّل للشهر ده — تقدر تكتبه يدوي"
        )
      ),
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: 8 } },
        h("b", { style: { fontSize: 14 } }, fmt(val, 0)),
        h(
          "button",
          {
            className: "chip",
            onClick: () => {
              setV(val ? String(val) : "");
              setSh(true);
            },
          },
          "✏️"
        )
      ),
      sh &&
        h(
          Sheet,
          { title: "المرحّل من الشهر اللي فات", onClose: () => setSh(false) },
          h(
            Field,
            { label: "المبلغ المرحّل (ممكن سالب لو عليك عجز)" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: v,
              onChange: (e) => setV(e.target.value),
            })
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%", marginBottom: 8 },
              onClick: () => put(Number(v) || 0),
            },
            "حفظ القيمة"
          ),
          h(
            "button",
            {
              className: "btn btn-ghost",
              style: { width: "100%", marginBottom: 8 },
              onClick: () => put(undefined),
            },
            "↩️ رجوع للتلقائي" +
              (m >= CARRY_FROM ? " (" + fmt(auto, 0) + ")" : "")
          ),
          h(
            "button",
            {
              className: "btn btn-danger",
              style: { width: "100%" },
              onClick: () => put("off"),
            },
            "🚫 بلاش ترحيل الشهر ده"
          )
        )
    );
  }
  // ══════════════════════════════════════════════════════════════
  // قاعدة 50 / 30 / 20 (أساسيات / خروجات / تحويش) — كل جنيه ليه مكان قبل ما تصرفه
  // ══════════════════════════════════════════════════════════════
  const RULE_SUBS = {
    need: {
      t: "🏠 أساسيات",
      c: "var(--accent)",
      s: [
        ["n_house", "🏠 إيجار وسكن", 60],
        ["n_food", "🛒 أكل البيت", 22.5],
        ["n_bills", "💡 فواتير واتصالات", 10],
        ["n_trans", "🚌 مواصلات الشغل", 7.5],
        ["n_other", "📦 أساسيات تانية (صحة، تعليم…)", 0],
      ],
    },
    want: {
      t: "🎉 خروجات",
      c: "#d9a441",
      s: [
        ["w_out", "🍔 أوردرات وخروجات", 50],
        ["w_ride", "🚗 أوبر ومواصلات", 2500 / 120],
        ["w_shop", "🛍️ تسوق", 2500 / 120],
        ["w_sub", "🎬 اشتراكات", 1000 / 120],
        ["w_other", "🧾 تاني", 0],
      ],
    },
    save: {
      t: "💰 تحويش",
      c: "var(--ok)",
      s: [
        ["s_emg", "🛟 صندوق طوارئ", 37.5],
        ["s_goal", "✈️ سفر أو هدف قريب", 18.75],
        ["s_inv", "📈 استثمار", 43.75],
      ],
    },
  };
  const RULE_DEF = {
    "أكل وسوبر ماركت": "n_food",
    "البيت والفواتير": "n_house",
    مواصلات: "n_trans",
    صحة: "n_other",
    تعليم: "n_other",
    "اتصالات ونت": "n_bills",
    ترفيه: "w_out",
    ملابس: "w_shop",
    هدايا: "w_shop",
    أخرى: "w_other",
  };
  function Rule503020({ doc, set, docKey, mItems, inc, m }) {
    const { get } = useData();
    const rule = doc.rule || {};
    const P = rule.p || [50, 30, 20];
    const map = rule.map || {};
    const [sh, setSh] = useState(null);
    const [f, setF] = useState({});
    const [op, setOp] = useState({});
    const [ex, setEx] = useState("");
    const savLog = get("savings", { log: [] }).log || [];
    const base =
      Number(rule.base) > 0
        ? Number(rule.base)
        : inc > 0
        ? inc
        : Number(get("profile", {}).salary) || 0;
    const imap = rule.imap || {};
    const subOf = (i) =>
      imap[i.id] ||
      map[i.cat] ||
      (i.sec === "fix" || FIXED_NAMES.has(i.cat)
        ? i.cat === "الإنترنت"
          ? "n_bills"
          : "n_house"
        : i.sec === "car"
        ? "n_trans"
        : RULE_DEF[i.cat] ||
          (RCPT_CATS.some((c) => c[1] === i.cat) ? "n_food" : "w_other"));
    const list = mItems.filter(
      (i) =>
        i.type !== "inc" &&
        !i.ext &&
        i.sec !== "ride" &&
        !String(i.id).startsWith("auto_carry")
    );
    const sp = {},
      cb = {},
      ib = {};
    list.forEach((i) => {
      const k = subOf(i);
      (ib[k] = ib[k] || []).push(i);
      sp[k] = (sp[k] || 0) + i.amount;
      cb[k] = cb[k] || {};
      cb[k][i.cat] = (cb[k][i.cat] || 0) + i.amount;
    });
    const savedNow = sumBy(
      savLog.filter((x) => x.type === "in" && monthOf(x.date) === m)
    );
    const patch = (p) =>
      set(docKey, (d) => ({
        ...(d || { items: [], budget: 0 }),
        rule: { ...((d && d.rule) || {}), ...p },
      }));
    const allSubs = []
      .concat(RULE_SUBS.need.s, RULE_SUBS.want.s)
      .map((s) => [s[0], s[1]]);
    const cats = Array.from(new Set(list.map((i) => i.cat)));
    const saveCfg = () => {
      const a = num(f.a),
        b = num(f.b),
        c = num(f.c);
      if (![a, b, c].every((x) => x >= 0) || Math.round(a + b + c) !== 100)
        return alert("النسب لازم مجموعها 100.");
      const bs = num(f.base);
      patch({ base: bs > 0 ? bs : 0, p: [a, b, c] });
      setSh(null);
    };
    const block = (k, ix) => {
      const B = RULE_SUBS[k],
        t = (base * P[ix]) / 100;
      const used = k === "save" ? savedNow : sumBy(B.s, (s) => sp[s[0]] || 0);
      const pct = t > 0 ? (used / t) * 100 : 0,
        bad = k === "save" ? false : used > t;
      const st =
        k === "save"
          ? used >= t
            ? "✓ حققت الهدف"
            : "ناقص " + fmt(t - used, 0)
          : bad
          ? "عدّيت بـ " + fmt(used - t, 0)
          : "فاضل " + fmt(t - used, 0);
      const col = bad
        ? "var(--danger)"
        : k !== "save" && pct >= 80
        ? "var(--warn)"
        : B.c;
      return h(
        "div",
        { key: k, style: { marginBottom: 12 } },
        h(
          "div",
          {
            onClick: () => setOp((o) => ({ ...o, [k]: !o[k] })),
            style: { cursor: "pointer" },
          },
          h(
            "div",
            {
              style: {
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 5,
              },
            },
            h(
              "span",
              { style: { fontWeight: 900, fontSize: 13 } },
              B.t + " " + P[ix] + "% " + (op[k] ? "▲" : "▼")
            ),
            h(
              "span",
              { style: { fontSize: 11, fontWeight: 800, color: col } },
              st
            )
          ),
          h(Bar, { pct, color: col }),
          h(
            "div",
            {
              style: {
                display: "flex",
                justifyContent: "space-between",
                fontSize: 12,
                color: "var(--muted)",
                marginTop: 4,
              },
            },
            h("span", null, k === "save" ? "اتحوّش الشهر ده" : "اتصرف"),
            h("span", null, fmt(used, 0) + " من " + fmt(t, 0))
          )
        ),
        op[k] &&
          h(
            "div",
            {
              style: {
                marginTop: 8,
                paddingRight: 8,
                borderRight: "3px solid " + B.c,
              },
            },
            B.s.map(([sk, sl, share]) => {
              const st2 = (t * share) / 100,
                u2 = k === "save" ? 0 : sp[sk] || 0;
              if (k !== "save" && !share && !u2) return null;
              return h(
                "div",
                { key: sk, style: { marginBottom: 8 } },
                h(
                  "div",
                  {
                    onClick: () => k !== "save" && setEx(ex === sk ? "" : sk),
                    style: {
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      marginBottom: 3,
                      cursor: k !== "save" ? "pointer" : "default",
                    },
                  },
                  h(
                    "span",
                    null,
                    sl +
                      (k !== "save" && ib[sk] ? (ex === sk ? " ▲" : " ▼") : "")
                  ),
                  h(
                    "span",
                    {
                      style: {
                        color:
                          u2 > st2 && share ? "var(--danger)" : "var(--muted)",
                      },
                    },
                    k === "save"
                      ? "المقترح " + fmt(st2, 0)
                      : fmt(u2, 0) + (share ? " / " + fmt(st2, 0) : "")
                  )
                ),
                k !== "save" &&
                  cb[sk] &&
                  h(
                    "div",
                    {
                      style: {
                        fontSize: 11,
                        color: "var(--muted)",
                        marginBottom: 4,
                        lineHeight: 1.6,
                      },
                    },
                    Object.entries(cb[sk])
                      .sort((a, b) => b[1] - a[1])
                      .map(([c, v]) => c + " " + fmt(v, 0))
                      .join(" · ")
                  ),
                k !== "save" &&
                  ex === sk &&
                  ib[sk] &&
                  h(
                    "div",
                    {
                      style: {
                        background: "var(--bg2, rgba(0,0,0,.04))",
                        borderRadius: 10,
                        padding: 8,
                        marginBottom: 6,
                      },
                    },
                    ib[sk]
                      .slice()
                      .sort((a, b) => b.amount - a.amount)
                      .map((it) =>
                        h(
                          "div",
                          {
                            key: it.id,
                            style: {
                              padding: "6px 0",
                              borderBottom: "1px solid var(--line)",
                            },
                          },
                          h(
                            "div",
                            {
                              style: {
                                display: "flex",
                                justifyContent: "space-between",
                                fontSize: 12,
                                fontWeight: 800,
                              },
                            },
                            h("span", null, (it.ic || "") + " " + it.cat),
                            h("span", null, fmt(it.amount, 0))
                          ),
                          h(
                            "div",
                            {
                              style: {
                                fontSize: 10,
                                color: "var(--muted)",
                                margin: "2px 0 4px",
                              },
                            },
                            [it.date, it.note].filter(Boolean).join(" · ")
                          ),
                          h(
                            "select",
                            {
                              value: sk,
                              style: { fontSize: 11 },
                              onChange: (e) =>
                                patch({
                                  imap: { ...imap, [it.id]: e.target.value },
                                }),
                            },
                            allSubs.map(([k2, l2]) =>
                              h("option", { key: k2, value: k2 }, l2)
                            )
                          )
                        )
                      )
                  ),
                k !== "save" &&
                  share > 0 &&
                  h(Bar, {
                    pct: st2 > 0 ? (u2 / st2) * 100 : 0,
                    color: u2 > st2 ? "var(--danger)" : B.c,
                  })
              );
            }),
            k === "save" &&
              h(
                "div",
                {
                  style: {
                    fontSize: 11,
                    color: "var(--muted)",
                    marginTop: 4,
                    lineHeight: 1.7,
                  },
                },
                savLog.filter((x) => x.type === "in" && monthOf(x.date) === m)
                  .length
                  ? savLog
                      .filter((x) => x.type === "in" && monthOf(x.date) === m)
                      .map(
                        (x) =>
                          (x.note || x.name || "تحويش") +
                          " " +
                          fmt(x.amount, 0) +
                          " (" +
                          x.date +
                          ")"
                      )
                      .join(" · ")
                  : "الرقم ده من تاب التحويش (عمليات «دخول» الشهر ده) — لسه مفيش."
              )
          )
      );
    };
    return h(
      "div",
      { className: "card", style: { marginBottom: 10 } },
      h(
        "div",
        {
          style: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 4,
          },
        },
        h(
          "span",
          { style: { fontWeight: 900, fontSize: 14 } },
          "⚖️ قسّم مرتبك " + P.join(" / ")
        ),
        h(
          "div",
          { style: { display: "flex", gap: 6 } },
          h("button", { className: "chip", onClick: () => setSh("map") }, "🔗"),
          h(
            "button",
            {
              className: "chip",
              onClick: () => {
                setF({
                  base: rule.base ? String(rule.base) : "",
                  a: String(P[0]),
                  b: String(P[1]),
                  c: String(P[2]),
                });
                setSh("cfg");
              },
            },
            "⚙️"
          )
        )
      ),
      h(
        "div",
        {
          style: {
            fontSize: 12,
            color: "var(--muted)",
            marginBottom: 12,
            lineHeight: 1.7,
          },
        },
        base > 0
          ? "الأساس: " +
              fmt(base, 0) +
              " ج — دوس على أي نسبة وبعدها على أي بند تشوف الحركات اللي اتحسبت فيه وتنقلها لبند تاني."
          : "سجّل المرتب كدخل أو حدّد الأساس من ⚙️ عشان التقسيم يشتغل."
      ),
      base > 0 &&
        [
          ["need", 0],
          ["want", 1],
          ["save", 2],
        ].map(([k, ix]) => block(k, ix)),
      sh === "cfg" &&
        h(
          Sheet,
          { title: "تقسيم المرتب", onClose: () => setSh(null) },
          h(
            Field,
            {
              label: "المرتب الأساسي (اختياري)",
              hint: "لو سبته فاضي بياخد دخل الشهر المسجّل.",
            },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: f.base || "",
              onChange: (e) => setF((x) => ({ ...x, base: e.target.value })),
            })
          ),
          [
            ["a", "🏠 أساسيات %"],
            ["b", "🎉 خروجات %"],
            ["c", "💰 تحويش %"],
          ].map(([k, l]) =>
            h(
              Field,
              { key: k, label: l },
              h("input", {
                type: "number",
                inputMode: "decimal",
                value: f[k] || "",
                onChange: (e) => setF((x) => ({ ...x, [k]: e.target.value })),
              })
            )
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: saveCfg,
            },
            "حفظ"
          )
        ),
      sh === "map" &&
        h(
          Sheet,
          { title: "ربط الأقسام بالتقسيم", onClose: () => setSh(null) },
          h(
            "div",
            {
              style: {
                fontSize: 12,
                color: "var(--muted)",
                marginBottom: 10,
                lineHeight: 1.7,
              },
            },
            "اختار كل قسم بيروح فين في الأساسيات أو الخروجات."
          ),
          cats.length === 0 &&
            h(
              "div",
              { style: { fontSize: 13, color: "var(--muted)" } },
              "مفيش مصروفات في الشهر ده لسه."
            ),
          cats.map((c) =>
            h(
              Field,
              { key: c, label: c },
              h(
                "select",
                {
                  value: subOf({
                    cat: c,
                    sec: (list.find((i) => i.cat === c) || {}).sec,
                  }),
                  onChange: (e) =>
                    patch({ map: { ...map, [c]: e.target.value } }),
                },
                allSubs.map(([k, l]) => h("option", { key: k, value: k }, l))
              )
            )
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: () => setSh(null),
            },
            "تمام"
          )
        )
    );
  }

  // ── تفاصيل الأصناف + البحث + حسبة المشتريات ──
  const itemNorm = (s) =>
    String(s || "")
      .replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c))
      .replace(/٫/g, ".")
      .toLowerCase()
      .replace(/[ً-ٰٟـ]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه");
  const itemWords = (s) =>
    itemNorm(s)
      .split(/[^0-9a-z.ء-ي]+/)
      .filter(Boolean)
      .map((w) => {
        if (w !== "وراك" && w[0] === "و" && (w.length > 3 || w === "ورز"))
          w = w.slice(1);
        return w.length > 3 && w.startsWith("ال") ? w.slice(2) : w;
      });
  // الترتيب مهم: «كبدة فراخ» تتحسب كبدة
  const ITEM_GROUPS = [
    ["🫀 كبدة", "كبده كبد"],
    ["🍗 فراخ", "فراخ فرخه دجاج وراك اوراك صدور"],
    ["🥩 لحمة", "لحمه لحم لحوم كندوز ضاني"],
    ["🐟 سمك", "سمك اسماك جمبري تونه"],
    ["🍝 مكرونة", "مكرونه مكرونات شعريه"],
    ["🍚 رز", "رز ارز"],
    ["🥚 بيض", "بيض"],
    ["🌿 توابل وعطارة", "توابل بهارات عطاره"],
    ["🛢️ زيت وسمن", "زيت سمن سمنه"],
    ["🍬 سكر", "سكر"],
    ["🧀 ألبان وجبن", "لبن البان جبن جبنه زبادي"],
    ["🥬 خضار", "خضار خضروات طماطم بطاطس بصل"],
    ["🍎 فاكهة", "فاكهه فواكه موز تفاح برتقال"],
    ["🍞 عيش ومخبوزات", "عيش خبز مخبوزات فينو"],
    ["🫘 فول وبقوليات", "فول عدس فاصوليا لوبيا طعميه"],
    ["🍫 سناكس وحلويات", "شيبسي بسكويت شوكولاته ايس حلويات كنافه"],
    ["🥤 مشروبات", "شاي قهوه عصير بيبسي مياه"],
    ["💊 صيدلية وأدوية", "صيدليه دوا ادويه علاج"],
    ["🧼 منظفات", "منظفات صابون مسحوق"],
  ].map(([l, w]) => [l, w.split(" ").map((x) => itemWords(x)[0])]);
  const itemGroupsOf = (text) => {
    const w = itemWords(text);
    const g = ITEM_GROUPS.filter((x) => x[1].some((k) => w.includes(k))).map(
      (x) => x[0]
    );
    return g.includes("🫀 كبدة") ? ["🫀 كبدة"] : g;
  };
  // «رز 30 مكرونة 20» → بندين. لازم الاسم وبعده السعر، وأرقام الوزن (كيلو/جرام…) مش أسعار
  const ITEM_UNITS = [
    "كيلو",
    "كجم",
    "ك",
    "جرام",
    "جم",
    "لتر",
    "مل",
    "علبه",
    "كيس",
    "قطعه",
    "حبه",
  ];
  function itemParts(i) {
    const raw = itemNorm(i.note)
      .replace(/(\d)([ء-ي])/g, "$1 $2")
      .replace(/([ء-ي])(\d)/g, "$1 $2")
      .split(/[^0-9a-z.ء-ي]+/)
      .filter(Boolean);
    const parts = [];
    let name = [];
    raw.forEach((t, k) => {
      if (
        /^\d+(\.\d+)?$/.test(t) &&
        !ITEM_UNITS.includes(raw[k + 1]) &&
        !["شهر", "يوم", "سنه", "رقم"].includes(raw[k - 1])
      ) {
        const a = Number(t);
        if (name.length && a > 0)
          parts.push({ name: name.join(" "), amount: a });
        name = [];
      } else if (
        !["ج", "جنيه", "ب"].includes(t) &&
        !(t === "و" && !name.length)
      )
        name.push(t);
    });
    const sum = sumBy(parts);
    if (
      parts.length < 2 ||
      sum > i.amount + 0.5 ||
      !parts.some((p) => itemGroupsOf(p.name).length)
    )
      return [
        { name: String(i.note || "").trim() || i.cat, amount: i.amount, it: i },
      ];
    const rest = Math.round((i.amount - sum) * 100) / 100;
    return parts
      .map((p) => ({ ...p, it: i }))
      .concat(
        rest > 0
          ? [{ name: "باقي الفاتورة", amount: rest, it: i, rest: true }]
          : []
      );
  }
  // «لبن وشيبسي وبسكويت» = أكتر من حاجة في سطر واحد
  function itemSegments(text) {
    const segs = [[]];
    itemNorm(text)
      .replace(/[،,+\n]/g, " | ")
      .split(/\s+/)
      .filter(Boolean)
      .forEach((t) => {
        const known = itemGroupsOf(t).length > 0,
          joined =
            t !== "وراك" && t[0] === "و" && (t.length > 3 || t === "ورز");
        if (t === "|" || t === "و" || joined) {
          if (/^(و)?(نص|نصف|ربع|تلت)$/.test(t)) return;
          segs.push(t === "|" || t === "و" ? [] : [known ? t : t.slice(1)]);
        } else segs[segs.length - 1].push(t);
      });
    return segs.filter((x) => x.length).map((x) => x.join(" "));
  }
  function itemTotals(list) {
    const groups = {},
      mixed = [],
      other = [];
    const add = (g, p) => (groups[g] = groups[g] || []).push(p);
    list
      .filter((i) => !i.auto)
      .forEach((i) =>
        itemParts(i).forEach((p) => {
          if (p.rest) return mixed.push(p);
          const split = p.amount !== i.amount;
          const segs = itemSegments(p.name),
            found = segs.map(itemGroupsOf),
            all = Array.from(new Set([].concat(...found)));
          if (
            all.length > 1 ||
            (all.length === 1 && found.some((f) => !f.length))
          )
            return mixed.push(p);
          if (all.length === 1) return add(all[0], p);
          if (split) return other.push(p); // صنف مكتوب بسعره ومش في القايمة
          const byCat = itemGroupsOf(i.cat);
          if (byCat.length === 1 && segs.length < 2) add(byCat[0], p);
          else other.push(p);
        })
      );
    return { groups, mixed, other };
  }
  function itemSearch(list, q) {
    const words = itemWords(q);
    if (!words.length) return [];
    const g = itemGroupsOf(q);
    return list.flatMap(itemParts).filter((p) => {
      const text = p.name + " " + p.it.cat,
        tw = itemWords(text);
      return (
        words.every((w) => tw.some((t) => t.includes(w))) ||
        (words.length === 1 &&
          g.length === 1 &&
          itemGroupsOf(p.name).includes(g[0]))
      );
    });
  }
  function CatBreakdown({ list, icons, exp, m }) {
    const [open, setOpen] = useState("");
    const [sh, setSh] = useState(null);
    const [q, setQ] = useState("");
    const cats = {};
    list.forEach((i) => {
      const k = catKey(i.cat);
      const c = cats[k] || (cats[k] = { k, names: {}, v: 0, items: [] });
      c.names[i.cat] = (c.names[i.cat] || 0) + i.amount;
      c.v += i.amount;
      c.items.push(i);
    });
    const lines = (arr) =>
      h(
        "div",
        {
          style: {
            background: "var(--card2)",
            borderRadius: 10,
            padding: "2px 9px",
            marginTop: 6,
          },
        },
        arr
          .slice()
          .sort((a, b) => b.it.date.localeCompare(a.it.date))
          .map((p, n) =>
            h(
              "div",
              {
                key: n,
                style: {
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "5px 0",
                  borderTop: n ? "1px solid var(--line)" : "none",
                  fontSize: 12,
                },
              },
              h(
                "div",
                { style: { minWidth: 0, wordBreak: "break-word" } },
                p.name,
                h(
                  "div",
                  { style: { fontSize: 10, color: "var(--muted)" } },
                  p.it.date + " · " + p.it.cat
                )
              ),
              h("b", null, fmt(p.amount))
            )
          )
      );
    const asLine = (i) => ({
      name: String(i.note || "").trim() || i.cat,
      amount: i.amount,
      it: i,
    });
    const found = sh === "find" ? itemSearch(list, q) : [];
    const tot = sh === "calc" ? itemTotals(list) : null;
    const group = (label, arr) =>
      h(
        "div",
        {
          key: label,
          style: { padding: "8px 0", borderTop: "1px solid var(--line)" },
        },
        h(
          "div",
          {
            onClick: () => setOpen(open === label ? "" : label),
            style: {
              display: "flex",
              justifyContent: "space-between",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
            },
          },
          h("span", null, label + (open === label ? " ▲" : " ▼")),
          h("span", null, fmt(sumBy(arr)) + " ج")
        ),
        open === label && lines(arr)
      );
    return h(
      "div",
      { className: "card", style: { marginBottom: 10 } },
      h(
        "div",
        { style: { fontWeight: 900, fontSize: 14, marginBottom: 8 } },
        "المصروف حسب النوع"
      ),
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 10 } },
        [
          ["find", "🔍 بحث"],
          ["calc", "🧮 حسبة الأصناف"],
        ].map(([k, l]) =>
          h(
            "button",
            {
              key: k,
              className: "chip",
              style: { flex: 1, padding: 8 },
              onClick: () => {
                setOpen("");
                setQ("");
                setSh(k);
              },
            },
            l
          )
        )
      ),
      Object.values(cats)
        .sort((a, b) => b.v - a.v)
        .map((c) => {
          const name = Object.entries(c.names).sort(
              (a, b) => b[1] - a[1]
            )[0][0],
            on = !sh && open === c.k;
          return h(
            "div",
            { key: c.k, style: { marginBottom: 9 } },
            h(
              "div",
              {
                onClick: () => setOpen(on ? "" : c.k),
                style: { cursor: "pointer" },
              },
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    marginBottom: 4,
                  },
                },
                h(
                  "span",
                  null,
                  (icons[name] || catIcon(name, "exp")) +
                    " " +
                    name +
                    (on ? " ▲" : " ▼")
                ),
                h(
                  "span",
                  { style: { color: "var(--muted)" } },
                  fmt(c.v, 0) + " • " + Math.round((c.v / exp) * 100) + "%"
                )
              ),
              h(Bar, { pct: (c.v / exp) * 100 })
            ),
            on && lines(c.items.map(asLine))
          );
        }),
      sh === "find" &&
        h(
          Sheet,
          {
            title: "بحث في " + monthLabel(m),
            onClose: () => {
              setSh(null);
              setOpen("");
            },
          },
          h("input", {
            value: q,
            autoFocus: true,
            placeholder: "مثلاً: فراخ، مكرونة",
            onChange: (e) => setQ(e.target.value),
          }),
          q.trim() &&
            h(
              "div",
              { style: { fontWeight: 900, fontSize: 13, marginTop: 10 } },
              found.length
                ? "الإجمالي: " + fmt(sumBy(found)) + " ج"
                : "مفيش نتايج"
            ),
          found.length > 0 && lines(found)
        ),
      sh === "calc" &&
        h(
          Sheet,
          {
            title: "حسبة " + monthLabel(m),
            onClose: () => {
              setSh(null);
              setOpen("");
            },
          },
          Object.keys(tot.groups).length +
            tot.mixed.length +
            tot.other.length ===
            0 &&
            h(
              "div",
              { style: { fontSize: 13, color: "var(--muted)" } },
              "مفيش أصناف متسجلة."
            ),
          Object.entries(tot.groups)
            .sort((a, b) => sumBy(b[1]) - sumBy(a[1]))
            .map(([l, arr]) => group(l, arr)),
          tot.mixed.length > 0 && group("🧺 مش متقسم", tot.mixed),
          tot.other.length > 0 && group("📦 حاجات تانية", tot.other),
          h(
            "div",
            {
              style: {
                display: "flex",
                justifyContent: "space-between",
                fontSize: 14,
                fontWeight: 900,
                padding: "10px 0 0",
                borderTop: "2px solid var(--line)",
              },
            },
            h("span", null, "الإجمالي"),
            h(
              "span",
              null,
              fmt(
                sumBy(
                  Object.values(tot.groups).flat().concat(tot.mixed, tot.other)
                )
              ) + " ج"
            )
          )
        )
    );
  }
  function ExpensesModule({ docKey, who, ride }) {
    const { get, set } = useData();
    const doc = get(docKey, { items: [], budget: 0 });
    const items = doc.items || [];
    const [m, setM] = useState(monthOf(todayStr()));
    const [sheet, setSheet] = useState(null); // null | "add" | "budget"
    const [type, setType] = useState("exp");
    const [amount, setAmount] = useState("");
    const [cat, setCat] = useState(EXP_CATS[0][1]);
    const [note, setNote] = useState("");
    const [date, setDate] = useState(todayStr());
    const [bud, setBud] = useState("");
    const [toast, toastNode] = useToast();
    const [tab, setTab] = useState("exp");
    const main = docKey === "expenses";
    useNavTo(main ? "expenses" : "-", () => {
      setTab("exp");
      window.scrollTo(0, 0);
    });
    const remind = get("expRemind", {});
    const profE = get("profile", {});
    const famDoc = get("family", { items: [] });
    const famHasSal =
      !!profE.familyName && (famDoc.items || []).some((i) => i.type === "inc");
    const [payer, setPayer] = useState("me");
    const carDoc = get("car", { ind: [], entries: [] }),
      loansDoc = get("loans", { items: [] }),
      fixedDoc = get("fixed", { items: [] }),
      histDoc = get("history", null);
    const ctx = {
      main,
      ride,
      items,
      car: carDoc,
      loans: loansDoc,
      fixed: fixedDoc,
    };
    const baseItems = useMemo(
      () => items.filter((i) => monthOf(i.date) === m),
      [items, m]
    );
    const autoItems = main ? autoItemsFor(m, ctx, baseItems) : [];
    const carryMap = doc.carry || {};
    const { auto: carryAuto, val: carryVal } = carryFor(m, carryMap, ctx);
    const carryItem =
      main && carryVal !== 0
        ? [
            {
              id: "auto_carry_" + m,
              auto: true,
              type: carryVal > 0 ? "inc" : "exp",
              amount: Math.abs(carryVal),
              cat: carryVal > 0 ? "باقي الشهر اللي فات" : "عجز الشهر اللي فات",
              ic: "↪️",
              note: "مرحّل",
              date: m + "-01",
            },
          ]
        : [];
    const [fixSheet, setFixSheet] = useState(false);
    const mItems = baseItems.concat(autoItems).concat(carryItem);
    const cnt = mItems.filter((i) => !i.ext);
    const inc = cnt
      .filter((i) => i.type === "inc")
      .reduce((s, i) => s + i.amount, 0);
    const exp = cnt
      .filter((i) => i.type !== "inc")
      .reduce((s, i) => s + i.amount, 0);
    const byCat = useMemo(() => {
      const o = {};
      mItems
        .filter((i) => i.type !== "inc" && !i.ext)
        .forEach((i) => {
          o[i.cat] = (o[i.cat] || 0) + i.amount;
        });
      return Object.entries(o).sort((a, b) => b[1] - a[1]);
    }, [mItems]);
    const byDay = useMemo(() => {
      const o = {};
      mItems.forEach((i) => {
        (o[i.date] = o[i.date] || []).push(i);
      });
      return Object.entries(o).sort((a, b) => b[0].localeCompare(a[0]));
    }, [mItems]);
    const budget = Number(doc.budget) || 0;
    const icons = useMemo(() => {
      const o = {};
      items.forEach((i) => {
        if (i.ic && !o[i.cat]) o[i.cat] = i.ic;
      });
      return o;
    }, [items]);
    const extraCats = useMemo(() => {
      const base = new Set(EXP_CATS.concat(INC_CATS).map((c) => c[1]));
      const cnt = {},
        last = {};
      items.forEach((i) => {
        if (!base.has(i.cat)) {
          const k = (i.type === "inc" ? "i|" : "e|") + i.cat;
          cnt[k] = (cnt[k] || 0) + 1;
          if (!last[k] || (i.date || "") > last[k]) last[k] = i.date || "";
        }
      });
      const cut = addDaysStr(todayStr(), -45);
      const seen = new Set(
        EXP_CATS.map((c) => "e|" + catKey(c[1])).concat(
          INC_CATS.map((c) => "i|" + catKey(c[1]))
        )
      );
      return Object.entries(cnt)
        .sort(
          (x, y) => (last[y[0]] >= cut) - (last[x[0]] >= cut) || y[1] - x[1]
        )
        .filter(([k]) => {
          const u = k.slice(0, 2) + catKey(k.slice(2));
          if (seen.has(u)) return false;
          seen.add(u);
          return true;
        })
        .slice(0, 60)
        .map(([k]) => [k.slice(0, 1) === "i" ? "inc" : "exp", k.slice(2)]);
    }, [items]);
    const addCat = () => {
      const n = (window.prompt("اسم التصنيف الجديد؟") || "")
        .trim()
        .slice(0, 30);
      if (!n) return;
      const all = (type === "inc" ? INC_CATS : EXP_CATS)
        .map((c) => c[1])
        .concat(
          extraCats.filter((x) => x[0] === type).map((x) => x[1]),
          items.filter((i) => i.type === type).map((i) => i.cat)
        );
      const dup = sameCat(n, all);
      if (dup) {
        alert("الصنف ده موجود قبل كده باسم «" + dup + "»، واخترتهولك.");
        return setCat(
          sameCat(
            n,
            (type === "inc" ? INC_CATS : EXP_CATS)
              .map((c) => c[1])
              .concat(extraCats.filter((x) => x[0] === type).map((x) => x[1]))
          ) || dup
        );
      }
      setCat(n);
    };
    const openAdd = (t) => {
      setPayer("me");
      setType(t);
      setAmount("");
      setNote("");
      setDate(todayStr());
      setCat((t === "inc" ? INC_CATS : EXP_CATS)[0][1]);
      setSheet("add");
    };
    const save = () => {
      const a = num(amount);
      if (!(a > 0)) return toast("اكتب مبلغ صحيح.");
      const pay = main && type === "exp" ? payer : "me";
      const nid = uid8();
      set(docKey, (d) => ({
        ...(d || { budget: 0 }),
        items: [
          {
            id: nid,
            type,
            amount: a,
            cat,
            note: note.trim(),
            date,
            ...(pay === "save"
              ? { ext: "tahwish" }
              : pay === "fam"
              ? { ext: "fam" }
              : {}),
            ...(icons[cat] ? { ic: icons[cat] } : {}),
          },
          ...((d && d.items) || []),
        ],
      }));
      if (pay === "fam")
        set("family", (d) => ({
          ...(d || { budget: 0 }),
          items: [
            {
              id: "lk_" + nid,
              type: "exp",
              amount: a,
              cat,
              note: note.trim(),
              date,
              link: nid,
            },
            ...((d && d.items) || []),
          ],
        }));
      if (pay === "save")
        set("savings", (d) => ({
          log: [],
          needs: [],
          ...(d || {}),
          log: [
            {
              id: "lk_" + nid,
              date,
              amount: a,
              type: "out",
              note: cat + (note.trim() ? " - " + note.trim() : ""),
              src: nid,
            },
            ...((d || {}).log || []),
          ],
        }));
      setSheet(null);
      setM(monthOf(date));
      toast("اتسجّل ✓");
    };
    const del = (id) => {
      if (String(id).startsWith("auto_"))
        return toast("دي عملية تلقائية، بتتعدّل من مصدرها.");
      if (confirmDo("تمسح العملية دي؟")) {
        const it = items.find((i) => i.id === id) || {};
        set(docKey, (d) => ({
          ...d,
          items: d.items.filter((i) => i.id !== id),
        }));
        if (main && it.ext === "fam")
          set("family", (d) => ({
            ...(d || {}),
            items: ((d && d.items) || []).filter((i) => i.link !== id),
          }));
        if (main && it.ext === "tahwish")
          set("savings", (d) => ({
            ...(d || {}),
            log: ((d || {}).log || []).filter((x) => x.src !== id),
          }));
      }
    };
    const saveBudget = () => {
      const b = num(bud);
      set(docKey, (d) => ({ ...(d || { items: [] }), budget: b > 0 ? b : 0 }));
      setSheet(null);
    };
    const left = inc - exp;
    const cbs = doc.catBudgets || {};
    const [cbCat, setCbCat] = useState("");
    const [cbVal, setCbVal] = useState("");
    const spentBy = useMemo(() => {
      const o = {};
      byCat.forEach(([c, v]) => {
        o[c] = v;
      });
      return o;
    }, [byCat]);
    const cbNames = useMemo(() => {
      const o = [];
      const ad = (n) => {
        if (n && !o.includes(n)) o.push(n);
      };
      EXP_CATS.forEach((c) => ad(c[1]));
      RCPT_CATS.forEach((c) => ad(c[1]));
      items.forEach((i) => {
        if (i.type !== "inc") ad(i.cat);
      });
      Object.keys(cbs).forEach(ad);
      return o.slice(0, 80);
    }, [items, doc.catBudgets]);
    const openCb = (c) => {
      setCbCat(c || "");
      setCbVal(c && cbs[c] ? String(cbs[c]) : "");
      setSheet("cbud");
    };
    const saveCb = () => {
      const v = num(cbVal),
        c = String(cbCat).trim();
      if (!c) return toast("اختار القسم الأول.");
      if (!(v > 0)) return toast("اكتب الحد الشهري.");
      set(docKey, (d) => ({
        ...(d || { items: [], budget: 0 }),
        catBudgets: { ...((d && d.catBudgets) || {}), [c]: v },
      }));
      setSheet(null);
      toast("اتحفظت ✓");
    };
    const delCb = (c) => {
      set(docKey, (d) => {
        const nb = { ...((d && d.catBudgets) || {}) };
        delete nb[c];
        return { ...(d || {}), catBudgets: nb };
      });
      setSheet(null);
    };
    const tabsBar =
      main &&
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 12 } },
        [
          ["exp", "💳 المصروفات"],
          ["loans", "🏦 القروض"],
          ["sav", "💰 التحويش"],
        ].map(([k, l]) =>
          h(
            "button",
            {
              key: k,
              className: "chip" + (tab === k ? " on" : ""),
              style: { flex: 1, padding: 9 },
              onClick: () => setTab(k),
            },
            l
          )
        )
      );
    if (main && tab === "loans")
      return h("div", { className: "fade" }, tabsBar, h(LoansTab));
    if (main && tab === "sav")
      return h(
        "div",
        { className: "fade" },
        tabsBar,
        h(SavingsTab, { docKey: "savings" })
      );
    return h(
      "div",
      { className: "fade" },
      tabsBar,
      h(MonthNav, { m, setM }),
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 10 } },
        h(Stat, { label: "دخل", value: fmt(inc, 0), color: "var(--ok)" }),
        h(Stat, { label: "مصروف", value: fmt(exp, 0), color: "var(--danger)" }),
        h(Stat, {
          label: "الصافي",
          value: fmt(left, 0),
          color: left >= 0 ? "var(--text)" : "var(--danger)",
        })
      ),
      h(
        "div",
        { className: "card", style: { marginBottom: 10 } },
        budget > 0
          ? h(
              "div",
              null,
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    fontWeight: 800,
                    marginBottom: 8,
                  },
                },
                h("span", null, "ميزانية الشهر"),
                h(
                  "span",
                  {
                    style: {
                      color: exp > budget ? "var(--danger)" : "var(--muted)",
                    },
                  },
                  fmt(exp, 0) + " / " + fmt(budget, 0)
                )
              ),
              h(Bar, {
                pct: (exp / budget) * 100,
                color:
                  exp > budget
                    ? "var(--danger)"
                    : exp > budget * 0.8
                    ? "var(--warn)"
                    : null,
              }),
              h(
                "div",
                {
                  style: { fontSize: 12, color: "var(--muted)", marginTop: 8 },
                },
                exp > budget
                  ? "تعدّيت الميزانية بـ " + fmt(exp - budget, 0)
                  : "فاضل " + fmt(budget - exp, 0) + " من الميزانية"
              )
            )
          : h(
              "div",
              { style: { fontSize: 13, color: "var(--muted)" } },
              "لسه ماحدّدتش ميزانية للشهر."
            ),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { width: "100%", marginTop: 10, padding: "9px" },
            onClick: () => {
              setBud(budget ? String(budget) : "");
              setSheet("budget");
            },
          },
          budget ? "تعديل الميزانية" : "حدّد ميزانية"
        )
      ),
      main &&
        h(
          "div",
          {
            className: "card",
            style: { marginBottom: 10, padding: "9px 14px" },
          },
          h(
            "label",
            {
              style: {
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
                fontWeight: 800,
              },
            },
            h("input", {
              type: "checkbox",
              checked: !remind.off,
              style: { width: 18, height: 18 },
              onChange: async () => {
                const on = !!remind.off,
                  cfg = { ...remind, off: !on };
                set("expRemind", cfg);
                const ok = await expSchedule(
                  cfg,
                  items.some((i) => i.type !== "inc" && i.date === todayStr())
                );
                if (on)
                  toast(
                    ok
                      ? "التذكير اتفعّل ✓"
                      : window.Capacitor
                      ? "فعّل إذن الإشعارات للتطبيق من إعدادات الموبايل"
                      : "الإشعارات شغالة في تطبيق الأندرويد بس."
                  );
              },
            }),
            "🔔 فكّرني أسجّل مصروفي"
          ),
          !remind.off &&
            h(
              "div",
              {
                style: {
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  marginTop: 8,
                },
              },
              [
                ["am", "☀️", "09:00"],
                ["mid", "🕒", "15:00"],
                ["pm", "🌙", remind.time || "21:00"],
              ].map(([k, ic, def]) =>
                h(
                  "label",
                  {
                    key: k,
                    style: {
                      flex: "1 1 120px",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                      minWidth: 0,
                    },
                  },
                  ic,
                  h("input", {
                    type: "time",
                    value: remind[k] || def,
                    onChange: (e) =>
                      set("expRemind", {
                        ...remind,
                        [k]: e.target.value || def,
                      }),
                    style: {
                      flex: 1,
                      minWidth: 0,
                      padding: "5px 8px",
                      fontSize: 13,
                    },
                  })
                )
              )
            )
        ),
      main &&
        h(CarryRow, {
          set,
          docKey,
          m,
          val: carryVal,
          auto: carryAuto,
          cfg: carryMap[m],
        }),
      main &&
        h(Rule503020, {
          doc,
          set,
          docKey,
          mItems,
          inc: inc - (carryVal > 0 ? carryVal : 0),
          m,
        }),
      h(
        "div",
        { className: "card", style: { marginBottom: 10 } },
        h(
          "div",
          { style: { fontWeight: 900, fontSize: 14, marginBottom: 10 } },
          "🎯 ميزانيات الأقسام"
        ),
        Object.keys(cbs).length === 0
          ? h(
              "div",
              {
                style: { fontSize: 13, color: "var(--muted)", marginBottom: 8 },
              },
              "حدّد حد شهري لكل قسم (أكل، بيت، أقساط، ترفيه…) وتابع المتبقي منه."
            )
          : Object.entries(cbs).map(([c, lim]) => {
              const sp = spentBy[c] || 0,
                pct = lim > 0 ? (sp / lim) * 100 : 0;
              const st =
                pct > 100
                  ? ["عدّيت الحد", "var(--danger)"]
                  : pct >= 80
                  ? ["قربت من الحد", "var(--warn)"]
                  : ["أقل من الحد", "var(--ok)"];
              const ic =
                icons[c] ||
                (RCPT_CATS.find((x) => x[1] === c) || [])[0] ||
                catIcon(c, "exp");
              return h(
                "div",
                {
                  key: c,
                  onClick: () => openCb(c),
                  style: { marginBottom: 12, cursor: "pointer" },
                },
                h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 5,
                    },
                  },
                  h(
                    "span",
                    { style: { fontWeight: 800, fontSize: 13 } },
                    ic + " " + c
                  ),
                  h(
                    "span",
                    {
                      style: {
                        fontSize: 11,
                        fontWeight: 800,
                        padding: "2px 9px",
                        borderRadius: 99,
                        border: "1px solid " + st[1],
                        color: st[1],
                      },
                    },
                    st[0]
                  )
                ),
                h(Bar, {
                  pct,
                  color:
                    pct > 100
                      ? "var(--danger)"
                      : pct >= 80
                      ? "var(--warn)"
                      : null,
                }),
                h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      color: "var(--muted)",
                      marginTop: 5,
                    },
                  },
                  h(
                    "span",
                    null,
                    sp > lim
                      ? "زيادة " + fmt(sp - lim, 0)
                      : "المتبقي " + fmt(lim - sp, 0)
                  ),
                  h("span", null, fmt(sp, 0) + " من " + fmt(lim, 0))
                )
              );
            }),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { width: "100%", marginTop: 2, padding: "9px" },
            onClick: () => openCb(""),
          },
          "+ حدّد ميزانية قسم"
        )
      ),
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 10 } },
        h(
          "button",
          {
            className: "btn btn-primary",
            style: { flex: 1 },
            onClick: () => openAdd("exp"),
          },
          "− مصروف"
        ),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { flex: 1 },
            onClick: () => openAdd("inc"),
          },
          "+ دخل"
        )
      ),
      h(ReceiptScan, {
        docKey,
        icons,
        onSaved: (dt, n) => {
          setM(monthOf(dt));
          toast("اتسجّل " + n + " بند من الفاتورة ✓");
        },
      }),
      byCat.length > 0 &&
        h(CatBreakdown, {
          key: "cb" + m,
          list: mItems.filter((i) => i.type !== "inc" && !i.ext),
          icons,
          exp,
          m,
        }),
      (() => {
        const fixedCats = new Set(
          (fixedDoc.items || []).flatMap((f) =>
            [f.cat].concat((f.past || []).map((p) => p.cat))
          )
        );
        const secOf = (i) =>
          i.sec ||
          (i.type === "inc"
            ? "sal"
            : FIXED_NAMES.has(i.cat) || fixedCats.has(i.cat)
            ? "fix"
            : "gen");
        const row = (i, idx) =>
          h(
            "div",
            {
              key: i.id,
              style: {
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                padding: "10px 0",
                borderTop: idx ? "1px solid var(--line)" : "none",
              },
            },
            h(
              "span",
              { style: { fontSize: 20, marginTop: 2 } },
              catIcon(i.cat, i.type, i.ic || icons[i.cat])
            ),
            h(
              "div",
              { style: { flex: 1, minWidth: 0 } },
              h(
                "div",
                {
                  style: {
                    fontWeight: 800,
                    fontSize: 13,
                    wordBreak: "break-word",
                  },
                },
                i.cat
              ),
              h(
                "div",
                {
                  style: {
                    fontSize: 12,
                    color: "var(--muted)",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    lineHeight: 1.7,
                  },
                },
                i.date.slice(5).replace("-", "/") +
                  (i.ext || i.note ? " · " : "") +
                  (i.ext === "tahwish"
                    ? "💰 من التحويش · "
                    : i.ext === "doha"
                    ? "👩 من مرتب ضحي · "
                    : i.ext === "fam"
                    ? "👥 من مرتب " + (profE.familyName || "الشريك") + " · "
                    : "") +
                  (i.note || "")
              )
            ),
            h(
              "div",
              {
                style: {
                  fontWeight: 900,
                  color: i.type === "inc" ? "var(--ok)" : "var(--text)",
                  opacity: i.ext ? 0.45 : 1,
                  marginTop: 2,
                },
              },
              (i.type === "inc" ? "+" : "−") + fmt(i.amount)
            ),
            i.auto
              ? h(
                  "span",
                  {
                    title: "تلقائي",
                    style: { fontSize: 13, padding: 4, opacity: 0.6 },
                  },
                  "⚡"
                )
              : h(
                  "button",
                  {
                    onClick: () => del(i.id),
                    "aria-label": "مسح",
                    style: {
                      background: "none",
                      border: "none",
                      color: "var(--muted)",
                      cursor: "pointer",
                      fontSize: 16,
                      padding: 4,
                    },
                  },
                  "✕"
                )
          );
        const sorted = mItems
          .slice()
          .sort((a, b) => b.date.localeCompare(a.date));
        const SECS = main
          ? [
              ["sal", "💼 المرتب والدخل", true],
              ["fix", "📌 الالتزامات (قروض وثوابت)", true],
              ["ride", "🚕 النقل الذكي", !!ride],
              ["car", "🚗 العربية (صيانة ومصروفات)", true],
              ["gen", "🛒 المصروفات", true],
            ]
          : [
              ["sal", "💼 الدخل", true],
              ["gen", "🧾 المصروفات", true],
            ];
        if (mItems.length === 0 && !main)
          return h(Empty, {
            icon: "💳",
            text: "مفيش عمليات في الشهر ده لسه.\nدوس على «مصروف» وابدأ.",
          });
        return SECS.filter(([k, , show]) => show).map(([k, title]) => {
          const list = sorted.filter(
            (i) => (main ? secOf(i) : i.type === "inc" ? "sal" : "gen") === k
          );
          const t = totalsOf(list),
            net = t.inc - t.exp;
          const badge =
            list.length === 0
              ? "—"
              : k === "sal"
              ? "+" + fmt(t.inc, 0)
              : k === "ride"
              ? (net >= 0 ? "+" : "−") + fmt(Math.abs(net), 0)
              : "−" + fmt(t.exp, 0);
          return h(
            Fold,
            { key: k + m, title, badge, open0: k === "gen" || !main },
            list.length === 0
              ? h(
                  "div",
                  {
                    style: {
                      fontSize: 12,
                      color: "var(--muted)",
                      textAlign: "center",
                      padding: 12,
                    },
                  },
                  "مفيش حاجة هنا الشهر ده"
                )
              : h("div", null, list.map(row)),
            k === "fix" &&
              h(
                "button",
                {
                  className: "btn btn-ghost",
                  style: { width: "100%", marginTop: 8, fontSize: 13 },
                  onClick: () => setFixSheet(true),
                },
                "⚙️ إدارة الالتزامات الثابتة"
              )
          );
        });
      })(),
      main && h(MonthsSummary, { ctx, history: histDoc, carry: carryMap }),
      fixSheet && h(FixedSheet, { onClose: () => setFixSheet(false) }),
      sheet === "add" &&
        h(
          Sheet,
          {
            title: type === "inc" ? "إضافة دخل" : "إضافة مصروف",
            onClose: () => setSheet(null),
          },
          h(
            "div",
            { style: { display: "flex", gap: 8, marginBottom: 12 } },
            [
              ["exp", "مصروف"],
              ["inc", "دخل"],
            ].map(([k, l]) =>
              h(
                "button",
                {
                  key: k,
                  className: "chip" + (type === k ? " on" : ""),
                  style: { flex: 1, padding: 9 },
                  onClick: () => {
                    setType(k);
                    setCat((k === "inc" ? INC_CATS : EXP_CATS)[0][1]);
                  },
                },
                l
              )
            )
          ),
          h(
            Field,
            { label: "المبلغ" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: amount,
              onChange: (e) => setAmount(e.target.value),
              placeholder: "0",
              autoFocus: true,
              style: { fontSize: 22, fontWeight: 900 },
            })
          ),
          h(
            Field,
            { label: "النوع" },
            h(
              "div",
              { style: { display: "flex", flexWrap: "wrap", gap: 7 } },
              (type === "inc" ? INC_CATS : EXP_CATS)
                .concat(
                  extraCats
                    .filter((x) => x[0] === type)
                    .map((x) => [icons[x[1]] || "🧾", x[1]])
                )
                .concat(
                  cat &&
                    ![...EXP_CATS, ...INC_CATS].some((c) => c[1] === cat) &&
                    !extraCats.some((x) => x[1] === cat)
                    ? [["🧾", cat]]
                    : []
                )
                .map(([ic, n]) =>
                  h(
                    "button",
                    {
                      key: n,
                      type: "button",
                      className: "chip" + (cat === n ? " on" : ""),
                      onClick: () => setCat(n),
                    },
                    ic + " " + n
                  )
                )
                .concat([
                  h(
                    "button",
                    {
                      key: "__new",
                      type: "button",
                      className: "chip",
                      onClick: addCat,
                    },
                    "➕ تصنيف جديد"
                  ),
                ])
            )
          ),
          main &&
            type === "exp" &&
            h(
              Field,
              {
                label: "هيتخصم من إيه؟",
                hint:
                  payer === "me"
                    ? null
                    : payer === "fam"
                    ? "هيتسجّل في ميزانية " +
                      (profE.familyName || "الشريك") +
                      " وما يتحسبش من مرتبك."
                    : "هيتسجّل كسحب من التحويش وما يتحسبش من مرتبك.",
              },
              h(
                "div",
                { style: { display: "flex", gap: 7 } },
                [["me", "👤 مرتبي"]]
                  .concat(
                    famHasSal ? [["fam", "👥 مرتب " + profE.familyName]] : []
                  )
                  .concat([["save", "💰 التحويش"]])
                  .map(([k, l]) =>
                    h(
                      "button",
                      {
                        key: k,
                        type: "button",
                        className: "chip" + (payer === k ? " on" : ""),
                        style: { flex: 1, padding: 9 },
                        onClick: () => setPayer(k),
                      },
                      l
                    )
                  )
              )
            ),
          h(
            Field,
            { label: "ملاحظة (اختياري)" },
            h("input", {
              value: note,
              onChange: (e) => setNote(e.target.value),
              maxLength: 200,
              placeholder: type === "exp" ? "مثلاً: رز 30 مكرونة 20" : "",
            })
          ),
          h(
            Field,
            { label: "التاريخ" },
            h("input", {
              type: "date",
              value: date,
              onChange: (e) => setDate(e.target.value),
              max: "2100-01-01",
            })
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: save,
            },
            "حفظ"
          )
        ),
      sheet === "cbud" &&
        h(
          Sheet,
          { title: "ميزانية قسم", onClose: () => setSheet(null) },
          h(
            Field,
            { label: "القسم" },
            h(
              "select",
              {
                value: cbCat,
                onChange: (e) => {
                  const c = e.target.value;
                  setCbCat(c);
                  setCbVal(cbs[c] ? String(cbs[c]) : cbVal);
                },
              },
              [h("option", { key: "_", value: "" }, "اختار القسم…")].concat(
                (cbNames.includes(cbCat) || !cbCat
                  ? cbNames
                  : cbNames.concat([cbCat])
                ).map((n) => h("option", { key: n, value: n }, n))
              )
            )
          ),
          h(
            "button",
            {
              className: "btn btn-ghost",
              style: { width: "100%", marginBottom: 10, padding: "8px" },
              onClick: () => {
                const n = (window.prompt("اسم القسم الجديد؟") || "")
                  .trim()
                  .slice(0, 30);
                if (n) setCbCat(n);
              },
            },
            "+ قسم جديد"
          ),
          h(
            Field,
            { label: "الحد الشهري للقسم" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: cbVal,
              onChange: (e) => setCbVal(e.target.value),
            })
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: saveCb,
            },
            "حفظ"
          ),
          cbs[cbCat] &&
            h(
              "button",
              {
                className: "btn btn-danger",
                style: { width: "100%", marginTop: 8 },
                onClick: () => delCb(cbCat),
              },
              "🗑 مسح ميزانية القسم"
            )
        ),
      sheet === "budget" &&
        h(
          Sheet,
          { title: "ميزانية الشهر", onClose: () => setSheet(null) },
          h(
            Field,
            {
              label: "الحد الأقصى للمصروف شهريًا",
              hint: "هتشوف شريط تقدّم وتنبيه لما تقرّب منها.",
            },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: bud,
              onChange: (e) => setBud(e.target.value),
              autoFocus: true,
            })
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: saveBudget,
            },
            "حفظ"
          )
        ),
      toastNode
    );
  }

  // ══════════════════════════════════════════════════════════════
  // الأهداف المالية
  // ══════════════════════════════════════════════════════════════
  const GOAL_ICONS = [
    "🎯",
    "🚗",
    "🏠",
    "✈️",
    "💍",
    "🎓",
    "💻",
    "📱",
    "🛟",
    "🕋",
  ];
  function GoalsModule() {
    const { get, set } = useData();
    const doc = get("goals", { goals: [] });
    const goals = doc.goals || [];
    const [sheet, setSheet] = useState(null); // "new" | {add: id}
    const [title, setTitle] = useState("");
    const [target, setTarget] = useState("");
    const [icon, setIcon] = useState("🎯");
    const [deadline, setDeadline] = useState("");
    const [amt, setAmt] = useState("");
    const [toast, toastNode] = useToast();
    const update = (fn) =>
      set("goals", (d) => ({ ...(d || {}), goals: fn((d && d.goals) || []) }));
    const create = () => {
      const t = num(target);
      if (!title.trim() || !(t > 0))
        return toast("اكتب اسم الهدف والمبلغ المطلوب.");
      update((g) => [
        {
          id: uid8(),
          title: title.trim(),
          icon,
          target: t,
          saved: 0,
          deadline: deadline || "",
          log: [],
          created: todayStr(),
        },
        ...g,
      ]);
      setSheet(null);
    };
    const addAmt = (id) => {
      const a = num(amt);
      if (!isFinite(a) || a === 0) return toast("اكتب مبلغ.");
      update((g) =>
        g.map((x) =>
          x.id === id
            ? {
                ...x,
                saved: Math.max(0, x.saved + a),
                log: [
                  { id: uid8(), date: todayStr(), amount: a },
                  ...x.log,
                ].slice(0, 200),
              }
            : x
        )
      );
      setSheet(null);
      setAmt("");
      toast(a > 0 ? "اتحوّش ✓" : "اتسحب ✓");
    };
    const del = (id) => {
      if (confirmDo("تمسح الهدف ده؟"))
        update((g) => g.filter((x) => x.id !== id));
    };
    const monthsLeft = (dl) => {
      if (!dl) return null;
      const d = new Date(dl + "T00:00:00");
      const n = new Date();
      const mo =
        (d.getFullYear() - n.getFullYear()) * 12 + d.getMonth() - n.getMonth();
      return mo;
    };
    const addTarget =
      sheet && sheet.add ? goals.find((g) => g.id === sheet.add) : null;
    return h(
      "div",
      { className: "fade" },
      h(
        "button",
        {
          className: "btn btn-primary",
          style: { width: "100%", marginBottom: 14 },
          onClick: () => {
            setTitle("");
            setTarget("");
            setIcon("🎯");
            setDeadline("");
            setSheet("new");
          },
        },
        "+ هدف جديد"
      ),
      goals.length === 0
        ? h(Empty, {
            icon: "🎯",
            text: "مفيش أهداف لسه.\nحدّد هدف وابدأ تحوّش ليه.",
          })
        : goals.map((g) => {
            const pct = g.target ? (g.saved / g.target) * 100 : 0;
            const ml = monthsLeft(g.deadline);
            const rest = Math.max(0, g.target - g.saved);
            return h(
              "div",
              { key: g.id, className: "card", style: { marginBottom: 10 } },
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 10,
                  },
                },
                h("span", { style: { fontSize: 26 } }, g.icon),
                h(
                  "div",
                  { style: { flex: 1 } },
                  h("div", { style: { fontWeight: 900 } }, g.title),
                  h(
                    "div",
                    { style: { fontSize: 12, color: "var(--muted)" } },
                    fmt(g.saved, 0) + " من " + fmt(g.target, 0)
                  )
                ),
                h(
                  "div",
                  {
                    style: {
                      fontWeight: 900,
                      color: pct >= 100 ? "var(--ok)" : "var(--accent)",
                    },
                  },
                  Math.round(pct) + "%"
                )
              ),
              h(Bar, { pct }),
              h(
                "div",
                {
                  style: {
                    fontSize: 12,
                    color: "var(--muted)",
                    marginTop: 8,
                    lineHeight: 1.8,
                  },
                },
                pct >= 100
                  ? "🎉 حقّقت الهدف!"
                  : "فاضل " +
                      fmt(rest, 0) +
                      (g.deadline
                        ? ml != null && ml > 0
                          ? " • محتاج تحوّش حوالي " +
                            fmt(rest / ml, 0) +
                            " في الشهر (لحد " +
                            g.deadline +
                            ")"
                          : " • الموعد (" + g.deadline + ") قرّب/عدّى"
                        : "")
              ),
              h(
                "div",
                { style: { display: "flex", gap: 8, marginTop: 10 } },
                h(
                  "button",
                  {
                    className: "btn btn-ghost",
                    style: { flex: 1, padding: 9 },
                    onClick: () => {
                      setAmt("");
                      setSheet({ add: g.id });
                    },
                  },
                  "+ تحويش / سحب"
                ),
                h(
                  "button",
                  {
                    className: "btn btn-danger",
                    style: { padding: "9px 14px" },
                    onClick: () => del(g.id),
                    "aria-label": "مسح الهدف",
                  },
                  "🗑"
                )
              )
            );
          }),
      sheet === "new" &&
        h(
          Sheet,
          { title: "هدف جديد", onClose: () => setSheet(null) },
          h(
            Field,
            { label: "اسم الهدف" },
            h("input", {
              value: title,
              onChange: (e) => setTitle(e.target.value),
              placeholder: "مثلاً: سفرية الصيف",
              maxLength: 40,
              autoFocus: true,
            })
          ),
          h(
            Field,
            { label: "المبلغ المطلوب" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: target,
              onChange: (e) => setTarget(e.target.value),
            })
          ),
          h(
            Field,
            { label: "أيقونة" },
            h(
              "div",
              { style: { display: "flex", flexWrap: "wrap", gap: 7 } },
              GOAL_ICONS.map((i) =>
                h(
                  "button",
                  {
                    key: i,
                    type: "button",
                    className: "chip" + (icon === i ? " on" : ""),
                    onClick: () => setIcon(i),
                    style: { fontSize: 18 },
                  },
                  i
                )
              )
            )
          ),
          h(
            Field,
            { label: "الموعد المستهدف (اختياري)" },
            h("input", {
              type: "date",
              value: deadline,
              onChange: (e) => setDeadline(e.target.value),
            })
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: create,
            },
            "إضافة الهدف"
          )
        ),
      addTarget &&
        h(
          Sheet,
          {
            title: "تحويش — " + addTarget.title,
            onClose: () => setSheet(null),
          },
          h(
            Field,
            {
              label: "المبلغ",
              hint: "اكتب رقم سالب (مثلاً -200) لو سحبت من الهدف.",
            },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: amt,
              onChange: (e) => setAmt(e.target.value),
              autoFocus: true,
              style: { fontSize: 22, fontWeight: 900 },
            })
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: () => addAmt(addTarget.id),
            },
            "تأكيد"
          )
        ),
      toastNode
    );
  }

  function YearGoals() {
    const { get, set } = useData();
    const thisYear = new Date().getFullYear();
    const [yr, setYr] = useState(thisYear);
    const doc = get("goals", { goals: [] });
    const list = (doc.yearly || {})[yr] || [];
    const [ng, setNg] = useState("");
    const [noteId, setNoteId] = useState(null);
    const [noteV, setNoteV] = useState("");
    const upd = (fn) =>
      set("goals", (d) => ({
        ...(d || {}),
        yearly: {
          ...((d && d.yearly) || {}),
          [yr]: fn((d && d.yearly && d.yearly[yr]) || []), }, }));
    const done = list.filter((x) => x.done).length,
      pct = list.length ? Math.round((done / list.length) * 100) : 0;
    const add = () => {
      const t = ng.trim();
      if (!t) return;
      upd((a) => [...a, { id: uid8(), t, done: false }]);
      setNg("");
    };
    const row = (g) =>
      h(
        React.Fragment,
        { key: g.id },
        h(
          "div",
          {
            style: {
              display: "flex",
              gap: 9,
              alignItems: "center",
              padding: "9px 0",
              borderTop: "1px solid var(--line)",
            },
          },
          h(
            "button",
            {
              onClick: () =>
                upd((a) =>
                  a.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x))
                ),
              "aria-label": "تأشير",
              style: {
                width: 24,
                height: 24,
                borderRadius: 99,
                border: "2px solid " + (g.done ? "var(--ok)" : "var(--line)"),
                background: g.done ? "var(--ok)" : "transparent",
                color: "#fff",
                cursor: "pointer",
                fontSize: 13,
                flexShrink: 0,
              },
            },
            g.done ? "✓" : ""
          ),
          h(
            "div",
            {
              style: {
                flex: 1,
                fontSize: 14,
                fontWeight: 700,
                textDecoration: g.done ? "line-through" : "none",
                color: g.done ? "var(--muted)" : "var(--text)",
              },
            },
            g.t,
            g.note &&
              h(
                "div",
                {
                  style: {
                    fontSize: 11,
                    color: "var(--accent)",
                    fontWeight: 600,
                    textDecoration: "none",
                  },
                },
                "📝 " + g.note
              )
          ),
          h(
            "button",
            {
              onClick: () => {
                setNoteId(noteId === g.id ? null : g.id);
                setNoteV(g.note || "");
              },
              style: {
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: 15,
                opacity: g.note ? 1 : 0.5,
              },
            },
            "📝"
          ),
          h(
            "button",
            {
              onClick: () => {
                if (confirmDo("تمسح الهدف؟"))
                  upd((a) => a.filter((x) => x.id !== g.id));
              },
              style: {
                background: "none",
                border: "none",
                color: "var(--muted)",
                cursor: "pointer",
                fontSize: 16,
              },
            },
            "✕"
          )
        ),
        noteId === g.id &&
          h(
            "div",
            { style: { display: "flex", gap: 6, paddingBottom: 8 } },
            h("input", {
              value: noteV,
              autoFocus: true,
              onChange: (e) => setNoteV(e.target.value),
              placeholder: "ملاحظة…",
              style: { flex: 1, marginBottom: 0 },
            }),
            h(
              "button",
              {
                className: "btn btn-primary",
                style: { padding: "0 14px" },
                onClick: () => {
                  upd((a) =>
                    a.map((x) =>
                      x.id === g.id ? { ...x, note: noteV.trim() } : x
                    )
                  );
                  setNoteId(null);
                },
              },
              "حفظ"
            )
          )
      );
    return h(
      "div",
      { className: "fade" },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
          },
        },
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { padding: "8px 14px" },
            onClick: () => setYr(yr - 1),
          },
          "›"
        ),
        h("div", { style: { fontWeight: 900 } }, "أهداف " + yr),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { padding: "8px 14px" },
            onClick: () => setYr(yr + 1),
          },
          "‹"
        )
      ),
      h(
        "div",
        { className: "card", style: { marginBottom: 10 } },
        h(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "space-between",
              fontWeight: 800,
              fontSize: 13,
              marginBottom: 8,
            },
          },
          h("span", null, "نسبة التحقيق"),
          h(
            "span",
            { style: { color: pct >= 70 ? "var(--ok)" : "var(--accent)" } },
            done + "/" + list.length + " (" + pct + "%)"
          )
        ),
        h(Bar, { pct })
      ),
      h(
        "div",
        { className: "card", style: { padding: "4px 12px", marginBottom: 10 } },
        list.length === 0 &&
          h(
            "div",
            {
              style: {
                fontSize: 13,
                color: "var(--muted)",
                textAlign: "center",
                padding: 16,
              },
            },
            "مفيش أهداف للسنة دي لسه."
          ),
        list.filter((x) => !x.done).map(row),
        list.filter((x) => x.done).map(row)
      ),
      h(
        "div",
        { style: { display: "flex", gap: 8 } },
        h("input", {
          value: ng,
          onChange: (e) => setNg(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") add();
          },
          placeholder: "أضف هدف جديد…",
          style: { flex: 1, marginBottom: 0 },
        }),
        h(
          "button",
          {
            className: "btn btn-primary",
            onClick: add,
            style: { padding: "0 18px" },
          },
          "+"
        )
      )
    );
  }
  function GoalsHub() {
    const [tab, setTab] = useState("year");
    return h(
      "div",
      null,
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 12 } },
        [
          ["year", "📋 قائمة " + new Date().getFullYear()],
          ["money", "💰 أهداف مالية"],
        ].map(([k, l]) =>
          h(
            "button",
            {
              key: k,
              className: "chip" + (tab === k ? " on" : ""),
              style: { flex: 1, padding: 9 },
              onClick: () => setTab(k),
            },
            l
          )
        )
      ),
      tab === "year" ? h(YearGoals) : h(GoalsModule)
    );
  }

  // ══════════════════════════════════════════════════════════════
  // الأهداف اليومية — بتتأشّر تلقائي من الأذكار وقراءة السور
  // ══════════════════════════════════════════════════════════════
  const DAILY_DEFAULT = [
    ["d1", "أذكار الصباح"],
    ["d2", "أذكار المساء"],
    ["d3", "الصلاة في ميعادها"],
    ["d4", "ورد القرآن"],
    ["d5", "تمرين"],
  ].map(([id, t]) => ({ id, t }));
  const nzAr = (s) =>
    String(s || "")
      .replace(/[ً-ٰٟـ]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/[^ء-يa-z0-9 ]/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
  const dailyAuto = (t) => {
    const n = nzAr(t);
    if (n.includes("اذكار الصباح")) return { k: "morning" };
    if (n.includes("اذكار المساء")) return { k: "evening" };
    if (n.includes("تمرين")) return { k: "workout" };
    const mm = /(^| )سوره (.+)$/.exec(n);
    if (mm && !/ربع|جزء|صفحه|اول|نصف|اخر|ايه|اية/.test(n))
      return { k: "surah", name: mm[2] };
    return null;
  };
  const dailyDoc = (d) => {
    d = d || {};
    return {
      ...d,
      defs: d.defs && d.defs.length ? d.defs : DAILY_DEFAULT,
      days: d.days || {},
    };
  };
  function dailyTick(set, date, match) {
    set("daily", (d) => {
      const o = dailyDoc(d);
      const ids = o.defs.filter((x) => match(x)).map((x) => x.id);
      if (!ids.length) return d || o;
      const cur = new Set(o.days[date] || []);
      let ch = false;
      ids.forEach((i) => {
        if (!cur.has(i)) {
          cur.add(i);
          ch = true;
        }
      });
      return ch ? { ...o, days: { ...o.days, [date]: [...cur] } } : d || o;
    });
  }
  function DailyModule() {
    const { get, set } = useData();
    const o = dailyDoc(get("daily", {}));
    const [date, setDate] = useState(todayStr());
    const [ng, setNg] = useState("");
    const [rep, setRep] = useState(false);
    const doneSet = new Set(o.days[date] || []);
    const pct = o.defs.length
      ? Math.round(
          (o.defs.filter((x) => doneSet.has(x.id)).length / o.defs.length) * 100
        )
      : 0;
    const shift = (k) => {
      const dt = new Date(date + "T00:00:00");
      dt.setDate(dt.getDate() + k);
      const n =
        dt.getFullYear() +
        "-" +
        pad(dt.getMonth() + 1) +
        "-" +
        pad(dt.getDate());
      if (n <= todayStr()) setDate(n);
    };
    const toggle = (id) =>
      set("daily", (d) => {
        const x = dailyDoc(d);
        const cur = new Set(x.days[date] || []);
        cur.has(id) ? cur.delete(id) : cur.add(id);
        return { ...x, days: { ...x.days, [date]: [...cur] } };
      });
    const addDef = () => {
      const t = ng.trim();
      if (!t) return;
      set("daily", (d) => {
        const x = dailyDoc(d);
        return { ...x, defs: [...x.defs, { id: uid8(), t }] };
      });
      setNg("");
    };
    const delDef = (id) => {
      if (confirmDo("تمسح الهدف ده من القائمة؟"))
        set("daily", (d) => {
          const x = dailyDoc(d);
          return { ...x, defs: x.defs.filter((z) => z.id !== id) };
        });
    };
    const mon = date.slice(0, 7);
    const report = useMemo(() => {
      const dates = Object.keys(o.days).filter((k) => k.startsWith(mon));
      if (!dates.includes(date) && date.startsWith(mon)) dates.push(date);
      return o.defs.map((df) => ({
        t: df.t,
        days: dates.filter((k) => (o.days[k] || []).includes(df.id)).length,
        total: dates.length,
      }));
    }, [o, mon, date]);
    const msg =
      pct >= 90
        ? "ما شاء الله، يوم ممتاز 🌟"
        : pct >= 60
        ? "كويس جدًا، كمّل 💪"
        : pct >= 30
        ? "بداية حلوة، لسه فاضل شوية 🌱"
        : "يلا ابدأ بأول واحدة، ربنا يعينك 🤍";
    return h(
      "div",
      { className: "fade" },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
          },
        },
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { padding: "8px 14px" },
            onClick: () => shift(-1),
          },
          "›"
        ),
        h(
          "div",
          { style: { fontWeight: 900 } },
          date === todayStr() ? "النهارده" : dayLabel(date)
        ),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: {
              padding: "8px 14px",
              opacity: date >= todayStr() ? 0.4 : 1,
            },
            onClick: () => shift(1),
          },
          "‹"
        )
      ),
      h(
        "div",
        { className: "card", style: { marginBottom: 10 } },
        h(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "space-between",
              fontWeight: 800,
              fontSize: 13,
              marginBottom: 8,
            },
          },
          h("span", null, "إنجازك"),
          h(
            "span",
            {
              style: {
                fontSize: 18,
                color: pct >= 70 ? "var(--ok)" : "var(--accent)",
              },
            },
            pct + "%"
          )
        ),
        h(Bar, { pct }),
        h(
          "div",
          { style: { marginTop: 10 } },
          o.defs.map((df) => {
            const on = doneSet.has(df.id),
              au = dailyAuto(df.t);
            return h(
              "div",
              {
                key: df.id,
                onClick: () => toggle(df.id),
                style: {
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  padding: "10px 0",
                  borderTop: "1px solid var(--line)",
                  cursor: "pointer",
                },
              },
              h(
                "span",
                {
                  style: {
                    width: 22,
                    height: 22,
                    borderRadius: 6,
                    border: "2px solid " + (on ? "var(--ok)" : "var(--line)"),
                    background: on ? "var(--ok)" : "transparent",
                    color: "#fff",
                    fontSize: 13,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  },
                },
                on ? "✓" : ""
              ),
              h(
                "span",
                {
                  style: {
                    flex: 1,
                    fontSize: 14,
                    fontWeight: 700,
                    textDecoration: on ? "line-through" : "none",
                    color: on ? "var(--muted)" : "var(--text)",
                  },
                },
                df.t,
                au &&
                  h(
                    "span",
                    {
                      title: "بيتأشّر تلقائي",
                      style: { marginRight: 6, fontSize: 11 },
                    },
                    " ⚡"
                  )
              ),
              h(
                "button",
                {
                  onClick: (e) => {
                    e.stopPropagation();
                    delDef(df.id);
                  },
                  style: {
                    background: "none",
                    border: "none",
                    color: "var(--muted)",
                    cursor: "pointer",
                    fontSize: 15,
                  },
                },
                "✕"
              )
            );
          })
        ),
        h(
          "div",
          { style: { display: "flex", gap: 8, marginTop: 10 } },
          h("input", {
            value: ng,
            onChange: (e) => setNg(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter") addDef();
            },
            placeholder: "هدف يومي جديد… (مثال: قراءة سورة الكهف)",
            style: { flex: 1, marginBottom: 0 },
          }),
          h(
            "button",
            {
              className: "btn btn-primary",
              onClick: addDef,
              style: { padding: "0 18px" },
            },
            "+"
          )
        ),
        h(
          "div",
          {
            style: {
              fontSize: 11,
              color: "var(--muted)",
              marginTop: 8,
              lineHeight: 1.7,
            },
          },
          "⚡ = بيتأشّر لوحده: أذكار الصباح/المساء لما تخلّصها، و«قراءة سورة …» لما توصل لآخر السورة في المصحف."
        )
      ),
      h(
        "div",
        {
          className: "card",
          style: { textAlign: "center", fontSize: 13, marginBottom: 10 },
        },
        msg
      ),
      h(
        "button",
        {
          className: "btn btn-ghost",
          style: { width: "100%", marginBottom: 10 },
          onClick: () => setRep(!rep),
        },
        rep ? "▲ إخفاء تقرير الشهر" : "📊 تقرير الشهر"
      ),
      rep &&
        h(
          "div",
          { className: "card" },
          h(
            "div",
            { style: { fontWeight: 900, marginBottom: 10 } },
            "تقرير " + monthLabel(mon)
          ),
          report.map((r, i) => {
            const pc = r.total ? Math.round((r.days / r.total) * 100) : 0;
            return h(
              "div",
              { key: i, style: { marginBottom: 10 } },
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    marginBottom: 4,
                  },
                },
                h("span", null, r.t),
                h(
                  "span",
                  {
                    style: {
                      color: pc >= 70 ? "var(--ok)" : "var(--muted)",
                      fontWeight: 800,
                    },
                  },
                  r.days + "/" + r.total + " (" + pc + "%)"
                )
              ),
              h(Bar, { pct: pc })
            );
          })
        )
    );
  }

  // ══════════════════════════════════════════════════════════════
  // احتياجات العربية: نفس الاحتياج بأي كتابة قريبة يتحسب مرة واحدة
  const NEED_SKIP = ["شراء", "عمل", "عربيه", "للعربيه", "سياره", "للسياره"];
  const needKey = (s) =>
    itemWords(s)
      .filter((w) => !NEED_SKIP.includes(w))
      .sort()
      .join(" ") || itemNorm(s).trim();
  // بيدمج المتكرر (لو أي نسخة منه اتعملت يبقى اتعمل) وبيدّي كل احتياج رقم ثابت عشان المزامنة ما تكررهوش
  function cleanNeeds(list) {
    const map = new Map();
    (list || []).forEach((x) => {
      if (!x || !String(x.name || "").trim()) return;
      const k = needKey(x.name),
        old = map.get(k);
      if (old) old.done = old.done || !!x.done;
      else map.set(k, { ...x, id: "n:" + k, done: !!x.done });
    });
    return [...map.values()];
  }
  const needsDirty = (list) => {
    const c = cleanNeeds(list);
    return (
      c.length !== (list || []).length || c.some((x, i) => x.id !== list[i].id)
    );
  };

  // لما إشعار يفتح قسم، القسم بيروح للتاب المطلوب
  function useNavTo(mod, apply) {
    useEffect(() => {
      const run = () => {
        const n = window.__navTo;
        if (n && n.mod === mod) {
          window.__navTo = null;
          apply(n.sub);
        }
      };
      run();
      window.addEventListener("allinone:nav", run);
      return () => window.removeEventListener("allinone:nav", run);
    }, []);
  }

  // العربية: سجل صيانة + عداد ومواعيد بالكيلومتر + احتياجات + النقل الذكي + تقرير
  // ══════════════════════════════════════════════════════════════
  const CAR_CATS = [
    ["oil", "زيت وفلاتر", "🛢️", "#d99a1d"],
    ["brakes", "فرامل", "⚙️", "#d6453d"],
    ["engine", "موتور وميكانيكا", "🔩", "#7c5cd6"],
    ["elec", "كهرباء", "⚡", "#2f7fd1"],
    ["tires", "كاوتش وعجل", "🔘", "#7b8794"],
    ["suspension", "تعليق وميزان", "🔧", "#23966a"],
    ["other", "تاني", "🔨", "#6b7280"],
  ];
  const carCat = (id) => {
    const c = CAR_CATS.find((x) => x[0] === id) || CAR_CATS[6];
    return { id: c[0], l: c[1], ic: c[2], c: c[3] };
  };
  const IND_TYPES = {
    order: ["📦", "أوردر"],
    petrol: ["⛽", "بنزين"],
    tax: ["🧾", "ضريبة / عمولة التطبيق"],
    tire: ["🛞", "نفخ كاوتش"],
  };
  const sumBy = (a, f) =>
    a.reduce((s, x) => s + (Number(f ? f(x) : x.amount) || 0), 0);

  // ── جدول الصيانة والتذكيرات (زيت وفلاتر… بالكيلومتر والشهور) ──
  const SVC_DEF = [
    ["oil", "🛢️", "زيت موتور", 7000, 6],
    ["oilf", "🛢️", "فلتر زيت", 7000, 6],
    ["air", "🌬️", "فلتر هواء", 15000, 12],
    ["ac", "❄️", "فلتر مكيف", 15000, 12],
    ["fuel", "⛽", "فلتر بنزين", 30000, 24],
    ["brk", "⚙️", "فحص الفرامل", 20000, 12],
    ["tyre", "🔘", "ترصيص وتبديل الكاوتش", 10000, 6],
    ["bat", "🔋", "البطارية", 0, 36],
  ];
  const svcAddMo = (ds, k) => {
    const [y, m, d] = ds.split("-").map(Number);
    const dt = new Date(y, m - 1 + k, d);
    return (
      dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate())
    );
  };
  const svcDays = (a, b) =>
    Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 864e5);
  function svcCalc(s, curOdo, perDay, from) {
    const td = todayStr();
    const leftKm =
      s.dueKm > 0 && curOdo > 0
        ? s.dueKm - curOdo
        : s.km > 0 && s.lastKm > 0 && curOdo > 0
        ? s.lastKm + s.km - curOdo
        : null;
    let due = s.mo > 0 && s.lastDate ? svcAddMo(s.lastDate, s.mo) : null;
    if (leftKm != null && perDay > 0) {
      const pd = addDaysStr(
        from || td,
        Math.max(0, Math.round(leftKm / perDay))
      );
      if (!due || pd < due) due = pd;
    }
    const leftDays = due ? svcDays(td, due) : null;
    const lv =
      (leftKm != null && leftKm <= 0) || (leftDays != null && leftDays <= 0)
        ? 2
        : (leftKm != null && leftKm <= 500) ||
          (leftDays != null && leftDays <= 14)
        ? 1
        : 0;
    return { leftKm, due, leftDays, lv, known: leftKm != null || due != null };
  }
  // البنود ومعدل المشي (بيستخدمهم جدول الصيانة والإشعارات)
  const svcFromDue = (d) => ({
    id: "e" + d.src,
    src: d.src,
    ic: d.ic,
    name: d.name,
    km: d.km,
    mo: 0,
    lastKm: d.lastKm,
    lastDate: d.lastDate,
    dueKm: d.dueKm,
  });
  const svcList = (doc, dueItems) =>
    doc.svc ||
    (dueItems && dueItems.length
      ? dueItems.map(svcFromDue)
      : SVC_DEF.map(([id, ic, name, km, mo]) => ({
          id,
          ic,
          name,
          km,
          mo,
          lastKm: 0,
          lastDate: "",
        })));
  const svcPerDay = (odo) => {
    const ks = Object.keys(odo)
      .filter((k) => Number(odo[k]) > 0)
      .sort();
    if (ks.length < 2) return 0;
    const a = ks[0],
      b = ks[ks.length - 1];
    const d = svcDays(a + "-01", b + "-01");
    return d > 0 ? (Number(odo[b]) - Number(odo[a])) / d : 0;
  };
  const svcDueItems = (entries) =>
    entries
      .filter((e) => e.dueKm > 0)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((e) => ({
        src: e.id,
        ic: carCat(e.cat).ic,
        name: e.note || e.name || "صيانة",
        dueKm: e.dueKm,
        lastKm: e.km || 0,
        lastDate: e.date || "",
        km: e.km > 0 && e.dueKm > e.km ? e.dueKm - e.km : 0,
      }));
  // قايمة إشعارات العربية: أول يوم في الشهر الجديد (للعداد) + قرب الصيانة + ميعادها + كل يوم تأخير لحد «اتعمل»
  function carNotifList(doc, now) {
    const out = [],
      odo = doc.odo || {},
      td = todayStr();
    const at = (ds) => new Date(ds + "T10:00:00");
    const base = {
      schedule: null,
      channelId: "reminders",
      largeIcon: "ic_large",
      smallIcon: "ic_stat_icon",
    };
    const push = (id, ds, title, body) =>
      out.push({
        ...base,
        id,
        title,
        body,
        schedule: { at: at(ds), allowWhileIdle: true },
      });
    let m = td.slice(0, 7),
      n = 0;
    for (let k = 0; k < 8 && n < 6; k++) {
      const ds = addMonths(m, k) + "-" + pad(START_DAY);
      if (at(ds) > now && !odo[monthOf(ds)])
        push(9380 + n++, ds, "🚗 شهر جديد", "سجّل عداد العربية");
    }
    const curOdo = Math.max(
      0,
      ...Object.values(odo)
        .map(Number)
        .filter((v) => v > 0)
    );
    const perDay = svcPerDay(odo);
    const items = svcList(doc, svcDueItems(doc.entries || []))
      .map((s) => ({ ...s, ...svcCalc(s, curOdo, perDay, doc.odoAt) }))
      .filter((c) => c.known);
    const first = at(td) > now ? 0 : 1;
    for (let k = first; k < first + 30; k++) {
      const ds = addDaysStr(td, k),
        lines = [];
      items.forEach((c) => {
        const left = c.due ? svcDays(ds, c.due) : null;
        const w =
          c.lv === 2 || (left != null && left < 0)
            ? "متأخرة"
            : left === 0
            ? "ميعادها النهارده"
            : left === 3 || (c.lv === 1 && k === first)
            ? "قربت" +
              (c.leftKm != null ? " (باقي " + fmt(c.leftKm, 0) + " كم)" : "")
            : "";
        if (w) lines.push(c.name + " — " + w);
      });
      if (lines.length)
        push(9300 + k - first, ds, "🚗 صيانة العربية", lines.join("\n"));
    }
    return out;
  }
  let svcQueue = Promise.resolve();
  function svcSchedule(doc) {
    const run = async () => {
      try {
        const LN =
          window.Capacitor &&
          window.Capacitor.Plugins &&
          window.Capacitor.Plugins.LocalNotifications;
        if (!LN) return false;
        let p = {};
        try {
          p = await LN.requestPermissions();
        } catch (e) {}
        if (p.display && p.display !== "granted") return false;
        try {
          await LN.createChannel({
            id: "reminders",
            name: "التذكيرات والأذكار",
            importance: 4,
            visibility: 1,
            vibration: true,
          });
        } catch (e) {}
        const ids = [];
        for (let i = 0; i < 100; i++) ids.push({ id: 9300 + i });
        try {
          await LN.cancel({ notifications: ids });
        } catch (e) {}
        const list = carNotifList(doc, new Date());
        if (list.length) await LN.schedule({ notifications: list });
        return true;
      } catch (e) {
        return false;
      }
    };
    return (svcQueue = svcQueue.then(run));
  }
  function CarService({ doc, upd, curOdo, toast, dueItems }) {
    const svc = svcList(doc, dueItems);
    const odo = doc.odo || {};
    const [ed, setEd] = useState(null);
    const [f, setF] = useState({});
    const [open, setOpen] = useState(true);
    const [openW, setOpenW] = useState(true);
    const perDay = svcPerDay(odo);
    const calc = svc.map((s) => ({
      ...s,
      ...svcCalc(s, curOdo, perDay, doc.odoAt),
    }));
    const setSvc = (fn) => upd((d) => ({ ...d, svc: fn(d.svc || svc) }));
    const done = (id) => {
      if (!(curOdo > 0)) return toast("سجّل قراءة العداد الأول.");
      const c = calc.find((x) => x.id === id);
      if (c && !(c.km > 0)) {
        setF({
          name: c.name,
          km: "",
          mo: String(c.mo || ""),
          lastKm: String(curOdo),
          lastDate: todayStr(),
          dueKm: "",
        });
        setEd(id);
        return toast("اكتب الميعاد الجاي بالكيلومتر.");
      }
      setSvc((l) =>
        l.map((s) =>
          s.id === id
            ? { ...s, lastKm: curOdo, lastDate: todayStr(), dueKm: 0 }
            : s
        )
      );
      toast("اتسجّل ✓");
    };
    const missing = (dueItems || []).filter(
      (d) => !svc.some((s) => s.src === d.src)
    );
    const importDue = () => {
      setSvc((l) => [...l, ...missing.map(svcFromDue)]);
      toast("اتضاف " + missing.length + " بند ✓");
    };
    const msg = (list) =>
      "🚗 تذكير صيانة العربية:\n" +
      list
        .map(
          (c) =>
            "• " +
            c.name +
            (c.leftKm != null
              ? c.leftKm <= 0
                ? " — متأخر " + Math.abs(c.leftKm) + " كم"
                : " — باقي " + c.leftKm + " كم"
              : "") +
            (c.due ? " (" + c.due + ")" : "")
        )
        .join("\n");
    const wa = (list) => {
      const n = String(doc.waNum || "").replace(/\D/g, "");
      window.open(
        "https://wa.me/" + n + "?text=" + encodeURIComponent(msg(list)),
        "_blank"
      );
    };
    const urgent = calc.filter((c) => c.lv > 0);
    const saveEd = () => {
      const km = num(f.km),
        mo = num(f.mo),
        lk = num(f.lastKm);
      setSvc((l) =>
        l.map((s) =>
          s.id === ed
            ? {
                ...s,
                name: f.name || s.name,
                km: km > 0 ? km : 0,
                mo: mo > 0 ? mo : 0,
                lastKm: lk > 0 ? lk : 0,
                lastDate: f.lastDate || "",
                dueKm: num(f.dueKm) > 0 ? num(f.dueKm) : 0,
              }
            : s
        )
      );
      setEd(null);
    };
    const col = (lv) =>
      lv === 2 ? "var(--danger)" : lv === 1 ? "var(--warn)" : "var(--ok)";
    // الأقرب فوق: المتأخر، وبعده اللي فاضله أيام أقل، واللي من غير ميعاد في الآخر
    const rank = (c) =>
      !c.known
        ? 1e9
        : c.lv === 2
        ? -1e6 +
          Math.min(
            c.leftKm == null ? 0 : c.leftKm,
            c.leftDays == null ? 0 : c.leftDays
          )
        : c.leftDays != null
        ? c.leftDays
        : c.leftKm / 40;
    const sorted = calc.slice().sort((a, b) => rank(a) - rank(b));
    const waiting = sorted.filter((c) => c.lv > 0),
      rest = sorted.filter((c) => !c.lv);
    const tiny = {
      background: "none",
      border: "none",
      cursor: "pointer",
      fontSize: 13,
      padding: "0 2px",
    };
    const row = (c, i) =>
      h(
        "div",
        {
          key: c.id,
          style: {
            padding: "6px 0",
            borderTop: i ? "1px solid var(--line)" : "none",
          },
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: 6 } },
          h("span", { style: { fontSize: 13 } }, c.ic),
          h(
            "div",
            {
              style: {
                flex: 1,
                minWidth: 0,
                fontWeight: 800,
                fontSize: 12,
                lineHeight: 1.5,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              },
            },
            c.name
          ),
          c.known &&
            h("span", {
              style: {
                width: 8,
                height: 8,
                borderRadius: 99,
                background: col(c.lv),
                flexShrink: 0,
              },
            })
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: 6,
              marginTop: 2,
            },
          },
          h(
            "div",
            {
              style: {
                flex: 1,
                minWidth: 0,
                fontSize: 10,
                color: "var(--muted)",
              },
            },
            c.known
              ? [
                  c.leftKm != null
                    ? c.leftKm <= 0
                      ? "⚠️ متأخر " + fmt(Math.abs(c.leftKm), 0) + " كم"
                      : "باقي " + fmt(c.leftKm, 0) + " كم"
                    : "",
                  c.due || "",
                ]
                  .filter(Boolean)
                  .join(" · ")
              : "دوس ✏️ لتسجيل الميعاد"
          ),
          h(
            "button",
            {
              onClick: () => done(c.id),
              className: "chip",
              style: { padding: "2px 8px", fontSize: 10 },
            },
            "اتعمل ✓"
          ),
          h(
            "button",
            { onClick: () => wa([c]), style: tiny, "aria-label": "واتساب" },
            "📲"
          ),
          h(
            "button",
            {
              onClick: () => {
                setF({
                  name: c.name,
                  km: String(c.km || ""),
                  mo: String(c.mo || ""),
                  lastKm: String(c.lastKm || ""),
                  lastDate: c.lastDate || "",
                  dueKm: String(c.dueKm || ""),
                });
                setEd(c.id);
              },
              style: tiny,
              "aria-label": "تعديل",
            },
            "✏️"
          )
        )
      );
    const head = (title, isOpen, toggle, color) =>
      h(
        "div",
        {
          onClick: toggle,
          style: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            cursor: "pointer",
            marginBottom: isOpen ? 4 : 0,
          },
        },
        h(
          "span",
          {
            style: {
              fontWeight: 900,
              fontSize: 13,
              color: color || "var(--text)",
            },
          },
          title
        ),
        h(
          "span",
          { style: { fontSize: 11, color: "var(--muted)" } },
          isOpen ? "▲" : "▼"
        )
      );
    const card = { marginBottom: 10, padding: "10px 12px" };
    return h(
      "div",
      null,
      waiting.length > 0 &&
        h(
          "div",
          { className: "card", style: card },
          head(
            "⏰ المستنّي (" + waiting.length + ")",
            openW,
            () => setOpenW(!openW),
            "var(--warn)"
          ),
          openW && h("div", null, waiting.map(row))
        ),
      h(
        "div",
        { className: "card", style: card },
        head("🛠️ جدول الصيانة (" + rest.length + ")", open, () =>
          setOpen(!open)
        ),
        open &&
          h(
            "div",
            null,
            rest.map(row),
            missing.length > 0 &&
              h(
                "button",
                {
                  className: "btn btn-ghost",
                  style: {
                    width: "100%",
                    fontSize: 12,
                    padding: 9,
                    marginTop: 10,
                  },
                  onClick: importDue,
                },
                "📥 استورد " + missing.length + " بند من المواعيد الجاية"
              ),
            h(
              "div",
              {
                style: {
                  fontSize: 11,
                  color: "var(--muted)",
                  marginTop: 8,
                  lineHeight: 1.7,
                },
              },
              "المواعيد تقريبية حسب متوسط مشيك."
            )
          )
      ),
      ed &&
        h(
          Sheet,
          { title: "تعديل بند الصيانة", onClose: () => setEd(null) },
          h(
            Field,
            { label: "الاسم" },
            h("input", {
              value: f.name || "",
              onChange: (e) => setF((x) => ({ ...x, name: e.target.value })),
            })
          ),
          h(
            Field,
            {
              label: "🎯 الميعاد الجاي عند (كم) — اختياري",
              hint: "لو كتبته بيتحسب منه مباشرة.",
            },
            h("input", {
              type: "number",
              inputMode: "numeric",
              value: f.dueKm || "",
              onChange: (e) => setF((x) => ({ ...x, dueKm: e.target.value })),
            })
          ),
          h(
            Field,
            { label: "كل كام كم؟ (0 = مش بالكيلومتر)" },
            h("input", {
              type: "number",
              inputMode: "numeric",
              value: f.km || "",
              onChange: (e) => setF((x) => ({ ...x, km: e.target.value })),
            })
          ),
          h(
            Field,
            { label: "كل كام شهر؟ (0 = مش بالشهور)" },
            h("input", {
              type: "number",
              inputMode: "numeric",
              value: f.mo || "",
              onChange: (e) => setF((x) => ({ ...x, mo: e.target.value })),
            })
          ),
          h(
            Field,
            { label: "آخر مرة اتعملت عند (كم)" },
            h("input", {
              type: "number",
              inputMode: "numeric",
              value: f.lastKm || "",
              onChange: (e) => setF((x) => ({ ...x, lastKm: e.target.value })),
            })
          ),
          h(
            Field,
            { label: "تاريخ آخر مرة" },
            h("input", {
              type: "date",
              value: f.lastDate || "",
              onChange: (e) =>
                setF((x) => ({ ...x, lastDate: e.target.value })),
            })
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: saveEd,
            },
            "حفظ"
          )
        )
    );
  }

  // ⛽ أسعار الوقود في مصر — آخر تحديث: 10 ديسمبر 2026.
  // المصدر: بوست أسعار البنزين بعد الزيادة (egypttelegraph) — 95 = 26.5، 92 = 24.5، 80 = 22.75، سولار = 22.5.
  // لما الأسعار تتغير تاني: عدّل الأرقام اللي تحت وخلاص، مفيش أي حاجة تانية محتاجة تتغير.
  const FUEL_PRICES = { 95: 26.5, 92: 24.5, 80: 22.75, سولار: 22.5 };
  const FUEL_DEFAULT = "95";
  const FUEL_LABEL = (k) => (k === "سولار" ? "سولار" : "بنزين " + k);
  function CarModule({ prof }) {
    const { get, set } = useData();
    const doc = get("car", {});
    const entries = doc.entries || [],
      odo = doc.odo || {},
      needs = doc.needs || [],
      ind = doc.ind || [];
    const fuelType = FUEL_PRICES[doc.fuelType] ? doc.fuelType : FUEL_DEFAULT;
    const petrolPrice = FUEL_PRICES[fuelType];
    const upd = (fn) =>
      set("car", (d) =>
        fn({ entries: [], odo: {}, needs: [], ind: [], fuelType: FUEL_DEFAULT, ...(d || {}), }) );
    const [view, setView] = useState("list");
    const [m, setM] = useState(monthOf(todayStr()));
    const [scope, setScope] = useState("month");
    const [flt, setFlt] = useState("all");
    const [form, setForm] = useState({
      amount: "",
      cat: "oil",
      note: "",
      date: todayStr(),
      paidBy: "me",
      dueKm: "",
    });
    const [odoIn, setOdoIn] = useState("");
    const [editDue, setEditDue] = useState(null);
    const [editVal, setEditVal] = useState("");
    const [newNeed, setNewNeed] = useState("");
    const [aiBusy, setAiBusy] = useState(false);
    const [toast, toastNode] = useToast();
    useNavTo("car", (sub) => {
      setView("list");
      setTimeout(() => {
        const el = sub === "svc" && document.getElementById("car-svc");
        if (el) el.scrollIntoView({ block: "start" });
        else window.scrollTo(0, 0);
      }, 400);
    });
    const all = useMemo(
      () => entries.slice().sort((a, b) => b.date.localeCompare(a.date)),
      [entries]
    );
    const curOdo = Math.max(
      0,
      ...Object.values(odo)
        .map(Number)
        .filter((v) => v > 0)
    );
    const thisM = monthOf(todayStr());
    const needsOdo = !odo[thisM];
    const dueList = all
      .filter((e) => e.dueKm > 0)
      .map((e) => ({
        id: e.id,
        label: e.note || e.name || "صيانة",
        ic: carCat(e.cat).ic,
        dueKm: e.dueKm,
        left: curOdo ? e.dueKm - curOdo : null,
      }))
      .sort(
        (a, b) =>
          (a.left == null ? 1e9 : a.left) - (b.left == null ? 1e9 : b.left)
      );
    const mCar = all.filter((e) => monthOf(e.date) === m);
    const base = scope === "all" ? all : mCar;
    const shown = flt === "all" ? base : base.filter((e) => e.cat === flt);
    const tAll = sumBy(all),
      tMon = sumBy(mCar);
    const firstDate = all.length ? all[all.length - 1].date : null;
    const saveOdo = () => {
      const v = num(odoIn);
      if (!(v > 0)) return toast("اكتب قراءة صحيحة.");
      upd((d) => ({ ...d, odo: { ...d.odo, [thisM]: v }, odoAt: todayStr() }));
      setOdoIn("");
      toast("اتحفظ ✓");
    };
    const saveDue = (id) => {
      const v = num(editVal);
      upd((d) => ({
        ...d,
        entries: d.entries.map((e) =>
          e.id === id ? { ...e, dueKm: v > 0 ? v : 0 } : e
        ),
      }));
      setEditDue(null);
      setEditVal("");
    };
    const doAdd = () => {
      const a = num(form.amount);
      if (!(a > 0)) return toast("اكتب المبلغ.");
      upd((d) => ({
        ...d,
        entries: [
          {
            id: uid8(),
            date: form.date,
            cat: form.cat,
            name: "",
            note: form.note.trim(),
            amount: a,
            km: 0,
            dueKm: num(form.dueKm) > 0 ? num(form.dueKm) : 0,
            paidBy: form.paidBy,
          },
          ...d.entries,
        ],
      }));
      setForm((f) => ({ ...f, amount: "", note: "", dueKm: "", paidBy: "me" }));
      setM(monthOf(form.date));
      setView("list");
      toast("اتضاف ✓");
    };
    const delEntry = (id) => {
      if (confirmDo("تحذف الصيانة دي؟"))
        upd((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) }));
    };
    useEffect(() => {
      if (needs.length && needsDirty(needs))
        upd((d) => ({
          ...d,
          needsBackup: d.needsBackup || d.needs,
          needs: cleanNeeds(d.needs),
        }));
    }, [needs]);
    const setNeeds = (fn) =>
      upd((d) => ({ ...d, needs: fn(cleanNeeds(d.needs)) }));
    const addNeed = () => {
      const name = newNeed.trim();
      if (!name) return;
      const k = needKey(name),
        old = cleanNeeds(needs).find((x) => x.id === "n:" + k);
      if (old && !old.done) return toast("موجود قبل كده: " + old.name);
      setNeeds((n) =>
        old
          ? n.map((x) => (x.id === old.id ? { ...x, done: false } : x))
          : [{ id: "n:" + k, name, done: false }, ...n]
      );
      setNewNeed("");
      if (old) toast("رجّعته للمطلوب ✓");
    };
    const tabs = [
      ["list", "السجل"],
      ["add", "➕"],
      ["needs", "احتياجات"],
    ]
      .concat(prof.ride ? [["ind", "🛺 النقل الذكي"]] : [])
      .concat([["stats", "تقرير"]]);
    const paidLbl = (p) =>
      p === "fam"
        ? " · 👥 " + (prof.familyName || "الفرد")
        : p === "save"
        ? " · 💰 من التحويش"
        : "";
    const box = (children, st) =>
      h(
        "div",
        { className: "card", style: { marginBottom: 10, ...(st || {}) } },
        children
      );
    const lbl = (t) =>
      h(
        "div",
        {
          style: {
            fontSize: 12,
            color: "var(--muted)",
            fontWeight: 800,
            margin: "4px 2px 7px",
          },
        },
        t
      );
    const analyze = async () => {
      if (!all.length) return toast("مفيش بيانات للتحليل.");
      setAiBusy(true);
      try {
        const lines = CAR_CATS.map((c) => {
          const it = all.filter((e) => e.cat === c[0]);
          return it.length
            ? c[1] + ": " + sumBy(it) + " ج (" + it.length + " عملية)"
            : null;
        }).filter(Boolean);
        const t = await askAI(
          "أنا بتابع مصاريف عربيتي. اتكلم بالعامية المصرية باختصار ووضوح. حلّل المصاريف دي وقولي أكتر بند بياخد فلوس وإيه اللي ممكن أوفره وإيه الصيانة اللي لازم أنتبه لها.\nإجمالي كل الفترة: " +
            tAll +
            " ج، الشهر ده: " +
            tMon +
            " ج\nحسب البند:\n" +
            lines.join("\n") +
            (curOdo ? "\nالعداد الحالي: " + curOdo + " كم" : "")
        );
        upd((d) => ({ ...d, ai: { text: t, at: Date.now() } }));
      } catch (e) {
        toast(e.message);
      }
      setAiBusy(false);
    };

    const tabBar = h(
      "div",
      {
        style: {
          display: "flex",
          gap: 7,
          marginBottom: 12,
          overflowX: "auto",
          paddingBottom: 2,
        },
      },
      tabs.map(([k, l]) =>
        h(
          "button",
          {
            key: k,
            className: "chip" + (view === k ? " on" : ""),
            style: { flex: k === "add" ? "0 0 auto" : 1 },
            onClick: () => setView(k),
          },
          l
        )
      )
    );
    const topCards =
      view !== "ind" &&
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 10 } },
        h(Stat, {
          label: "هذا الشهر",
          value: fmt(tMon, 0) + " ج",
          color: "var(--accent)",
        }),
        h(Stat, {
          label:
            "كل الفترة" +
            (firstDate
              ? " (" +
                MONTHS_AR[+firstDate.slice(5, 7) - 1] +
                " " +
                firstDate.slice(0, 4) +
                "→)"
              : ""),
          value: fmt(tAll, 0) + " ج",
        })
      );

    let body = null;
    if (view === "list")
      body = h(
        "div",
        null,
        box([
          h(
            "div",
            {
              key: "t",
              style: { fontSize: 13, fontWeight: 800, marginBottom: 4 },
            },
            needsOdo
              ? "🔔 دخلنا شهر جديد! سجّل عداد العربية"
              : "📟 عداد العربية"
          ),
          h(
            "div",
            {
              key: "s",
              style: { fontSize: 12, color: "var(--muted)", marginBottom: 9 },
            },
            curOdo > 0
              ? "آخر قراءة معروفة: " + fmt(curOdo, 0) + " كم"
              : "لسه معندناش أي قراءة"
          ),
          h(
            "div",
            { key: "i", style: { display: "flex", gap: 8 } },
            h("input", {
              type: "number",
              inputMode: "numeric",
              placeholder: needsOdo ? "اكتب عداد الشهر ده..." : "تحديث العداد",
              value: odoIn,
              onChange: (e) => setOdoIn(e.target.value),
            }),
            h(
              "button",
              {
                className: "btn btn-primary",
                style: { padding: "0 20px" },
                onClick: saveOdo,
              },
              "حفظ"
            )
          ),
        ]),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: {
              width: "100%",
              fontSize: 13,
              padding: 10,
              marginBottom: 10,
            },
            onClick: async () => {
              const ok = await svcSchedule({ ...doc, notif: true });
              upd((d) => ({ ...d, notif: ok }));
              toast(
                ok
                  ? "الإشعارات اتفعّلت ✓"
                  : window.Capacitor
                  ? "فعّل إذن الإشعارات للتطبيق من إعدادات الموبايل"
                  : "الإشعارات شغالة في تطبيق الأندرويد بس."
              );
            },
          },
          doc.notif ? "🔔 الإشعارات شغالة" : "🔔 فعّل الإشعارات"
        ),
        h(
          "div",
          { id: "car-svc", style: { scrollMarginTop: 80 } },
          h(CarService, { doc, upd, curOdo, toast, dueItems: svcDueItems(all) })
        ),
        lbl("🔔 المواعيد الجاية"),
        dueList.length === 0
          ? box(
              h(
                "div",
                {
                  style: {
                    fontSize: 12,
                    color: "var(--muted)",
                    lineHeight: 1.9,
                  },
                },
                "مفيش أي بند محدد له ميعاد جاي. لما تضيف صيانة، املا خانة «🎯 الميعاد الجاي عند (كم)» وهيظهر هنا تنبيه أوتوماتيك."
              )
            )
          : box(
              dueList.map((it, i) => {
                const color =
                  it.left == null
                    ? "var(--muted)"
                    : it.left <= 0
                    ? "var(--danger)"
                    : it.left <= 1000
                    ? "var(--warn)"
                    : "var(--ok)";
                const ed = editDue === it.id;
                return h(
                  "div",
                  {
                    key: it.id,
                    style: {
                      paddingBottom: 10,
                      marginBottom: i < dueList.length - 1 ? 10 : 0,
                      borderBottom:
                        i < dueList.length - 1
                          ? "1px solid var(--line)"
                          : "none",
                    },
                  },
                  h(
                    "div",
                    {
                      style: {
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 6,
                      },
                    },
                    h(
                      "span",
                      { style: { fontSize: 13, fontWeight: 800, flex: 1 } },
                      it.ic + " " + it.label
                    ),
                    it.left != null &&
                      h(
                        "span",
                        {
                          style: {
                            fontSize: 12,
                            fontWeight: 800,
                            color,
                            whiteSpace: "nowrap",
                          },
                        },
                        it.left <= 0
                          ? "⚠️ متأخر " + fmt(Math.abs(it.left), 0) + " كم"
                          : "باقي " + fmt(it.left, 0) + " كم"
                      ),
                    h(
                      "button",
                      {
                        onClick: () => {
                          setEditDue(ed ? null : it.id);
                          setEditVal(ed ? "" : String(it.dueKm));
                        },
                        style: {
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          fontSize: 14,
                          padding: "0 2px",
                        },
                        "aria-label": "تعديل",
                      },
                      "✏️"
                    )
                  ),
                  ed &&
                    h(
                      "div",
                      { style: { display: "flex", gap: 7, marginTop: 8 } },
                      h("input", {
                        type: "number",
                        inputMode: "numeric",
                        value: editVal,
                        onChange: (e) => setEditVal(e.target.value),
                      }),
                      h(
                        "button",
                        {
                          className: "btn btn-primary",
                          style: { padding: "0 16px" },
                          onClick: () => saveDue(it.id),
                        },
                        "حفظ"
                      )
                    ),
                  it.left != null &&
                    !ed &&
                    h(
                      "div",
                      { style: { marginTop: 8 } },
                      h(Bar, {
                        pct: curOdo
                          ? ((curOdo - (it.dueKm - 7000)) / 7000) * 100
                          : 0,
                        color,
                      })
                    )
                );
              })
            ),
        h(MonthNav, { m, setM }),
        h(
          "div",
          {
            style: {
              display: "flex",
              gap: 6,
              flexWrap: "wrap",
              marginBottom: 10,
            },
          },
          h(
            "button",
            {
              className:
                "chip" + (scope === "month" && flt === "all" ? " on" : ""),
              onClick: () => {
                setScope("month");
                setFlt("all");
              },
            },
            "الشهر ده (" + mCar.length + ")"
          ),
          h(
            "button",
            {
              className:
                "chip" + (scope === "all" && flt === "all" ? " on" : ""),
              onClick: () => {
                setScope("all");
                setFlt("all");
              },
            },
            "كل الفترة (" + all.length + ")"
          ),
          CAR_CATS.map((c) => {
            const n = base.filter((e) => e.cat === c[0]).length;
            return n
              ? h(
                  "button",
                  {
                    key: c[0],
                    className: "chip" + (flt === c[0] ? " on" : ""),
                    onClick: () => setFlt(c[0]),
                  },
                  c[2] + " " + c[1] + " (" + n + ")"
                )
              : null;
          })
        ),
        shown.length === 0
          ? h(Empty, {
              icon: "🚗",
              text:
                scope === "all"
                  ? "مفيش عمليات في التصنيف ده."
                  : "مفيش عمليات في الشهر ده.",
            })
          : h(
              "div",
              { className: "card", style: { padding: "4px 12px" } },
              shown.map((e, idx) => {
                const c = carCat(e.cat);
                const ed = editDue === "r" + e.id;
                const title = e.name || e.note;
                const sub =
                  [
                    e.date,
                    e.km ? fmt(e.km, 0) + " كم" : "",
                    e.name && e.note ? e.note : "",
                  ]
                    .filter(Boolean)
                    .join(" · ") +
                  paidLbl(e.paidBy) +
                  (e.dueKm ? " · 🎯 الميعاد عند " + fmt(e.dueKm, 0) : "");
                return h(
                  "div",
                  {
                    key: e.id,
                    style: {
                      borderTop: idx ? "1px solid var(--line)" : "none",
                      padding: "10px 0",
                    },
                  },
                  h(
                    "div",
                    {
                      style: { display: "flex", alignItems: "center", gap: 10 },
                    },
                    h("span", { style: { fontSize: 20 } }, c.ic),
                    h(
                      "div",
                      { style: { flex: 1, minWidth: 0 } },
                      h(
                        "div",
                        { style: { fontWeight: 800, fontSize: 13 } },
                        title || c.l
                      ),
                      h(
                        "div",
                        {
                          style: {
                            fontSize: 11,
                            color: "var(--muted)",
                            marginTop: 2,
                          },
                        },
                        sub
                      )
                    ),
                    h(
                      "span",
                      {
                        style: {
                          fontWeight: 900,
                          fontSize: 13,
                          color: c.c,
                          whiteSpace: "nowrap",
                        },
                      },
                      fmt(e.amount, 0) + " ج"
                    ),
                    h(
                      "button",
                      {
                        onClick: () => {
                          setEditDue(ed ? null : "r" + e.id);
                          setEditVal(ed ? "" : String(e.dueKm || ""));
                        },
                        style: {
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          fontSize: 14,
                          opacity: e.dueKm ? 1 : 0.5,
                        },
                        "aria-label": "الميعاد الجاي",
                      },
                      "🎯"
                    ),
                    h(
                      "button",
                      {
                        onClick: () => delEntry(e.id),
                        style: {
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          fontSize: 14,
                          opacity: 0.6,
                        },
                        "aria-label": "مسح",
                      },
                      "🗑️"
                    )
                  ),
                  ed &&
                    h(
                      "div",
                      { style: { display: "flex", gap: 7, marginTop: 8 } },
                      h("input", {
                        type: "number",
                        inputMode: "numeric",
                        placeholder: "الميعاد الجاي عند (كم)",
                        value: editVal,
                        onChange: (ev) => setEditVal(ev.target.value),
                      }),
                      h(
                        "button",
                        {
                          className: "btn btn-primary",
                          style: { padding: "0 16px" },
                          onClick: () => saveDue(e.id),
                        },
                        "حفظ"
                      )
                    )
                );
              })
            )
      );
    else if (view === "add")
      body = box([
        h(
          "div",
          {
            key: "h",
            style: { fontWeight: 900, fontSize: 14, marginBottom: 10 },
          },
          "إضافة صيانة"
        ),
        h(
          Field,
          { key: "a", label: "المبلغ" },
          h("input", {
            type: "number",
            inputMode: "decimal",
            value: form.amount,
            onChange: (e) => setForm((f) => ({ ...f, amount: e.target.value })),
            placeholder: "0",
            style: { fontSize: 22, fontWeight: 900 },
          })
        ),
        h(
          "div",
          {
            key: "c",
            style: {
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: 7,
              marginBottom: 12,
            },
          },
          CAR_CATS.map((c) =>
            h(
              "button",
              {
                key: c[0],
                type: "button",
                className: "chip" + (form.cat === c[0] ? " on" : ""),
                style: {
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 3,
                  padding: "9px 4px",
                  borderRadius: 14,
                  whiteSpace: "normal",
                  textAlign: "center",
                  fontSize: 12,
                },
                onClick: () => setForm((f) => ({ ...f, cat: c[0] })),
              },
              h("span", { style: { fontSize: 20 } }, c[2]),
              c[1]
            )
          )
        ),
        h(
          Field,
          { key: "d", label: "التاريخ" },
          h("input", {
            type: "date",
            value: form.date,
            onChange: (e) => setForm((f) => ({ ...f, date: e.target.value })),
          })
        ),
        h(
          Field,
          { key: "n", label: "التفاصيل" },
          h("input", {
            value: form.note,
            onChange: (e) => setForm((f) => ({ ...f, note: e.target.value })),
            placeholder: "مثلاً: تغيير زيت 10 آلاف",
            maxLength: 120,
          })
        ),
        h(
          Field,
          {
            key: "k",
            label: "🎯 الميعاد الجاي عند (كم) — اختياري",
            hint: "هيتحط عليه تنبيه لوحده في «المواعيد الجاية».",
          },
          h("input", {
            type: "number",
            inputMode: "numeric",
            value: form.dueKm,
            onChange: (e) => setForm((f) => ({ ...f, dueKm: e.target.value })),
            placeholder: "مثلاً 233130",
          })
        ),
        h(
          Field,
          { key: "p", label: "هتتخصم من مرتب مين؟" },
          h(
            "div",
            { style: { display: "flex", gap: 7 } },
            [["me", "👤 مرتبي"]]
              .concat(prof.familyName ? [["fam", "👥 " + prof.familyName]] : [])
              .concat([["save", "💰 من التحويش"]])
              .map(([k, l]) =>
                h(
                  "button",
                  {
                    key: k,
                    type: "button",
                    className: "chip" + (form.paidBy === k ? " on" : ""),
                    style: { flex: 1, padding: 9 },
                    onClick: () => setForm((f) => ({ ...f, paidBy: k })),
                  },
                  l
                )
              )
          )
        ),
        h(
          "button",
          {
            key: "s",
            className: "btn btn-primary",
            style: { width: "100%" },
            onClick: doAdd,
          },
          "إضافة ✓"
        ),
      ]);
    else if (view === "needs") {
      const list = cleanNeeds(needs),
        todo = list.filter((x) => !x.done),
        done = list.filter((x) => x.done);
      const flip = (id) =>
        setNeeds((n) =>
          n.map((x) => (x.id === id ? { ...x, done: !x.done } : x))
        );
      const row = (it) =>
        h(
          "div",
          {
            key: it.id,
            style: {
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 0",
              borderTop: "1px solid var(--line)",
            },
          },
          h(
            "div",
            {
              onClick: () => flip(it.id),
              style: {
                width: 22,
                height: 22,
                borderRadius: 99,
                flexShrink: 0,
                cursor: "pointer",
                background: it.done ? "var(--ok)" : "transparent",
                border:
                  "2px solid " + (it.done ? "var(--ok)" : "var(--danger)"),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: 12,
                fontWeight: 900,
              },
            },
            it.done ? "✓" : ""
          ),
          h(
            "span",
            {
              onClick: () => flip(it.id),
              style: {
                fontSize: 12.5,
                flex: 1,
                cursor: "pointer",
                color: it.done ? "var(--muted)" : "var(--text)",
                textDecoration: it.done ? "line-through" : "none",
              },
            },
            it.name
          ),
          h(
            "button",
            {
              onClick: () => {
                if (confirmDo("تمسح «" + it.name + "»؟"))
                  setNeeds((n) => n.filter((x) => x.id !== it.id));
              },
              style: {
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: 14,
                opacity: 0.6,
              },
              "aria-label": "مسح",
            },
            "🗑"
          )
        );
      const head = (key, text) =>
        h(
          "div",
          {
            key,
            style: { fontSize: 12.5, fontWeight: 900, margin: "8px 0 4px" },
          },
          text
        );
      body = box([
        h(
          "div",
          { key: "i", style: { display: "flex", gap: 8, marginBottom: 10 } },
          h("input", {
            value: newNeed,
            onChange: (e) => setNewNeed(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter") addNeed();
            },
            placeholder: "أضف احتياج جديد...",
            maxLength: 80,
          }),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { padding: "0 18px", fontSize: 18 },
              onClick: addNeed,
              "aria-label": "إضافة",
            },
            "+"
          )
        ),
        list.length === 0 &&
          h(
            "div",
            {
              key: "e",
              style: { fontSize: 12, color: "var(--muted)", padding: "10px 0" },
            },
            "لسه مفيش احتياجات. ضيف اللي ناقص في العربية."
          ),
        todo.length > 0 && head("th", "🔴 المطلوب (" + todo.length + ")"),
        todo.map(row),
        done.length > 0 && head("dh", "✅ اتعمل (" + done.length + ")"),
        done.map(row),
      ]);
    } else if (view === "ind")
      body = h(RideSection, {
        ind,
        petrolPrice,
        fuelType,
        upd,
        m,
        setM,
        toast,
      });
    else if (view === "stats") {
      const byMon = {};
      all.forEach((e) => {
        const k = monthOf(e.date);
        byMon[k] = byMon[k] || { total: 0, cnt: 0 };
        byMon[k].total += e.amount;
        byMon[k].cnt++;
      });
      const byY = {};
      all.forEach((e) => {
        const y = e.date.slice(0, 4);
        byY[y] = (byY[y] || 0) + e.amount;
      });
      const mKeys = Object.keys(byMon).sort().reverse();
      const maxM = Math.max(1, ...mKeys.map((k) => byMon[k].total));
      const top = mKeys
        .slice()
        .sort((a, b) => byMon[b].total - byMon[a].total)[0];
      body = h(
        "div",
        null,
        h(
          "div",
          { style: { display: "flex", gap: 8, marginBottom: 8 } },
          h(Stat, {
            label: "📊 متوسط الشهر",
            value: fmt(tAll / Math.max(1, mKeys.length), 0) + " ج",
            color: "var(--ok)",
          }),
          top &&
            h(Stat, {
              label: "🔥 أعلى شهر",
              value: fmt(byMon[top].total, 0) + " ج",
              sub: monthLabel(top),
              color: "var(--danger)",
            })
        ),
        lbl("🔧 حسب التصنيف"),
        box(
          CAR_CATS.map((c) => {
            const it = all.filter((e) => e.cat === c[0]);
            if (!it.length) return null;
            const t = sumBy(it);
            return h(
              "div",
              {
                key: c[0],
                onClick: () => {
                  setFlt(c[0]);
                  setScope("all");
                  setView("list");
                },
                style: { marginBottom: 11, cursor: "pointer" },
              },
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 5,
                    fontSize: 12,
                  },
                },
                h("span", null, c[2] + " " + c[1] + " (" + it.length + ")"),
                h(
                  "span",
                  { style: { textAlign: "left" } },
                  h("b", { style: { color: c[3] } }, fmt(t, 0) + " ج"),
                  h(
                    "span",
                    { style: { color: "var(--muted)", fontSize: 10 } },
                    " متوسط " + fmt(t / it.length, 0)
                  )
                )
              ),
              h(Bar, { pct: tAll ? (t / tAll) * 100 : 0, color: c[3] })
            );
          })
        ),
        lbl("📅 حسب الشهر"),
        box(
          mKeys.map((k) =>
            h(
              "div",
              {
                key: k,
                style: {
                  padding: "7px 0",
                  borderBottom: "1px solid var(--line)",
                },
              },
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 4,
                    fontSize: 12,
                  },
                },
                h(
                  "span",
                  { style: { fontWeight: k === m ? 900 : 600 } },
                  monthLabel(k)
                ),
                h(
                  "span",
                  null,
                  h("b", null, fmt(byMon[k].total, 0) + " ج"),
                  h(
                    "span",
                    { style: { color: "var(--muted)", fontSize: 10 } },
                    " (" + byMon[k].cnt + " عملية)"
                  )
                )
              ),
              h(Bar, { pct: (byMon[k].total / maxM) * 100 })
            )
          )
        ),
        lbl("📆 ملخص السنوات"),
        box(
          Object.entries(byY)
            .sort()
            .map(([y, v]) =>
              h(
                "div",
                {
                  key: y,
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "7px 0",
                    borderBottom: "1px solid var(--line)",
                  },
                },
                h("span", { style: { fontWeight: 800 } }, "📅 " + y),
                h("b", null, fmt(v, 0) + " ج")
              )
            )
        ),
        box([
          h(
            "div",
            {
              key: "t",
              style: { fontWeight: 900, fontSize: 14, marginBottom: 8 },
            },
            "🤖 تحليل بالذكاء الاصطناعي"
          ),
          doc.ai &&
            h(
              "div",
              {
                key: "x",
                style: {
                  fontSize: 13,
                  lineHeight: 2,
                  whiteSpace: "pre-wrap",
                  marginBottom: 10,
                },
              },
              doc.ai.text
            ),
          h(
            "button",
            {
              key: "b",
              className: "btn btn-ghost",
              style: { width: "100%" },
              disabled: aiBusy,
              onClick: analyze,
            },
            aiBusy ? "بيحلّل…" : doc.ai ? "حلّل تاني" : "حلّل مصاريف العربية"
          ),
        ])
      );
    }
    return h(
      "div",
      { className: "fade" },
      prof.carName &&
        h(
          "div",
          {
            style: {
              fontSize: 13,
              color: "var(--muted)",
              marginBottom: 8,
              fontWeight: 700,
            },
          },
          "🚘 " + prof.carName
        ),
      tabBar,
      topCards,
      body,
      toastNode
    );
  }

  // ── النقل الذكي (إندرايف / أوبر): أوردرات وبنزين وضريبة ونفخ كاوتش ──
  function RideSection({ ind, petrolPrice, fuelType = FUEL_DEFAULT, upd, m, setM, toast, }) {
    const [view, setView] = useState("month");
    const [f, setF] = useState({
      type: "order",
      amount: "",
      date: todayStr(),
      note: "",
      liters: "",
      km: "",
    });
    const summarize = (list) => {
      const o = {
        orders: 0,
        rev: 0,
        petrol: 0,
        fills: 0,
        tax: 0,
        tire: 0,
        liters: 0,
        km: 0,
        entries: list,
      };
      list.forEach((e) => {
        if (e.type === "order") {
          o.orders += e.count || 1;
          o.rev += e.amount;
        } else if (e.type === "tax") o.tax += e.amount;
        else if (e.type === "tire") o.tire += e.amount;
        else {
          o.petrol += e.amount;
          o.fills++;
          if (e.liters && e.km) {
            o.liters += e.liters;
            o.km += e.km;
          }
        }
      });
      o.net = o.rev - o.petrol - o.tax - o.tire;
      return o;
    };
    const byM = useMemo(() => {
      const g = {};
      ind.forEach((e) => {
        (g[monthOf(e.date)] = g[monthOf(e.date)] || []).push(e);
      });
      return g;
    }, [ind]);
    const months = Object.keys(byM).sort().reverse();
    const cur = summarize(byM[m] || []);
    const grand = summarize(ind);
    const doAdd = () => {
      const a = num(f.amount);
      if (!(a > 0)) return toast("اكتب المبلغ.");
      const e = {
        id: uid8(),
        type: f.type,
        amount: a,
        date: f.date,
        note: f.note.trim(),
      };
      if (f.type === "petrol") {
        e.liters = num(f.liters) > 0 ? num(f.liters) : 0;
        e.km = num(f.km) > 0 ? num(f.km) : 0;
        e.price = Number(petrolPrice) || 0;
      }
      upd((d) => ({ ...d, ind: [e, ...d.ind] }));
      setF((x) => ({ ...x, amount: "", note: "", liters: "", km: "" }));
      setM(monthOf(f.date));
      setView("month");
      toast("اتضاف ✓");
    };
    const del = (id) => {
      if (confirmDo("تحذف العملية دي؟"))
        upd((d) => ({ ...d, ind: d.ind.filter((e) => e.id !== id) }));
    };
    const rate = (l, k) => (l > 0 ? (k / l).toFixed(1) : "0.0");
    const sc = (l, v, c) =>
      h(
        "div",
        {
          className: "card",
          style: {
            padding: 12,
            background: "color-mix(in srgb," + c + " 12%, var(--card))",
          },
        },
        h(
          "div",
          { style: { fontSize: 11, color: "var(--muted)", fontWeight: 700 } },
          l
        ),
        h("div", { style: { fontSize: 18, fontWeight: 900, marginTop: 4 } }, v)
      );
    const tabsRow = h(
      "div",
      { style: { display: "flex", gap: 7, marginBottom: 12 } },
      [
        ["month", "الشهر الحالي"],
        ["add", "➕ أضف"],
        ["all", "كل الشهور"],
      ].map(([k, l]) =>
        h(
          "button",
          {
            key: k,
            className: "chip" + (view === k ? " on" : ""),
            style: { flex: 1 },
            onClick: () => setView(k),
          },
          l
        )
      )
    );
    let body;
    if (view === "month") {
      const pe = cur.entries.filter(
        (e) => e.type === "petrol" && e.liters && e.km
      );
      body = h(
        "div",
        null,
        h(MonthNav, { m, setM }),
        h(
          "div",
          { style: { fontWeight: 900, fontSize: 15, margin: "2px 2px 9px" } },
          "🛺 النقل الذكي — " + MONTHS_AR[+m.slice(5, 7) - 1]
        ),
        h(
          "div",
          {
            style: {
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
              marginBottom: 10,
            },
          },
          sc(
            "الأوردرات (" + cur.orders + ")",
            fmt(cur.rev, 0) + " ج",
            "#d99a1d"
          ),
          sc(
            "البنزين (" + cur.fills + ")",
            fmt(cur.petrol, 0) + " ج",
            "#d6453d"
          ),
          sc("ضريبة / عمولة", fmt(cur.tax, 0) + " ج", "#7c5cd6"),
          sc("نفخ كاوتش", fmt(cur.tire, 0) + " ج", "#2f7fd1")
        ),
        h(
          "div",
          {
            className: "card",
            style: { marginBottom: 10, textAlign: "center" },
          },
          h(
            "div",
            { style: { fontSize: 11, color: "var(--muted)", fontWeight: 700 } },
            "الصافي"
          ),
          h(
            "div",
            {
              style: {
                fontSize: 24,
                fontWeight: 900,
                color: cur.net >= 0 ? "var(--ok)" : "var(--danger)",
              },
            },
            fmt(cur.net, 0) + " ج"
          )
        ),
        pe.length > 0 &&
          h(
            "div",
            { className: "card", style: { marginBottom: 10 } },
            h(
              "div",
              { style: { fontWeight: 900, fontSize: 13, marginBottom: 8 } },
              "⚡ معدل استهلاك البنزين — الشهر ده"
            ),
            h(
              "div",
              {
                style: {
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                  marginBottom: 6,
                },
              },
              h("span", { style: { color: "var(--muted)" } }, "المتوسط"),
              h("b", null, rate(cur.liters, cur.km) + " كم/لتر")
            ),
            pe
              .slice()
              .reverse()
              .map((e, i) =>
                h(
                  "div",
                  {
                    key: e.id || i,
                    style: {
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11,
                      padding: "4px 0",
                      borderTop: "1px solid var(--line)",
                    },
                  },
                  h(
                    "span",
                    { style: { color: "var(--muted)" } },
                    e.date + " · " + e.km + " كم · " + e.liters + " لتر"
                  ),
                  h("b", null, rate(e.liters, e.km) + " كم/لتر")
                )
              )
          ),
        h(
          "div",
          {
            style: {
              fontSize: 12,
              color: "var(--muted)",
              fontWeight: 800,
              margin: "4px 2px 7px",
            },
          },
          "عمليات الشهر (" + cur.entries.length + ")"
        ),
        cur.entries.length === 0
          ? h(Empty, { icon: "🛺", text: "مفيش عمليات هذا الشهر" })
          : h(
              "div",
              { className: "card", style: { padding: "4px 12px" } },
              cur.entries
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((e, i) =>
                  h(
                    "div",
                    {
                      key: e.id || i,
                      style: {
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "9px 0",
                        borderTop: i ? "1px solid var(--line)" : "none",
                      },
                    },
                    h(
                      "span",
                      { style: { fontSize: 19 } },
                      (IND_TYPES[e.type] || ["💰"])[0]
                    ),
                    h(
                      "div",
                      { style: { flex: 1 } },
                      h(
                        "div",
                        { style: { fontWeight: 800, fontSize: 13 } },
                        (IND_TYPES[e.type] || [0, e.type])[1] +
                          (e.count > 1 ? " (" + e.count + ")" : "")
                      ),
                      h(
                        "div",
                        { style: { fontSize: 11, color: "var(--muted)" } },
                        e.date + (e.note ? " · " + e.note : "")
                      )
                    ),
                    h(
                      "b",
                      {
                        style: {
                          color:
                            e.type === "order" ? "var(--ok)" : "var(--text)",
                        },
                      },
                      fmt(e.amount, 0) + " ج"
                    ),
                    h(
                      "button",
                      {
                        onClick: () => del(e.id),
                        style: {
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          opacity: 0.6,
                        },
                        "aria-label": "مسح",
                      },
                      "🗑️"
                    )
                  )
                )
            )
      );
    } else if (view === "add") {
      const t = f.type;
      body = h(
        "div",
        { className: "card" },
        h(
          "div",
          { style: { fontWeight: 900, fontSize: 14, marginBottom: 10 } },
          "إضافة عملية جديدة"
        ),
        h(
          "div",
          {
            style: {
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 7,
              marginBottom: 12,
            },
          },
          Object.entries(IND_TYPES).map(([k, mt]) =>
            h(
              "button",
              {
                key: k,
                type: "button",
                className: "chip" + (t === k ? " on" : ""),
                style: { padding: 10 },
                onClick: () => setF((x) => ({ ...x, type: k })),
              },
              mt[0] + " " + mt[1]
            )
          )
        ),
        t === "petrol" &&
          h(
            Field,
            { label: "بتفوّل إيه؟" },
            h(
              "select",
              {
                value: fuelType,
                onChange: (e) =>
                  upd((d) => ({ ...d, fuelType: e.target.value })),
              },
              Object.keys(FUEL_PRICES).map((k) =>
                h(
                  "option",
                  { key: k, value: k },
                  FUEL_LABEL(k) + " — " + FUEL_PRICES[k] + " ج"
                )
              )
            )
          ),
        t === "petrol" &&
          h(
            Field,
            { label: "سعر اللتر (ج)", hint: "بيتغير لوحده حسب نوع الوقود" },
            h("input", {
              type: "number",
              value: petrolPrice,
              readOnly: true,
              tabIndex: -1,
              "aria-readonly": "true",
              style: { opacity: 0.85 },
            })
          ),
        t === "petrol" &&
          h(
            Field,
            { label: "عدد اللترات" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: f.liters,
              onChange: (e) => {
                const l = e.target.value;
                setF((x) => ({
                  ...x,
                  liters: l,
                  amount:
                    num(l) > 0 && num(petrolPrice) > 0
                      ? String(
                          Math.round(num(l) * num(petrolPrice) * 100) / 100
                        )
                      : x.amount,
                }));
              },
              placeholder: "مثلاً: 10",
            })
          ),
        t === "petrol" &&
          h(
            Field,
            { label: "كيلومترات التفويلة دي" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: f.km,
              onChange: (e) => setF((x) => ({ ...x, km: e.target.value })),
              placeholder: "مثلاً: 100",
            })
          ),
        t === "petrol" &&
          num(f.liters) > 0 &&
          num(f.km) > 0 &&
          h(
            "div",
            {
              style: {
                fontSize: 13,
                fontWeight: 800,
                color: "var(--ok)",
                margin: "-4px 0 12px",
              },
            },
            "⚡ معدل الاستهلاك: " +
              (num(f.km) / num(f.liters)).toFixed(1) +
              " كم/لتر"
          ),
        h(
          Field,
          { label: t === "petrol" ? "المبلغ الإجمالي (ج)" : "المبلغ (ج)" },
          h("input", {
            type: "number",
            inputMode: "decimal",
            value: f.amount,
            onChange: (e) => setF((x) => ({ ...x, amount: e.target.value })),
            placeholder: t === "order" ? "مثلاً: 150" : "مثلاً: 305",
            style: { fontSize: 20, fontWeight: 900 },
          })
        ),
        h(
          Field,
          { label: "التاريخ" },
          h("input", {
            type: "date",
            value: f.date,
            onChange: (e) => setF((x) => ({ ...x, date: e.target.value })),
          })
        ),
        h(
          Field,
          { label: "ملاحظة (اختياري)" },
          h("input", {
            value: f.note,
            onChange: (e) => setF((x) => ({ ...x, note: e.target.value })),
            placeholder: "مثلاً: رحلة مدينة نصر",
            maxLength: 80,
          })
        ),
        h(
          "button",
          {
            className: "btn btn-primary",
            style: { width: "100%" },
            onClick: doAdd,
          },
          IND_TYPES[t][0] + " إضافة " + IND_TYPES[t][1]
        )
      );
    } else {
      const pm = {};
      ind
        .filter((e) => e.type === "petrol" && e.liters && e.km)
        .forEach((e) => {
          const k = monthOf(e.date);
          pm[k] = pm[k] || { l: 0, k: 0 };
          pm[k].l += e.liters;
          pm[k].k += e.km;
        });
      const pk = Object.keys(pm).sort().reverse();
      body = h(
        "div",
        null,
        h(
          "div",
          {
            style: {
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 8,
              marginBottom: 10,
            },
          },
          sc("إجمالي الإيرادات", fmt(grand.rev, 0), "#d99a1d"),
          sc("إجمالي البنزين", fmt(grand.petrol, 0), "#d6453d"),
          sc("عدد الأوردرات", grand.orders, "#7c5cd6")
        ),
        pk.length > 0 &&
          h(
            "div",
            { className: "card", style: { marginBottom: 10 } },
            h(
              "div",
              { style: { fontWeight: 900, fontSize: 13, marginBottom: 8 } },
              "⚡ معدل استهلاك البنزين لكل شهر"
            ),
            pk.map((k) =>
              h(
                "div",
                {
                  key: k,
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    padding: "5px 0",
                    borderTop: "1px solid var(--line)",
                  },
                },
                h("span", { style: { color: "var(--muted)" } }, monthLabel(k)),
                h("b", null, rate(pm[k].l, pm[k].k) + " كم/لتر")
              )
            )
          ),
        months.map((k) => {
          const d = summarize(byM[k]);
          return h(
            "div",
            { key: k, className: "card", style: { marginBottom: 9 } },
            h(
              "div",
              {
                style: {
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 8,
                  fontSize: 13,
                },
              },
              h("b", null, monthLabel(k)),
              h(
                "span",
                { style: { color: "var(--muted)", fontSize: 11 } },
                d.orders + " أوردر · " + d.fills + " بنزين"
              )
            ),
            h(
              "div",
              { style: { display: "flex", gap: 8, textAlign: "center" } },
              [
                ["إيرادات", d.rev, "var(--text)"],
                ["بنزين", d.petrol, "var(--text)"],
                ["الصافي", d.net, d.net >= 0 ? "var(--ok)" : "var(--danger)"],
              ].map(([l, v, c]) =>
                h(
                  "div",
                  { key: l, style: { flex: 1 } },
                  h(
                    "div",
                    { style: { fontSize: 10, color: "var(--muted)" } },
                    l
                  ),
                  h("div", { style: { fontWeight: 900, color: c } }, fmt(v, 0))
                )
              )
            ),
            (d.tax > 0 || d.tire > 0) &&
              h(
                "div",
                {
                  style: { fontSize: 11, color: "var(--muted)", marginTop: 7 },
                },
                (d.tax > 0 ? "🧾 ضريبة: " + fmt(d.tax, 0) + " ج " : "") +
                  (d.tire > 0 ? "🛞 نفخ: " + fmt(d.tire, 0) + " ج" : "")
              )
          );
        })
      );
    }
    return h("div", null, tabsRow, body);
  }

  // ══════════════════════════════════════════════════════════════
  // وزني وتخسيسي
  // ══════════════════════════════════════════════════════════════
  function compressImage(file, maxSide, q) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const r = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * r);
        c.height = Math.round(img.height * r);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(
          (b) => (b ? res(b) : rej(new Error("تعذّر معالجة الصورة"))),
          "image/jpeg",
          q
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        rej(new Error("الصورة دي مش مدعومة"));
      };
      img.src = url;
    });
  }
  async function uploadPhoto(blob) {
    const fd = new FormData();
    fd.append("file", blob);
    fd.append("upload_preset", CLD_PRESET);
    fd.append("folder", "allinone");
    const r = await fetch(
      "https://api.cloudinary.com/v1_1/" + CLD_CLOUD + "/image/upload",
      { method: "POST", body: fd }
    );
    const j = await r.json();
    if (!r.ok || !j.secure_url)
      throw new Error((j.error && j.error.message) || "فشل رفع الصورة");
    return j.secure_url;
  }
  const blobToB64 = (b) =>
    new Promise((res, rej) => {
      const f = new FileReader();
      f.onload = () => res(String(f.result).split(",")[1]);
      f.onerror = rej;
      f.readAsDataURL(b);
    });
  async function askAI(prompt, imageBlob) {
    const {
      data: { session },
    } = await sb.auth.getSession();
    if (!session) throw new Error("سجّل دخولك الأول");
    const body = { prompt };
    if (imageBlob)
      body.image = { mime: "image/jpeg", data: await blobToB64(imageBlob) };
    const r = await fetch(AI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + session.access_token,
      },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "حصلت مشكلة في التحليل");
    return j.text || j.answer || "";
  }
  const bmiOf = (kg, cm) => (kg && cm ? kg / Math.pow(cm / 100, 2) : null);
  const bmiLabel = (b) =>
    b < 18.5
      ? "أقل من الطبيعي"
      : b < 25
      ? "طبيعي"
      : b < 30
      ? "زيادة وزن"
      : "سمنة";

  const INB_FIELDS = [
    ["weight", "الوزن", "كجم", 0],
    ["bmi", "مؤشر كتلة الجسم", "", -1],
    ["fatPct", "دهون الجسم", "%", -1],
    ["waterPct", "كمية الماء", "%", 0],
    ["skeletalPct", "الهيكل العظمي والعضلات", "%", 1],
    ["bonePct", "العظم", "%", 0],
    ["proteinPct", "البروتين", "%", 1],
    ["musclePct", "العضلات", "%", 1],
    ["visceral", "مؤشر الدهون الحشوية", "", -1],
    ["leanKg", "كتلة الجسم النحيل", "كجم", 1],
    ["bmr", "معدل الحرق BMR", "كيلوكالوري", 0],
    ["amr", "AMR", "كيلوكالوري", 0],
    ["score", "نتيجة الجسم", "", 1],
    ["bodyAge", "عمر الجسم", "سنة", -1],
  ];
  function parseInbodyJson(t) {
    const m = /\{[\s\S]*\}/.exec(t || "");
    if (!m) return null;
    try {
      const o = JSON.parse(m[0]);
      const v = {};
      INB_FIELDS.forEach(([k]) => {
        const n = parseFloat(
          String(o[k] == null ? "" : o[k])
            .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
            .replace(/[^\d.\-]/g, "")
        );
        if (isFinite(n)) v[k] = n;
      });
      return v;
    } catch (e) {
      return null;
    }
  }
  async function sideBySide(urlA, urlB, labA, labB) {
    const load = (u) =>
      new Promise((res, rej) => {
        const i = new Image();
        i.crossOrigin = "anonymous";
        i.onload = () => res(i);
        i.onerror = () => rej(new Error("معرفتش أحمّل الصورة"));
        i.src = u;
      });
    const [a, b] = await Promise.all([load(urlA), load(urlB)]);
    const H = 800,
      wa = Math.round((a.width * H) / a.height),
      wb = Math.round((b.width * H) / b.height);
    const c = document.createElement("canvas");
    c.width = wa + wb + 12;
    c.height = H + 44;
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(a, 0, 44, wa, H);
    x.drawImage(b, wa + 12, 44, wb, H);
    x.fillStyle = "#000";
    x.font = "bold 26px sans-serif";
    x.textAlign = "center";
    x.fillText(labA, wa / 2, 31);
    x.fillText(labB, wa + 12 + wb / 2, 31);
    return new Promise((r) => c.toBlob(r, "image/jpeg", 0.8));
  }
  function AnalysisList({ items, onDel }) {
    const [open, setOpen] = useState({});
    if (!items.length) return null;
    const ic = { trend: "📈", photo: "📸", compare: "🔀", inbody: "📊" };
    return h(
      "div",
      { style: { marginBottom: 12 } },
      h(
        "div",
        { style: { fontWeight: 900, fontSize: 14, marginBottom: 8 } },
        "🗂️ تحليلاتي المحفوظة"
      ),
      items.map((a) =>
        h(
          "div",
          {
            key: a.id,
            className: "card",
            style: { padding: 0, marginBottom: 7, overflow: "hidden" },
          },
          h(
            "div",
            {
              onClick: () => setOpen({ ...open, [a.id]: !open[a.id] }),
              style: {
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "11px 13px",
                cursor: "pointer",
              },
            },
            h("span", null, ic[a.kind] || "✨"),
            h(
              "div",
              { style: { flex: 1, minWidth: 0 } },
              h("div", { style: { fontWeight: 800, fontSize: 13 } }, a.title),
              h(
                "div",
                { style: { fontSize: 11, color: "var(--muted)" } },
                new Date(a.at).toLocaleDateString("ar-EG", {
                  day: "numeric",
                  month: "long",
                })
              )
            ),
            h(
              "span",
              { style: { fontSize: 11, color: "var(--muted)" } },
              open[a.id] ? "▲" : "▼"
            )
          ),
          open[a.id] &&
            h(
              "div",
              {
                style: {
                  padding: "0 13px 13px",
                  borderTop: "1px solid var(--line)",
                },
              },
              h(
                "div",
                {
                  style: {
                    fontSize: 13,
                    lineHeight: 2,
                    whiteSpace: "pre-wrap",
                    marginTop: 8,
                  },
                },
                a.text
              ),
              a.id !== "legacy" &&
                h(
                  "button",
                  {
                    className: "btn btn-danger",
                    style: { marginTop: 8, padding: "6px 12px", fontSize: 12 },
                    onClick: () => onDel(a.id),
                  },
                  "🗑 مسح"
                )
            )
        )
      )
    );
  }

  function WeightChart({ pts, goal }) {
    if (pts.length < 2) return null;
    const W = 320,
      H = 130,
      P = 14;
    const vals = pts.map((p) => p.kg).concat(goal ? [goal] : []);
    const lo = Math.min(...vals) - 1,
      hi = Math.max(...vals) + 1;
    const x = (i) => P + (i * (W - 2 * P)) / (pts.length - 1);
    const y = (v) => H - P - ((v - lo) / (hi - lo)) * (H - 2 * P);
    const path = pts
      .map(
        (p, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.kg).toFixed(1)
      )
      .join(" ");
    return h(
      "svg",
      {
        viewBox: "0 0 " + W + " " + H,
        style: { width: "100%", height: "auto", direction: "ltr" },
        role: "img",
        "aria-label": "رسم الوزن",
      },
      h(
        "defs",
        null,
        h(
          "linearGradient",
          { id: "wg", x1: 0, x2: 1 },
          h("stop", { offset: "0", stopColor: "var(--accent2)" }),
          h("stop", { offset: "1", stopColor: "var(--accent)" })
        )
      ),
      goal
        ? h(
            "g",
            null,
            h("line", {
              x1: P,
              x2: W - P,
              y1: y(goal),
              y2: y(goal),
              stroke: "var(--warn)",
              strokeDasharray: "4 4",
              strokeWidth: 1.2,
            }),
            h(
              "text",
              {
                x: W - P,
                y: y(goal) - 4,
                fontSize: 9,
                fill: "var(--warn)",
                textAnchor: "end",
              },
              "الهدف " + goal
            )
          )
        : null,
      h("path", {
        d: path,
        fill: "none",
        stroke: "url(#wg)",
        strokeWidth: 2.6,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      }),
      pts.map((p, i) =>
        h("circle", {
          key: i,
          cx: x(i),
          cy: y(p.kg),
          r: 3.2,
          fill: "var(--accent)",
        })
      ),
      h(
        "text",
        { x: P, y: 10, fontSize: 9, fill: "var(--muted)" },
        fmt(hi - 1, 1)
      ),
      h(
        "text",
        { x: P, y: H - 2, fontSize: 9, fill: "var(--muted)" },
        fmt(lo + 1, 1)
      )
    );
  }

  function WeightModule({ prof }) {
    const { get, set } = useData();
    const doc = get("weight", { entries: [] });
    const entries = (doc.entries || [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));
    const [sheet, setSheet] = useState(false);
    const [kg, setKg] = useState("");
    const [date, setDate] = useState(todayStr());
    const [note, setNote] = useState("");
    const [file, setFile] = useState(null);
    const [busy, setBusy] = useState(false);
    const [view, setView] = useState(null); // entry للعرض
    const [aiBusy, setAiBusy] = useState(false);
    const [cmpMode, setCmpMode] = useState(false);
    const [cmpSel, setCmpSel] = useState([]);
    const [ib, setIb] = useState(null); // { date, file, vals, photo, step }
    const [ibCmp, setIbCmp] = useState({ a: "", b: "" });
    const [toast, toastNode] = useToast();
    const inbody = (doc.inbody || [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));
    const addAn = (kind, title, text) =>
      set("weight", (d) => ({
        ...(d || {}),
        analyses: [
          { id: uid8(), kind, title, text, at: Date.now() },
          ...((d && d.analyses) || []),
        ].slice(0, 60),
      }));
    const delAn = (id) =>
      set("weight", (d) => ({
        ...d,
        analyses: (d.analyses || []).filter((x) => x.id !== id),
      }));
    const anItems =
      doc.analyses && doc.analyses.length
        ? doc.analyses
        : doc.trendAi
        ? [
            {
              id: "legacy",
              kind: "trend",
              title: "تحليل التقدّم",
              text: doc.trendAi.text,
              at: doc.trendAi.at,
            },
          ]
        : [];
    const last = entries[entries.length - 1],
      first = entries[0];
    const diff = last && first && last !== first ? last.kg - first.kg : 0;
    const bmi = last ? bmiOf(last.kg, prof.heightCm) : null;
    const goal = prof.goalKg;
    const toGo = goal && last ? last.kg - goal : null;
    const open = () => {
      setKg(last ? String(last.kg) : "");
      setDate(todayStr());
      setNote("");
      setFile(null);
      setSheet(true);
    };
    const save = async () => {
      const k = num(kg);
      if (!(k > 20 && k < 400)) return toast("اكتب وزن صحيح.");
      setBusy(true);
      let photo = null;
      try {
        if (file) {
          const b = await compressImage(file, 1000, 0.8);
          photo = await uploadPhoto(b);
        }
      } catch (e) {
        setBusy(false);
        return toast("الصورة: " + e.message);
      }
      set("weight", (d) => ({
        ...(d || {}),
        entries: [
          ...((d && d.entries) || []),
          {
            id: uid8(),
            date,
            kg: Math.round(k * 10) / 10,
            note: note.trim(),
            photo,
          },
        ],
      }));
      setBusy(false);
      setSheet(false);
      toast("اتسجّل ✓");
    };
    const del = (id) => {
      if (
        confirmDo("تمسح القياس ده؟ (الصورة هتفضل مخزّنة عندنا لكن مش هتظهر)")
      ) {
        set("weight", (d) => ({
          ...d,
          entries: d.entries.filter((e) => e.id !== id),
        }));
        setView(null);
      }
    };
    const trendText = () =>
      entries
        .slice(-12)
        .map((e) => e.date + ": " + e.kg + " كجم")
        .join("\n");
    const baseRules =
      "اتكلم بالعامية المصرية بأسلوب لطيف ومشجّع من غير جلد للذات. ده مش تشخيص طبي ومتدّيش أرقام سعرات أو أدوية. خلّي الرد في حدود 6 أسطر ومقسّم لنقط قصيرة. في الآخر جملة قصيرة إن استشارة دكتور/أخصائي تغذية أهم لو في حالة صحية.";
    const analyzeTrend = async () => {
      if (entries.length < 2) return toast("سجّل قياسين على الأقل.");
      setAiBusy(true);
      try {
        const t = await askAI(
          "أنا بتابع وزني. الطول: " +
            (prof.heightCm || "غير معروف") +
            " سم، الهدف: " +
            (goal || "غير محدد") +
            " كجم. القياسات:\n" +
            trendText() +
            "\nحلّل التقدّم، ووضّح الاتجاه، ونصيحة عملية بسيطة للأسبوع الجاي.\n" +
            baseRules
        );
        addAn("trend", "تحليل التقدّم • " + dayLabel(todayStr()), t);
      } catch (e) {
        toast(e.message);
      }
      setAiBusy(false);
    };
    const analyzePhoto = async (e) => {
      setAiBusy(true);
      try {
        const r = await fetch(
          e.photo.replace("/upload/", "/upload/w_900,q_auto/")
        );
        const blob = await r.blob();
        const prev = entries.filter((x) => x.date < e.date).slice(-1)[0];
        const t = await askAI(
          "دي صورة تقدّمي في رحلة التخسيس بتاريخ " +
            e.date +
            " ووزني وقتها " +
            e.kg +
            " كجم" +
            (prev ? "، وآخر قياس قبلها كان " + prev.kg + " كجم" : "") +
            ". علّق على اللي باين من وضعية الجسم والتقدّم العام بشكل إيجابي وواقعي، ومتحاولش تحدد نسب دهون أو أمراض.\n" +
            baseRules,
          blob
        );
        set("weight", (d) => ({
          ...d,
          entries: d.entries.map((x) => (x.id === e.id ? { ...x, ai: t } : x)),
        }));
        addAn("photo", "تحليل صورة " + e.date + " (" + e.kg + " كجم)", t);
        setView((v) => (v && v.id === e.id ? { ...v, ai: t } : v));
      } catch (er) {
        toast(er.message);
      }
      setAiBusy(false);
    };
    const comparePhotos = async () => {
      const [a, b] = cmpSel
        .map((id) => entries.find((e) => e.id === id))
        .sort((x, y) => x.date.localeCompare(y.date));
      setAiBusy(true);
      try {
        const blob = await sideBySide(
          a.photo.replace("/upload/", "/upload/w_600,q_auto/"),
          b.photo.replace("/upload/", "/upload/w_600,q_auto/"),
          a.date + " • " + a.kg + " كجم",
          b.date + " • " + b.kg + " كجم"
        );
        const t = await askAI(
          "دي صورتين جنب بعض لنفس الشخص في رحلة التخسيس. الشمال أقدم (" +
            a.date +
            "، " +
            a.kg +
            " كجم) واليمين أحدث (" +
            b.date +
            "، " +
            b.kg +
            " كجم). قارن بينهم بدقة: التغيّر في الكرش والوسط والصدر والكتف والوش والوضعية، وإيه اللي اتحسّن وإيه اللي محتاج شغل. " +
            baseRules,
          blob
        );
        addAn("compare", "مقارنة صور: " + a.date + " ↔ " + b.date, t);
        toast("اتحفظ التحليل ✓");
        setCmpMode(false);
        setCmpSel([]);
      } catch (er) {
        toast(er.message);
      }
      setAiBusy(false);
    };
    const ibExtract = async () => {
      if (!ib.file) return toast("اختار صورة التقرير الأول.");
      setAiBusy(true);
      try {
        const blob = await compressImage(ib.file, 1400, 0.85);
        const t = await askAI(
          'دي صورة تقرير تحليل جسم (InBody / ميزان ذكي). استخرج الأرقام وارجع JSON فقط من غير أي شرح ولا علامات ```، بالمفاتيح دي بالظبط والأرقام بالإنجليزية (null لو مش ظاهر): {"weight":الوزن كجم,"bmi":مؤشر كتلة الجسم,"fatPct":دهون الجسم %,"waterPct":كمية الماء %,"skeletalPct":الهيكل العظمي والعضلات %,"bonePct":العظم %,"proteinPct":البروتين %,"musclePct":العضلات %,"visceral":مؤشر الدهون,"leanKg":كتلة الجسم النحيل كجم,"bmr":نسبة كتلة الجسم/BMR كيلوكالوري,"amr":AMR كيلوكالوري,"score":نتيجة الجسم,"bodyAge":عمر الجسم}',
          blob
        );
        const v = parseInbodyJson(t);
        if (!v || !Object.keys(v).length)
          throw new Error(
            "معرفتش أقرأ الأرقام، جرّب صورة أوضح أو دخّلها يدوي."
          );
        setIb((x) => ({
          ...x,
          vals: Object.fromEntries(
            Object.entries(v).map(([k, n]) => [k, String(n)])
          ),
          blob,
        }));
      } catch (er) {
        toast(er.message);
      }
      setAiBusy(false);
    };
    const ibSave = async () => {
      const v = {};
      INB_FIELDS.forEach(([k]) => {
        const n = num(ib.vals[k] == null ? "" : ib.vals[k]);
        if (isFinite(n)) v[k] = n;
      });
      if (!Object.keys(v).length) return toast("اكتب رقم واحد على الأقل.");
      setBusy(true);
      let photo = null;
      try {
        if (ib.blob) photo = await uploadPhoto(ib.blob);
      } catch (e) {}
      set("weight", (d) => ({
        ...(d || {}),
        inbody: [
          ...((d && d.inbody) || []),
          { id: uid8(), date: ib.date, photo, v },
        ],
      }));
      setBusy(false);
      setIb(null);
      toast("اتحفظ التقرير ✓");
    };
    const ibRows = (A, B) =>
      INB_FIELDS.filter(([k]) => A.v[k] != null || B.v[k] != null).map(
        ([k, l, u, dir]) => {
          const x = A.v[k],
            y = B.v[k],
            d = x != null && y != null ? Math.round((y - x) * 10) / 10 : null;
          return { k, l, u, dir, x, y, d };
        }
      );
    const ibA =
        inbody.find((r) => r.id === ibCmp.a) || inbody[inbody.length - 2],
      ibB = inbody.find((r) => r.id === ibCmp.b) || inbody[inbody.length - 1];
    const ibAnalyze = async () => {
      setAiBusy(true);
      try {
        const rows = ibRows(ibA, ibB);
        const t = await askAI(
          "عندي تقريرين تحليل جسم (InBody) لنفس الشخص. الأول بتاريخ " +
            ibA.date +
            " والتاني بتاريخ " +
            ibB.date +
            ". الأرقام (الأول → التاني):\n" +
            rows
              .map(
                (r) =>
                  r.l +
                  ": " +
                  (r.x != null ? r.x : "؟") +
                  " → " +
                  (r.y != null ? r.y : "؟") +
                  " " +
                  r.u
              )
              .join("\n") +
            "\nحلّل: إيه اللي اتحسّن وإيه اللي اتدهور (الدهون والعضلات والماء والدهون الحشوية)، وهل النزول دهون ولا عضلات، وإيه الأولوية الجاية. " +
            baseRules
        );
        addAn("inbody", "مقارنة InBody: " + ibA.date + " ↔ " + ibB.date, t);
        toast("اتحفظ التحليل ✓");
      } catch (er) {
        toast(er.message);
      }
      setAiBusy(false);
    };
    const photos = entries.filter((e) => e.photo).reverse();
    return h(
      "div",
      { className: "fade" },
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 10 } },
        h(Stat, {
          label: "آخر وزن",
          value: last ? fmt(last.kg, 1) + " كجم" : "—",
          sub: last ? dayLabel(last.date) : "سجّل أول قياس",
        }),
        h(Stat, {
          label: "التغيّر الكلي",
          value:
            entries.length > 1 ? (diff > 0 ? "+" : "") + fmt(diff, 1) : "—",
          color: diff < 0 ? "var(--ok)" : diff > 0 ? "var(--warn)" : undefined,
          sub: "كجم من أول قياس",
        })
      ),
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 10 } },
        h(Stat, {
          label: "مؤشر كتلة الجسم",
          value: bmi ? fmt(bmi, 1) : "—",
          sub: bmi ? bmiLabel(bmi) : "ضيف طولك من الإعدادات",
        }),
        h(Stat, {
          label: "فاضل للهدف",
          value:
            toGo == null ? "—" : toGo <= 0 ? "وصلت 🎉" : fmt(toGo, 1) + " كجم",
          sub: goal ? "الهدف " + goal + " كجم" : "حدّد هدفك من الإعدادات",
        })
      ),
      h(
        "button",
        {
          className: "btn btn-primary",
          style: { width: "100%", marginBottom: 12 },
          onClick: open,
        },
        "+ قياس جديد"
      ),
      entries.length >= 2 &&
        h(
          "div",
          { className: "card", style: { marginBottom: 12 } },
          h(WeightChart, { pts: entries.slice(-30), goal })
        ),
      entries.length >= 2 &&
        h(
          "div",
          { className: "card", style: { marginBottom: 12 } },
          h(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              },
            },
            h("div", { style: { fontWeight: 900 } }, "✨ تحليل تقدّمك"),
            h(
              "button",
              {
                className: "btn btn-ghost",
                disabled: aiBusy,
                onClick: analyzeTrend,
                style: { padding: "7px 12px", fontSize: 13 },
              },
              aiBusy ? "بيحلّل…" : anItems.length ? "حلّل تاني" : "حلّل"
            )
          ),
          h(
            "div",
            { style: { fontSize: 11, color: "var(--muted)", marginTop: 6 } },
            "التحليل بيتحفظ تحت في «تحليلاتي المحفوظة»."
          )
        ),
      photos.length > 0 &&
        h(
          "div",
          { style: { marginBottom: 12 } },
          h(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
              },
            },
            h(
              "div",
              { style: { fontWeight: 900, fontSize: 14 } },
              "📸 صور التقدّم"
            ),
            photos.length >= 2 &&
              (cmpMode
                ? h(
                    "div",
                    { style: { display: "flex", gap: 6 } },
                    h(
                      "button",
                      {
                        className: "btn btn-primary",
                        disabled: aiBusy || cmpSel.length !== 2,
                        onClick: comparePhotos,
                        style: { padding: "6px 12px", fontSize: 12 },
                      },
                      aiBusy ? "بيحلّل…" : "حلّل (" + cmpSel.length + "/2)"
                    ),
                    h(
                      "button",
                      {
                        className: "btn btn-ghost",
                        onClick: () => {
                          setCmpMode(false);
                          setCmpSel([]);
                        },
                        style: { padding: "6px 10px", fontSize: 12 },
                      },
                      "إلغاء"
                    )
                  )
                : h(
                    "button",
                    {
                      className: "btn btn-ghost",
                      onClick: () => setCmpMode(true),
                      style: { padding: "6px 12px", fontSize: 12 },
                    },
                    "🔀 قارن صورتين"
                  ))
          ),
          cmpMode &&
            h(
              "div",
              {
                style: { fontSize: 12, color: "var(--muted)", marginBottom: 8 },
              },
              "اختار صورتين من تحت."
            ),
          h(
            "div",
            {
              style: {
                display: "grid",
                gridTemplateColumns: "repeat(3,1fr)",
                gap: 8,
              },
            },
            photos.map((e) =>
              h(
                "button",
                {
                  key: e.id,
                  onClick: () =>
                    cmpMode
                      ? setCmpSel((s) =>
                          s.includes(e.id)
                            ? s.filter((x) => x !== e.id)
                            : s.length < 2
                            ? [...s, e.id]
                            : [s[1], e.id]
                        )
                      : setView(e),
                  style: {
                    position: "relative",
                    padding: 0,
                    border: cmpSel.includes(e.id)
                      ? "3px solid var(--accent)"
                      : "1px solid var(--line)",
                    borderRadius: 14,
                    overflow: "hidden",
                    background: "var(--card2)",
                    aspectRatio: "3/4",
                    cursor: "pointer",
                  },
                },
                h("img", {
                  src: e.photo.replace("/upload/", "/upload/w_300,q_auto/"),
                  alt: "صورة " + e.date,
                  loading: "lazy",
                  style: {
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                    padding: 0,
                    border: "none",
                    borderRadius: 0,
                  },
                }),
                h(
                  "span",
                  {
                    style: {
                      position: "absolute",
                      bottom: 0,
                      insetInline: 0,
                      background: "rgba(0,0,0,.55)",
                      color: "#fff",
                      fontSize: 11,
                      fontWeight: 800,
                      padding: "3px 0",
                    },
                  },
                  fmt(e.kg, 1) + " كجم"
                )
              )
            )
          )
        ),
      h(
        "div",
        { className: "card", style: { marginBottom: 12 } },
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: inbody.length ? 10 : 0,
            },
          },
          h("div", { style: { fontWeight: 900 } }, "📊 تقارير InBody"),
          h(
            "button",
            {
              className: "btn btn-ghost",
              onClick: () =>
                setIb({ date: todayStr(), file: null, vals: null }),
              style: { padding: "7px 12px", fontSize: 13 },
            },
            "+ تقرير جديد"
          )
        ),
        inbody.length === 0 &&
          h(
            "div",
            { style: { fontSize: 12, color: "var(--muted)", marginTop: 6 } },
            "ارفع صورة تقرير الـ InBody وهستخرج الأرقام تلقائي، وتقدر تقارن أي تقريرين."
          ),
        inbody.length >= 2 &&
          ibA &&
          ibB &&
          h(
            "div",
            null,
            h(
              "div",
              { style: { display: "flex", gap: 8, marginBottom: 8 } },
              [
                ["a", ibA],
                ["b", ibB],
              ].map(([k, cur]) =>
                h(
                  "select",
                  {
                    key: k,
                    value: cur.id,
                    onChange: (e) =>
                      setIbCmp({ a: ibA.id, b: ibB.id, [k]: e.target.value }),
                    style: { flex: 1, marginBottom: 0 },
                  },
                  inbody.map((r) =>
                    h("option", { key: r.id, value: r.id }, r.date)
                  )
                )
              )
            ),
            ibRows(ibA, ibB).map((r) => {
              const good =
                r.d == null || r.d === 0 || r.dir === 0
                  ? null
                  : r.d * r.dir > 0;
              return h(
                "div",
                {
                  key: r.k,
                  style: {
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 0",
                    borderTop: "1px solid var(--line)",
                    fontSize: 13,
                  },
                },
                h("span", { style: { flex: 1 } }, r.l),
                h(
                  "span",
                  {
                    style: {
                      color: "var(--muted)",
                      width: 52,
                      textAlign: "center",
                    },
                  },
                  r.x != null ? r.x : "—"
                ),
                h(
                  "span",
                  {
                    style: { fontWeight: 800, width: 52, textAlign: "center" },
                  },
                  r.y != null ? r.y : "—"
                ),
                h(
                  "span",
                  {
                    style: {
                      width: 52,
                      textAlign: "left",
                      fontWeight: 900,
                      direction: "ltr",
                      color:
                        good == null
                          ? "var(--muted)"
                          : good
                          ? "var(--ok)"
                          : "var(--danger)",
                    },
                  },
                  r.d == null ? "" : (r.d > 0 ? "+" : "") + r.d
                )
              );
            }),
            h(
              "button",
              {
                className: "btn btn-primary",
                disabled: aiBusy,
                onClick: ibAnalyze,
                style: { width: "100%", marginTop: 10 },
              },
              aiBusy ? "بيحلّل…" : "✨ حلّل المقارنة"
            )
          ),
        inbody.length === 1 &&
          h(
            "div",
            { style: { fontSize: 12, color: "var(--muted)" } },
            "اتحفظ تقرير " +
              inbody[0].date +
              ". ضيف تقرير تاني عشان تتعمل مقارنة."
          ),
        inbody.length > 0 &&
          h(
            "div",
            {
              style: {
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                marginTop: 10,
              },
            },
            inbody.map((r) =>
              h(
                "span",
                {
                  key: r.id,
                  className: "chip",
                  style: { fontSize: 11 },
                  onClick: () => {
                    if (confirmDo("تمسح تقرير " + r.date + "؟"))
                      set("weight", (d) => ({
                        ...d,
                        inbody: (d.inbody || []).filter((x) => x.id !== r.id),
                      }));
                  },
                },
                r.date + " ✕"
              )
            )
          )
      ),
      h(AnalysisList, { items: anItems, onDel: delAn }),
      h(
        "div",
        { style: { fontWeight: 900, fontSize: 14, marginBottom: 8 } },
        "السجل"
      ),
      entries.length === 0
        ? h(Empty, { icon: "⚖️", text: "لسه مسجّلتش أي قياس." })
        : h(
            "div",
            { className: "card", style: { padding: "4px 12px" } },
            entries
              .slice()
              .reverse()
              .map((e, i, arr) => {
                const prev = arr[i + 1];
                const d = prev ? e.kg - prev.kg : null;
                return h(
                  "div",
                  {
                    key: e.id,
                    onClick: () => setView(e),
                    style: {
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 0",
                      borderTop: i ? "1px solid var(--line)" : "none",
                      cursor: "pointer",
                    },
                  },
                  h("span", { style: { fontSize: 18 } }, e.photo ? "📸" : "⚖️"),
                  h(
                    "div",
                    { style: { flex: 1, minWidth: 0 } },
                    h(
                      "div",
                      { style: { fontWeight: 800, fontSize: 13 } },
                      dayLabel(e.date)
                    ),
                    e.note &&
                      h(
                        "div",
                        { style: { fontSize: 12, color: "var(--muted)" } },
                        e.note
                      )
                  ),
                  d != null &&
                    d !== 0 &&
                    h(
                      "span",
                      {
                        style: {
                          fontSize: 12,
                          fontWeight: 800,
                          color: d < 0 ? "var(--ok)" : "var(--warn)",
                          direction: "ltr",
                        },
                      },
                      (d > 0 ? "+" : "") + fmt(d, 1)
                    ),
                  h("div", { style: { fontWeight: 900 } }, fmt(e.kg, 1))
                );
              })
          ),
      ib &&
        h(
          Sheet,
          {
            title: "تقرير InBody جديد",
            onClose: () => !busy && !aiBusy && setIb(null),
          },
          h(
            Field,
            { label: "التاريخ" },
            h("input", {
              type: "date",
              value: ib.date,
              onChange: (e) => setIb({ ...ib, date: e.target.value }),
            })
          ),
          !ib.vals &&
            h(
              React.Fragment,
              null,
              h(
                Field,
                {
                  label: "صورة التقرير (سكرين شوت)",
                  hint: "هقرأ الأرقام منها وتراجعها قبل الحفظ.",
                },
                h("input", {
                  type: "file",
                  accept: "image/*",
                  onChange: (e) =>
                    setIb({
                      ...ib,
                      file: (e.target.files && e.target.files[0]) || null,
                    }),
                })
              ),
              h(
                "button",
                {
                  className: "btn btn-primary",
                  style: { width: "100%", marginBottom: 8 },
                  disabled: aiBusy,
                  onClick: ibExtract,
                },
                aiBusy ? "بيقرأ الأرقام…" : "✨ استخرج الأرقام"
              ),
              h(
                "button",
                {
                  className: "btn btn-ghost",
                  style: { width: "100%" },
                  onClick: () => setIb({ ...ib, vals: {} }),
                },
                "أدخلها يدوي"
              )
            ),
          ib.vals &&
            h(
              React.Fragment,
              null,
              h(
                "div",
                {
                  style: {
                    fontSize: 12,
                    color: "var(--muted)",
                    marginBottom: 8,
                  },
                },
                "راجع الأرقام وصحّح لو في غلط:"
              ),
              h(
                "div",
                {
                  style: {
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 8,
                  },
                },
                INB_FIELDS.map(([k, l, u]) =>
                  h(
                    Field,
                    { key: k, label: l + (u ? " (" + u + ")" : "") },
                    h("input", {
                      type: "number",
                      inputMode: "decimal",
                      value: ib.vals[k] == null ? "" : ib.vals[k],
                      onChange: (e) =>
                        setIb({
                          ...ib,
                          vals: { ...ib.vals, [k]: e.target.value },
                        }),
                    })
                  )
                )
              ),
              h(
                "button",
                {
                  className: "btn btn-primary",
                  style: { width: "100%" },
                  disabled: busy,
                  onClick: ibSave,
                },
                busy ? "بيحفظ…" : "حفظ التقرير"
              )
            )
        ),
      sheet &&
        h(
          Sheet,
          { title: "قياس جديد", onClose: () => !busy && setSheet(false) },
          h(
            Field,
            { label: "الوزن (كجم)" },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: kg,
              onChange: (e) => setKg(e.target.value),
              autoFocus: true,
              style: { fontSize: 24, fontWeight: 900 },
            })
          ),
          h(
            Field,
            { label: "التاريخ" },
            h("input", {
              type: "date",
              value: date,
              onChange: (e) => setDate(e.target.value),
            })
          ),
          h(
            Field,
            { label: "ملاحظة (اختياري)" },
            h("input", {
              value: note,
              onChange: (e) => setNote(e.target.value),
              maxLength: 80,
            })
          ),
          h(
            Field,
            {
              label: "صورة تقدّم (اختياري)",
              hint: "الصورة بتتصغّر وبتتخزّن على حسابك. ماتتشاركش مع حد.",
            },
            h("input", {
              type: "file",
              accept: "image/*",
              onChange: (e) =>
                setFile((e.target.files && e.target.files[0]) || null),
            })
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              disabled: busy,
              onClick: save,
            },
            busy ? "بيحفظ…" : "حفظ"
          )
        ),
      view &&
        h(
          Sheet,
          {
            title: dayLabel(view.date) + " • " + fmt(view.kg, 1) + " كجم",
            onClose: () => setView(null),
          },
          view.photo &&
            h("img", {
              src: view.photo.replace("/upload/", "/upload/w_900,q_auto/"),
              alt: "",
              style: {
                width: "100%",
                borderRadius: 16,
                marginBottom: 12,
                padding: 0,
                border: "none",
              },
            }),
          view.note &&
            h(
              "div",
              {
                style: {
                  fontSize: 13,
                  color: "var(--muted)",
                  marginBottom: 10,
                },
              },
              view.note
            ),
          view.photo &&
            h(
              "button",
              {
                className: "btn btn-ghost",
                style: { width: "100%", marginBottom: 10 },
                disabled: aiBusy,
                onClick: () => analyzePhoto(view),
              },
              aiBusy
                ? "بيحلّل…"
                : view.ai
                ? "✨ حلّل الصورة تاني"
                : "✨ حلّل الصورة بالذكاء الاصطناعي"
            ),
          view.ai &&
            h(
              "div",
              {
                className: "card",
                style: {
                  fontSize: 13,
                  lineHeight: 2,
                  whiteSpace: "pre-wrap",
                  marginBottom: 10,
                },
              },
              view.ai
            ),
          h(
            "button",
            {
              className: "btn btn-danger",
              style: { width: "100%" },
              onClick: () => del(view.id),
            },
            "مسح القياس"
          )
        ),
      toastNode
    );
  }

  // ══════════════════════════════════════════════════════════════
  // الإعدادات
  // ══════════════════════════════════════════════════════════════
  // ══════════════════════════════════════════════════════════════
  // متابعة الدورة (للبنات، أو لفرد بنت في ميزانية العائلة)
  // ══════════════════════════════════════════════════════════════
  const daysWord = (n) =>
    n === 1 ? "يوم واحد" : n === 2 ? "يومين" : n + (n <= 10 ? " أيام" : " يوم");
  const leftText = (n) =>
    n === 0
      ? "متوقعة النهارده"
      : n > 0
      ? "⏳ المتبقي " + daysWord(n)
      : "متأخرة " + daysWord(-n);
  function PeriodTracker({ docKey }) {
    const { get, set } = useData();
    const log = ((get(docKey, { log: [] }) || {}).log || [])
      .slice()
      .sort((a, b) => a.start.localeCompare(b.start));
    const setLog = (fn) =>
      set(docKey, (d) => ({
        log: fn( ((d && d.log) || []) .slice() .sort((a, b) => a.start.localeCompare(b.start)) ), }));
    const today = todayStr();
    const [backdate, setBackdate] = useState(today);
    const [endDay, setEndDay] = useState(today);
    const [ed, setEd] = useState(null);
    const openCycle =
      log.length > 0 && !log[log.length - 1].end ? log[log.length - 1] : null;
    const daysBetween = (a, b) =>
      Math.round((new Date(b) - new Date(a)) / 86400000);
    const startOn = (ds) => {
      if (!openCycle && ds)
        setLog((l) =>
          [...l, { id: uid8(), start: ds, end: null }].sort((a, b) =>
            a.start.localeCompare(b.start)
          )
        );
    };
    const endCurrent = () => {
      if (openCycle)
        setLog((l) =>
          l.map((c, i) => (i === l.length - 1 ? { ...c, end: today } : c))
        );
    };
    const endOn = (ds) => {
      if (!openCycle) return;
      if (!ds || ds < openCycle.start || ds > today)
        return alert("اختاري تاريخ بين يوم البداية والنهاردة.");
      setLog((l) =>
        l.map((c, i) => (i === l.length - 1 ? { ...c, end: ds } : c))
      );
    };
    const saveEd = () => {
      if (
        !ed.start ||
        ed.start > today ||
        (ed.end && (ed.end < ed.start || ed.end > today))
      )
        return alert("راجعي التواريخ: النهاية بعد البداية ومش بعد النهاردة.");
      setLog((l) =>
        l
          .map((c) =>
            c.id === ed.id ? { ...c, start: ed.start, end: ed.end || null } : c
          )
          .sort((a, b) => a.start.localeCompare(b.start))
      );
      setEd(null);
    };
    const delCycle = (id) => {
      if (confirmDo("تمسح الدورة دي من السجل؟"))
        setLog((l) => l.filter((c) => c.id !== id));
    };
    const lens = log
      .map((c, i) => (i > 0 ? daysBetween(log[i - 1].start, c.start) : null))
      .filter((x) => x);
    const avg = lens.length
      ? Math.round(lens.reduce((s, x) => s + x, 0) / lens.length)
      : null;
    const next =
      avg && log.length
        ? (() => {
            const d = new Date(log[log.length - 1].start + "T00:00:00");
            d.setDate(d.getDate() + avg);
            return (
              d.getFullYear() +
              "-" +
              pad(d.getMonth() + 1) +
              "-" +
              pad(d.getDate())
            );
          })()
        : null;
    return h(
      "div",
      { className: "fade" },
      h(
        "div",
        { style: { fontWeight: 900, fontSize: 15, marginBottom: 10 } },
        "🩸 متابعة الدورة"
      ),
      avg &&
        h(
          "div",
          { style: { display: "flex", gap: 8, marginBottom: 10 } },
          h(Stat, { label: "متوسط المسافة بين الدورات", value: avg + " يوم" }),
          h(Stat, {
            label: "الدورة الجاية تقريبًا",
            value: next ? dayLabel(next).split(" ").slice(0, 3).join(" ") : "—",
            sub: next
              ? h(
                  "span",
                  null,
                  next,
                  h(
                    "b",
                    {
                      style: {
                        display: "block",
                        fontSize: 14,
                        color: "var(--accent)",
                        marginTop: 4,
                      },
                    },
                    leftText(daysBetween(today, next))
                  )
                )
              : null,
          })
        ),
      h(
        "div",
        { className: "card" },
        openCycle
          ? h(
              "div",
              null,
              h(
                "div",
                { style: { fontSize: 13, marginBottom: 10 } },
                "بدأت يوم ",
                h("b", null, openCycle.start),
                " (النهاردة اليوم رقم " +
                  (daysBetween(openCycle.start, today) + 1) +
                  ")"
              ),
              h(
                "button",
                {
                  className: "btn btn-primary",
                  style: { width: "100%" },
                  onClick: endCurrent,
                },
                "✅ خلصت النهاردة"
              ),
              h(
                "div",
                {
                  style: {
                    fontSize: 12,
                    color: "var(--muted)",
                    margin: "12px 0 6px",
                  },
                },
                "أو نسيتي تسجلي النهاية؟ اختاري اليوم اللي خلصت فيه:"
              ),
              h(
                "div",
                { style: { display: "flex", gap: 8 } },
                h("input", {
                  type: "date",
                  value: endDay,
                  min: openCycle.start,
                  max: today,
                  onChange: (e) => setEndDay(e.target.value),
                }),
                h(
                  "button",
                  {
                    className: "btn btn-ghost",
                    style: { padding: "0 18px" },
                    onClick: () => endOn(endDay),
                  },
                  "تسجيل"
                )
              )
            )
          : h(
              "div",
              null,
              h(
                "button",
                {
                  className: "btn btn-primary",
                  style: { width: "100%" },
                  onClick: () => startOn(today),
                },
                "🔴 بدأت النهاردة"
              ),
              h(
                "div",
                {
                  style: {
                    fontSize: 12,
                    color: "var(--muted)",
                    margin: "12px 0 6px",
                  },
                },
                "أو نسيتي تسجليها؟ اختاري اليوم اللي بدأت فيه:"
              ),
              h(
                "div",
                { style: { display: "flex", gap: 8 } },
                h("input", {
                  type: "date",
                  value: backdate,
                  max: today,
                  onChange: (e) => setBackdate(e.target.value),
                }),
                h(
                  "button",
                  {
                    className: "btn btn-ghost",
                    style: { padding: "0 18px" },
                    onClick: () => startOn(backdate),
                  },
                  "تسجيل"
                )
              )
            )
      ),
      log.length > 0 &&
        h(
          "div",
          { className: "card", style: { marginTop: 10 } },
          h(
            "div",
            {
              style: {
                fontSize: 12,
                color: "var(--muted)",
                fontWeight: 800,
                marginBottom: 8,
              },
            },
            "السجل"
          ),
          log
            .slice()
            .reverse()
            .map((c, i) => {
              const oi = log.length - 1 - i;
              const prev = oi > 0 ? log[oi - 1] : null;
              const cl = prev ? daysBetween(prev.start, c.start) : null;
              const dur = c.end ? daysBetween(c.start, c.end) + 1 : null;
              return h(
                "div",
                {
                  key: c.id,
                  style: {
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    padding: "9px 0",
                    borderTop: i ? "1px solid var(--line)" : "none",
                  },
                },
                h(
                  "div",
                  { style: { flex: 1, fontSize: 12, lineHeight: 1.8 } },
                  "بدأت " +
                    c.start +
                    (c.end
                      ? " — انتهت " + c.end + " (" + dur + " يوم)"
                      : " (مستمرة)"),
                  cl != null &&
                    h(
                      "div",
                      { style: { color: "var(--muted)", fontSize: 11 } },
                      "المسافة من الدورة اللي فاتت: " + cl + " يوم"
                    )
                ),
                h(
                  "button",
                  {
                    onClick: () =>
                      setEd({ id: c.id, start: c.start, end: c.end || "" }),
                    style: {
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontSize: 14,
                    },
                    "aria-label": "تعديل",
                  },
                  "✏️"
                ),
                h(
                  "button",
                  {
                    onClick: () => delCycle(c.id),
                    style: {
                      background: "none",
                      border: "none",
                      color: "var(--muted)",
                      cursor: "pointer",
                      fontSize: 16,
                    },
                    "aria-label": "مسح",
                  },
                  "×"
                )
              );
            })
        ),
      ed &&
        h(
          Sheet,
          { title: "تعديل الدورة", onClose: () => setEd(null) },
          h(
            Field,
            { label: "يوم البداية" },
            h("input", {
              type: "date",
              value: ed.start,
              max: today,
              onChange: (e) => setEd((x) => ({ ...x, start: e.target.value })),
            })
          ),
          h(
            Field,
            { label: "يوم النهاية (سيبيه فاضي لو لسه مستمرة)" },
            h("input", {
              type: "date",
              value: ed.end,
              max: today,
              onChange: (e) => setEd((x) => ({ ...x, end: e.target.value })),
            })
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: saveEd,
            },
            "حفظ"
          )
        )
    );
  }

  // ميزانية فرد من العائلة (+ متابعة الدورة لو الفرد بنت)
  function FamilyModule({ prof }) {
    const girl = prof.familyGender === "f";
    const [tab, setTab] = useState("exp");
    const tabs = [
      ["exp", "💳 المصروفات"],
      ["sav", "💰 التحويش"],
    ].concat(girl ? [["period", "🩸 متابعة الدورة"]] : []);
    return h(
      "div",
      null,
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 12 } },
        tabs.map(([k, l]) =>
          h(
            "button",
            {
              key: k,
              className: "chip" + (tab === k ? " on" : ""),
              style: { flex: 1, padding: 9 },
              onClick: () => setTab(k),
            },
            l
          )
        )
      ),
      tab === "period" && girl
        ? h(PeriodTracker, { docKey: "period_family" })
        : tab === "sav"
        ? h(SavingsTab, { docKey: "savings_family" })
        : h(ExpensesModule, { docKey: "family", who: prof.familyName || "" })
    );
  }

  // ══════════════════════════════════════════════════════════════
  // النسخ الاحتياطي: تنزيل / استعادة من ملف / نسخ تلقائية يومية (آخر 14 يوم) في السحابة
  // ══════════════════════════════════════════════════════════════
  const SNAP_DAYS = 14;
  const b64FromBuf = (buf) => {
    let bin = "";
    const u = new Uint8Array(buf);
    for (let i = 0; i < u.length; i += 0x8000)
      bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  async function packSnap(data) {
    const str = JSON.stringify(data);
    try {
      if (window.CompressionStream) {
        const cs = new CompressionStream("gzip");
        const w = cs.writable.getWriter();
        w.write(new TextEncoder().encode(str));
        w.close();
        return {
          z: 1,
          b: b64FromBuf(await new Response(cs.readable).arrayBuffer()),
        };
      }
    } catch (e) {}
    return { j: data };
  }
  async function unpackSnap(v) {
    if (v && v.j) return v.j;
    if (v && v.z && v.b) {
      const bin = atob(v.b);
      const u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const ds = new DecompressionStream("gzip");
      const w = ds.writable.getWriter();
      w.write(u);
      w.close();
      return JSON.parse(await new Response(ds.readable).text());
    }
    return null;
  }
  const dataKeys = (all) =>
    Object.keys(all || {}).filter(
      (k) => !k.startsWith("snap:") && !k.startsWith("__")
    );
  function makeBackup(all, user) {
    const data = {};
    dataKeys(all).forEach((k) => {
      data[k] = all[k];
    });
    return {
      app: "AllinOne",
      version: 1,
      exportedAt: new Date().toISOString(),
      owner: user.email,
      data,
    };
  }
  async function writeSnap(user, all, suffix) {
    if (!dataKeys(all).filter((k) => k !== "profile").length) return false; // مانسجّلش نسخة فاضية
    const key = "snap:" + todayStr() + (suffix || "");
    const { error } = await sb
      .from("allinone_data")
      .upsert(
        {
          user_id: user.id,
          key,
          value: await packSnap(makeBackup(all, user).data),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,key" }
      );
    return !error;
  }
  async function pruneSnaps(user) {
    try {
      const { data } = await sb
        .from("allinone_data")
        .select("key")
        .eq("user_id", user.id)
        .like("key", "snap:%");
      const keys = (data || []).map((r) => r.key);
      const daily = keys
        .filter((k) => !k.endsWith("-pre"))
        .sort()
        .reverse()
        .slice(SNAP_DAYS);
      const pre = keys
        .filter((k) => k.endsWith("-pre"))
        .sort()
        .reverse()
        .slice(3);
      const del = daily.concat(pre);
      if (del.length)
        await sb
          .from("allinone_data")
          .delete()
          .eq("user_id", user.id)
          .in("key", del);
    } catch (e) {}
  }

  function BackupPanel() {
    const { user, all, set, flush } = useData();
    const [snaps, setSnaps] = useState(null);
    const [busy, setBusy] = useState(false);
    const [toast, toastNode] = useToast();
    const fileRef = useRef(null);
    const load = async () => {
      const { data } = await sb
        .from("allinone_data")
        .select("key")
        .eq("user_id", user.id)
        .like("key", "snap:%");
      setSnaps(
        (data || [])
          .map((r) => r.key.slice(5))
          .sort()
          .reverse()
      );
    };
    useEffect(() => {
      load();
    }, []);
    const download = () => {
      const bk = makeBackup(all(), user);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(bk)], { type: "application/json" })
      );
      a.download = "allinone-backup-" + todayStr() + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
    const mergeDoc = (a, b) => {
      if (a === undefined || a === null) return b;
      if (b === undefined || b === null) return a;
      if (Array.isArray(a) && Array.isArray(b)) {
        const key = (x) =>
          isObj(x) && x.id != null ? "id:" + x.id : "j:" + JSON.stringify(x);
        const bm = new Map(b.map((x) => [key(x), x]));
        const seen = new Set(a.map(key));
        return a
          .map((x) => {
            const y = bm.get(key(x));
            return isObj(x) && isObj(y) ? { ...y, ...x } : x;
          })
          .concat(b.filter((x) => !seen.has(key(x))));
      }
      if (isObj(a) && isObj(b)) {
        const o = { ...a };
        Object.keys(b).forEach((k) => {
          o[k] = k in a ? mergeDoc(a[k], b[k]) : b[k];
        });
        return o;
      }
      return a;
    };
    const applyData = async (data, patch, label, merge) => {
      const keys = Object.keys(data || {}).filter((k) =>
        /^[a-z][a-z0-9_]{0,40}$/.test(k)
      );
      if (!keys.length) return toast("النسخة دي فاضية.");
      if (
        !confirmDo(
          (merge
            ? "هندمج (" +
              keys.length +
              " قسم) مع بياناتك الحالية: بيتضاف الناقص بس، وأي حاجة موجودة عندك مش هتتغيّر. "
            : "هتتبدّل بيانات (" +
              keys.length +
              " قسم) ببيانات " +
              label +
              ". ") + "هنعمل نسخة أمان قبلها تقدر ترجع لها. تكمل؟"
        )
      )
        return;
      setBusy(true);
      try {
        await writeSnap(user, all(), "-pre");
        const cur = all();
        keys.forEach((k) =>
          set(k, merge ? mergeDoc(cur[k], data[k]) : data[k])
        );
        if (patch)
          set("profile", (p) =>
            merge ? { ...patch, ...(p || {}) } : { ...(p || {}), ...patch }
          );
        await flush();
        await pruneSnaps(user);
        toast("اتستعادت ✓ — بنعيد التحميل…");
        setTimeout(() => location.reload(), 900);
      } catch (e) {
        toast("حصلت مشكلة: " + e.message);
        setBusy(false);
      }
    };
    const onFile = async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      let bk;
      try {
        bk = JSON.parse(await f.text());
      } catch (er) {
        return toast("الملف مش سليم.");
      }
      if (!bk || bk.app !== "AllinOne" || !bk.data)
        return toast("ده مش ملف نسخة من AllinOne.");
      if (
        bk.owner &&
        String(bk.owner).toLowerCase() !==
          String(user.email || "").toLowerCase()
      )
        return toast(
          "النسخة دي لحساب تاني (" + bk.owner + "). سجّل دخول بحسابها الأول."
        );
      await applyData(bk.data, bk.profile_patch, "الملف", bk.mode === "merge");
    };
    const restoreSnap = async (d) => {
      setBusy(true);
      try {
        const { data, error } = await sb
          .from("allinone_data")
          .select("value")
          .eq("user_id", user.id)
          .eq("key", "snap:" + d)
          .single();
        if (error) throw error;
        const data2 = await unpackSnap(data.value);
        setBusy(false);
        if (!data2) return toast("النسخة دي تالفة.");
        await applyData(data2, null, "نسخة " + d);
      } catch (e) {
        setBusy(false);
        toast("معرفتش أفتح النسخة.");
      }
    };
    return h(
      "div",
      { className: "card" },
      h(
        "div",
        { style: { fontWeight: 900, fontSize: 15, marginBottom: 12 } },
        "💾 النسخ الاحتياطية"
      ),
      h(
        "button",
        {
          className: "btn btn-primary",
          style: { width: "100%", marginBottom: 8 },
          onClick: download,
        },
        "⬇️ تنزيل نسخة احتياطية دلوقتي"
      ),
      h(
        "button",
        {
          className: "btn btn-ghost",
          style: { width: "100%" },
          disabled: busy,
          onClick: () => fileRef.current && fileRef.current.click(),
        },
        "⬆️ استعادة من ملف"
      ),
      h("input", {
        ref: fileRef,
        type: "file",
        accept: "application/json,.json",
        style: { display: "none" },
        onChange: onFile,
      }),
      h(
        "div",
        {
          style: { fontSize: 12, color: "var(--muted)", margin: "14px 0 6px" },
        },
        "نسخ تلقائية يومية (سحابة) — آخر " + SNAP_DAYS + " يوم:"
      ),
      snaps === null
        ? h(
            "div",
            { style: { padding: 10, textAlign: "center" } },
            h("span", { className: "spin" })
          )
        : snaps.length === 0
        ? h(
            "div",
            {
              style: { fontSize: 12, color: "var(--muted)", padding: "6px 0" },
            },
            "لسه مفيش نسخ. أول نسخة هتتعمل أول ما تفتح التطبيق بعد أي تعديل."
          )
        : snaps.map((d, i) =>
            h(
              "div",
              {
                key: d,
                style: {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "9px 0",
                  borderTop: i ? "1px solid var(--line)" : "none",
                },
              },
              h(
                "span",
                { style: { fontWeight: 700, fontSize: 14 } },
                d.endsWith("-pre") ? d.slice(0, 10) + " (قبل استعادة)" : d
              ),
              h(
                "button",
                {
                  className: "btn btn-ghost",
                  style: { padding: "6px 14px", fontSize: 13 },
                  disabled: busy,
                  onClick: () => restoreSnap(d),
                },
                "استرجاع"
              )
            )
          ),
      toastNode
    );
  }

  // تنزيل نسخة أندرويد (APK) من أحدث إصدار منشور على GitHub — بيتحدّث لوحده مع كل Release جديد
  const APK_REPO = "mohamedhossamomara01-maker/AllinOne-apk";
  function ApkCard() {
    const [rel, setRel] = useState(undefined);
    const native = !!(
      window.Capacitor &&
      window.Capacitor.isNativePlatform &&
      window.Capacitor.isNativePlatform()
    );
    useEffect(() => {
      let off = false;
      fetch("https://api.github.com/repos/" + APK_REPO + "/releases/latest", {
        headers: { Accept: "application/vnd.github+json" },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!off) setRel(j || null);
        })
        .catch(() => {
          if (!off) setRel(null);
        });
      return () => {
        off = true;
      };
    }, []);
    const [cur, setCur] = useState(-1);
    const [pct, setPct] = useState(-1);
    const [imsg, setImsg] = useState("");
    const WP =
      native && window.Capacitor.Plugins && window.Capacitor.Plugins.WidgetPin;
    useEffect(() => {
      if (!native) return;
      if (!WP) {
        setCur(0);
        return;
      }
      WP.info()
        .then((r) => setCur(Number(r && r.code) || 0))
        .catch(() => setCur(0));
    }, []);
    const asset = rel && (rel.assets || []).find((a) => /\.apk$/i.test(a.name));
    const latest = rel
      ? Number((/(\d+)\s*$/.exec(String(rel.tag_name || "")) || [])[1] || 0)
      : 0;
    const doInstall = async () => {
      if (!asset || !WP) return;
      setImsg("");
      setPct(0);
      let sub = null;
      try {
        sub = await WP.addListener("dl", (e) =>
          setPct(Number(e && e.pct) || 0)
        );
        const r = await WP.install({ url: asset.browser_download_url });
        if (r && r.needPerm)
          setImsg(
            "فعّل «السماح بتثبيت التطبيقات» للتطبيق في الصفحة اللي اتفتحت، وارجع واضغط تاني."
          );
        else {
          lsSet("allinone:updDismiss", latest);
          setImsg(
            "اتحمّل ✅ — دوس «تثبيت» في الشاشة اللي ظهرت، وبعدها افتح التطبيق."
          );
        }
      } catch (e) {
        setImsg("حصلت مشكلة في التحميل. جرّب تاني.");
      }
      setPct(-1);
      try {
        if (sub) sub.remove();
      } catch (e) {}
    };
    const sha =
      asset && asset.digest
        ? String(asset.digest)
            .replace(/^sha256:/, "")
            .toUpperCase()
        : "";
    const mb = asset ? Math.round(asset.size / 1048576) : 0;
    const steps = [
      [
        "⬇️",
        "حمّل الملف",
        "اضغط «حمّل الـ APK». لو المتصفح قالك إن الملف ممكن يضر جهازك، اضغط «تنزيل على أي حال»: التحذير ده بيطلع لأي أبليكيشن من برا المتجر.",
      ],
      [
        "🛡️",
        "اسمح بالتثبيت من المتصفح",
        "لو أندرويد سألك، اضغط «الإعدادات» وفعّل «السماح من هذا المصدر»، وارجع.",
      ],
      [
        "📦",
        "افتح الملف واضغط «تثبيت»",
        "من إشعار التحميل أو من تطبيق «الملفات». لو Play Protect قالك إنه تطبيق مش معروف، اختار «التثبيت على أي حال».",
      ],
      [
        "▶️",
        "افتح «AllinOne» واطلع",
        "هتلاقيه في شاشة الأبليكيشنات. بياناتك على حسابك فمش هتضيع.",
      ],
    ];
    const box = {
      background: "var(--card2, rgba(127,127,127,.08))",
      border: "1px solid var(--border, rgba(127,127,127,.25))",
      borderRadius: 14,
      padding: "10px 12px",
      marginBottom: 8,
    };
    if (native) {
      const hasUpd = !!(rel && latest > 0 && cur >= 0 && cur < latest);
      return h(
        "div",
        { style: { fontSize: 13, lineHeight: 1.9 } },
        rel === undefined || cur < 0
          ? h("div", { style: { color: "var(--muted)" } }, "بشوف آخر إصدار…")
          : !hasUpd
          ? h(
              "div",
              { style: { color: "var(--muted)" } },
              "إنت شغّال على آخر إصدار ✅" + (cur ? " (v1.0." + cur + ")" : "")
            )
          : h(
              "div",
              null,
              h(
                "div",
                { style: { fontWeight: 900, marginBottom: 6 } },
                "✨ فيه تحديث جديد " +
                  (rel.tag_name || "") +
                  (mb > 0 ? " — " + mb + " ميجا" : "")
              ),
              rel.body &&
                h(
                  "div",
                  {
                    style: Object.assign({}, box, {
                      fontSize: 12.5,
                      lineHeight: 1.8,
                      whiteSpace: "pre-wrap",
                    }),
                  },
                  String(rel.body).slice(0, 300)
                ),
              asset
                ? WP
                  ? h(
                      "button",
                      {
                        className: "btn btn-primary",
                        disabled: pct >= 0,
                        onClick: doInstall,
                        style: {
                          width: "100%",
                          padding: 14,
                          fontSize: 16,
                          fontWeight: 900,
                        },
                      },
                      pct >= 0
                        ? "⏳ بيتحمّل… " + pct + "%"
                        : "⬇️ حمّل وثبّت التحديث"
                    )
                  : h(
                      "a",
                      {
                        href: asset.browser_download_url,
                        className: "btn btn-primary",
                        style: {
                          display: "block",
                          textAlign: "center",
                          textDecoration: "none",
                          padding: 14,
                          fontSize: 16,
                          fontWeight: 900,
                        },
                      },
                      "⬇️ حمّل الـ APK الجديد"
                    )
                : h("div", { style: box }, "الإصدار منشور بس من غير ملف APK."),
              imsg &&
                h(
                  "div",
                  {
                    style: Object.assign({}, box, {
                      marginTop: 8,
                      fontSize: 12.5,
                    }),
                  },
                  imsg
                )
            )
      );
    }
    return h(
      "div",
      null,
      rel === undefined &&
        h(
          "div",
          { style: { color: "var(--muted)", fontSize: 13 } },
          "بحمّل بيانات آخر إصدار…"
        ),
      rel === null &&
        h(
          "div",
          { style: Object.assign({}, box, { fontSize: 13 }) },
          "لسه مفيش إصدار منشور (أو المستودع خاص). أول ما يتنشر Release هيظهر هنا لوحده."
        ),
      rel &&
        h(
          "div",
          null,
          h(
            "div",
            {
              style: {
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                alignItems: "center",
                marginBottom: 8,
              },
            },
            h(
              "span",
              {
                style: {
                  background: "rgba(34,197,94,.15)",
                  color: "#16a34a",
                  borderRadius: 99,
                  padding: "3px 10px",
                  fontSize: 12,
                  fontWeight: 800,
                },
              },
              "✓ آخر إصدار"
            ),
            h(
              "span",
              {
                style: {
                  border: "1px solid var(--border, rgba(127,127,127,.3))",
                  borderRadius: 99,
                  padding: "3px 10px",
                  fontSize: 12,
                  fontWeight: 800,
                },
              },
              "الإصدار " + (rel.tag_name || "")
            ),
            mb > 0 &&
              h(
                "span",
                {
                  style: {
                    border: "1px solid var(--border, rgba(127,127,127,.3))",
                    borderRadius: 99,
                    padding: "3px 10px",
                    fontSize: 12,
                    fontWeight: 800,
                  },
                },
                "الحجم " + mb + " ميجا"
              ),
            rel.published_at &&
              h(
                "span",
                { style: { fontSize: 11, color: "var(--muted)" } },
                new Date(rel.published_at).toLocaleDateString("ar-EG")
              )
          ),
          rel.body &&
            h(
              "div",
              {
                style: Object.assign({}, box, {
                  fontSize: 12.5,
                  lineHeight: 1.8,
                  whiteSpace: "pre-wrap",
                }),
              },
              String(rel.body).slice(0, 400)
            ),
          h(
            "div",
            {
              style: Object.assign({}, box, {
                fontSize: 12.5,
                borderColor: "rgba(234,179,8,.6)",
              }),
            },
            "⚠️ لسه مش منشور على المتجر — بتنزّله من هنا مباشرة."
          ),
          asset
            ? h(
                "a",
                {
                  href: asset.browser_download_url,
                  className: "btn btn-primary",
                  style: {
                    display: "block",
                    textAlign: "center",
                    textDecoration: "none",
                    padding: 14,
                    fontSize: 16,
                    fontWeight: 900,
                    marginBottom: 8,
                  },
                },
                "⬇️ حمّل الـ APK"
              )
            : h("div", { style: box }, "الإصدار منشور بس من غير ملف APK."),
          sha &&
            h(
              "div",
              {
                style: {
                  fontSize: 11,
                  color: "var(--muted)",
                  marginBottom: 10,
                  wordBreak: "break-all",
                  direction: "ltr",
                  textAlign: "left",
                },
              },
              "SHA-256: " + sha
            ),
          h(
            "div",
            { style: { fontWeight: 900, margin: "10px 0 6px" } },
            "إزاي تثبّته"
          ),
          steps.map(([ic, t, d], i) =>
            h(
              "div",
              {
                key: i,
                style: Object.assign({}, box, {
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                }),
              },
              h("div", { style: { fontSize: 22 } }, ic),
              h(
                "div",
                null,
                h(
                  "div",
                  { style: { fontWeight: 900, fontSize: 14 } },
                  i + 1 + ". " + t
                ),
                h(
                  "div",
                  {
                    style: {
                      fontSize: 12.5,
                      color: "var(--muted)",
                      lineHeight: 1.8,
                      marginTop: 2,
                    },
                  },
                  d
                )
              )
            )
          ),
          h(
            "div",
            {
              style: Object.assign({}, box, {
                fontSize: 12,
                color: "var(--muted)",
                lineHeight: 1.8,
              }),
            },
            "النسخة دي بتجيب الواجهة من النت، فبتتحدّث لوحدها. تحذيرات أندرويد عادية لأي APK لحد ما ننزل على المتجر."
          )
        )
    );
  }
  // شاشة «ابعت فيدباك» — بتتخزن في جدول allinone_feedback (شوف supabase/feedback.sql)
  function FeedbackScreen({ user, back }) {
    const [msg, setMsg] = useState("");
    const [contact, setContact] = useState("");
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [err, setErr] = useState("");
    const send = async () => {
      const m = msg.trim();
      if (m.length < 3) {
        setErr("اكتب رأيك الأول.");
        return;
      }
      setBusy(true);
      setErr("");
      try {
        const dbP = sb
          .from("allinone_feedback")
          .insert({
            message: m.slice(0, 2000),
            contact: contact.trim().slice(0, 200) || null,
            app_version: APP_VERSION,
          })
          .then((r) => {
            if (r.error) throw r.error;
          });
        // نسخة على الإيميل (FormSubmit) — أول مرة بس لازم تفعّل الإيميل من رسالة التفعيل
        const mailP = fetch(
          "https://formsubmit.co/ajax/mohamedhossamomara01@gmail.com",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              _subject: "AllinOne - فيدباك جديد",
              message: m.slice(0, 2000),
              contact: contact.trim().slice(0, 200) || "-",
              account: (user && user.email) || "-",
              version: APP_VERSION,
              _template: "table",
              _captcha: "false",
            }),
          }
        ).then((r) => {
          if (!r.ok) throw new Error("mail");
        });
        const rs = await Promise.allSettled([dbP, mailP]);
        if (rs.every((x) => x.status === "rejected")) throw new Error("both");
        setDone(true);
        setMsg("");
      } catch (e) {
        setErr("ماتبعتش. اتأكد من النت وجرّب تاني.");
      }
      setBusy(false);
    };
    if (done)
      return h(
        "div",
        { className: "card fade", style: { textAlign: "center", padding: 24 } },
        h("div", { style: { fontSize: 48 } }, "💚"),
        h(
          "div",
          { style: { fontWeight: 900, fontSize: 18, margin: "8px 0" } },
          "وصلتنا، شكرًا ليك!"
        ),
        h(
          "div",
          { style: { color: "var(--muted)", fontSize: 13, marginBottom: 14 } },
          "رأيك بيفرق معانا."
        ),
        h(
          "button",
          {
            className: "btn btn-primary",
            onClick: back,
            style: { width: "100%" },
          },
          "رجوع"
        )
      );
    return h(
      "div",
      { className: "fade" },
      h("textarea", {
        value: msg,
        onChange: (e) => setMsg(e.target.value),
        rows: 8,
        maxLength: 2000,
        placeholder: "قول رأيك أو فكرة…",
        style: { minHeight: 180, resize: "vertical", marginBottom: 10 },
      }),
      h("input", {
        value: contact,
        onChange: (e) => setContact(e.target.value),
        maxLength: 200,
        placeholder: "اسمك أو إيميلك لو عايز نرد عليك (مش لازم)",
        style: { marginBottom: 8 },
      }),
      h(
        "div",
        {
          style: {
            fontSize: 12,
            color: "var(--muted)",
            lineHeight: 1.8,
            marginBottom: 12,
          },
        },
        "بتوصل لفريق التطبيق على طول · متكتبش بيانات حساسة (باسورد، أرقام بطاقات…)"
      ),
      err &&
        h(
          "div",
          {
            style: {
              color: "var(--danger, #dc2626)",
              fontSize: 13,
              marginBottom: 8,
            },
          },
          err
        ),
      h(
        "button",
        {
          className: "btn btn-primary",
          onClick: send,
          disabled: busy,
          style: {
            width: "100%",
            padding: 14,
            fontSize: 16,
            fontWeight: 900,
            marginBottom: 8,
          },
        },
        busy ? "بيتبعت…" : "ابعت"
      ),
      h(
        "button",
        { className: "btn btn-ghost", onClick: back, style: { width: "100%" } },
        "رجوع"
      )
    );
  }
  // ── الثيم: تلقائي (ليل 6م → 6ص دارك) أو يدوي، وزرار الهلال بيعمل تغيير مؤقت لحد ما يجي ميعاد التبديل الجاي ──
  // الليل = من المغرب لحد الشروق حسب مواقيت الصلاة (من موقعك المحفوظ)، ولو مفيش مواقيت بيستخدم 6م → 6ص
  const themeTimes = () => lsGet("allinone:themeTimes", null);
  const tmin = (x) => {
    const m = /(\d{1,2}):(\d{2})/.exec(String(x || ""));
    return m ? +m[1] * 60 + +m[2] : null;
  };
  const nightWin = () => {
    const t = themeTimes();
    const sr = t && tmin(t.Sunrise),
      mg = t && tmin(t.Maghrib);
    return { sr: sr != null ? sr : 360, mg: mg != null ? mg : 1080 };
  };
  const autoThemeNow = () => {
    const d = new Date(),
      n = d.getHours() * 60 + d.getMinutes(),
      w = nightWin();
    return n >= w.mg || n < w.sr ? "dark" : "light";
  };
  async function refreshThemeTimes() {
    try {
      const c = themeTimes();
      if (c && c.date === todayStr()) return false;
      let co = null;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.endsWith(":last_known_location")) {
          try {
            const v = JSON.parse(localStorage.getItem(k));
            if (v && v.lat != null && v.lon != null) {
              co = v;
              break;
            }
          } catch (e) {}
        }
      }
      if (!co) return false;
      const d = new Date(),
        ds =
          String(d.getDate()).padStart(2, "0") +
          "-" +
          String(d.getMonth() + 1).padStart(2, "0") +
          "-" +
          d.getFullYear();
      const r = await fetch(
        "https://api.aladhan.com/v1/timings/" +
          ds +
          "?latitude=" +
          co.lat +
          "&longitude=" +
          co.lon +
          "&method=" +
          lsGet("allinone:prayerMethod", 5)
      );
      const j = await r.json();
      const tm = j && j.data && j.data.timings;
      if (!tm) return false;
      lsSet("allinone:themeTimes", {
        date: todayStr(),
        Sunrise: tm.Sunrise,
        Maghrib: tm.Maghrib,
      });
      return true;
    } catch (e) {
      return false;
    }
  }
  const themeMode = () =>
    lsGet(
      "allinone:themeMode",
      lsGet("allinone:theme", "light") === "dark" ? "dark" : "auto"
    );
  function themeNow() {
    const m = themeMode();
    if (m !== "auto") return m;
    const ov = lsGet("allinone:themeOv", null);
    if (ov && Date.now() < ov.until) return ov.t;
    return autoThemeNow();
  }
  function SettingsScreen({ prof, setProf, theme, setTheme, onLogout }) {
    const { user, wipe } = useData();
    const [toast, toastNode] = useToast();
    const [name, setName] = useState(prof.name || "");
    const [family, setFamily] = useState(prof.familyName || "");
    const [car, setCar] = useState(prof.carName || "");
    const [height, setHeight] = useState(prof.heightCm || "");
    const [goal, setGoal] = useState(prof.goalKg || "");
    const [startDay, setStartDay] = useState(prof.monthStartDay || 1);
    const [gender, setGender] = useState(prof.gender || "");
    const [famG, setFamG] = useState(prof.familyGender || "m");
    const [ride, setRide] = useState(!!prof.ride);
    const [city, setCity] = useState(prof.city || "");
    const [prayMethod, setPrayMethod] = useState(
      Number(prof.prayerMethod) || 0
    );
    const [salary, setSalary] = useState(prof.salary || "");
    const mods = prof.modules || [];
    const [openG, setOpenG] = useState(
      window.__openApk ? "apk" : window.__scrollBackup ? "backup" : ""
    );
    useEffect(() => {
      window.__openApk = false;
      const f = () => setOpenG("apk");
      window.addEventListener("allinone:open-apk", f);
      return () => window.removeEventListener("allinone:open-apk", f);
    }, []);
    useEffect(() => {
      const f = () => setOpenG("backup");
      window.addEventListener("allinone:open-backup", f);
      return () => window.removeEventListener("allinone:open-backup", f);
    }, []);
    const grp = (id, title, body) =>
      h(
        "div",
        {
          className: "card",
          style: { marginBottom: 10, padding: 0, overflow: "hidden" },
        },
        h(
          "button",
          {
            type: "button",
            onClick: () => setOpenG((g) => (g === id ? "" : id)),
            "aria-expanded": openG === id,
            style: {
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "none",
              border: "none",
              color: "var(--text)",
              fontWeight: 900,
              fontSize: 15,
              padding: "14px 16px",
              cursor: "pointer",
              fontFamily: "inherit",
            },
          },
          h("span", null, title),
          h(
            "span",
            { style: { fontSize: 12, color: "var(--muted)" } },
            openG === id ? "▲" : "▼"
          )
        ),
        openG === id && h("div", { style: { padding: "0 14px 14px" } }, body)
      );
    useEffect(() => {
      if (window.__scrollBackup) {
        window.__scrollBackup = false;
        setTimeout(() => {
          const el = document.getElementById("backup-panel");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 150);
      }
    }, []);
    const toggle = (id) => {
      if (id === "daily")
        return setProf({ ...prof, hideDaily: !prof.hideDaily });
      if (id === "fit") return setProf({ ...prof, hideFit: !prof.hideFit });
      const n = mods.includes(id)
        ? mods.filter((x) => x !== id)
        : [...mods, id];
      if (!n.length) return toast("لازم قسم واحد على الأقل.");
      setProf({ ...prof, modules: n });
    };
    const saveInfo = () => {
      let nm = mods;
      if (gender === "f" && !nm.includes("period")) nm = [...nm, "period"];
      if (gender !== "f") nm = nm.filter((x) => x !== "period");
      if (!nm.length) nm = ["expenses"];
      setProf({
        ...prof,
        name: name.trim() || prof.name,
        gender,
        modules: nm,
        familyName: family.trim(),
        familyGender: famG,
        carName: car.trim(),
        ride,
        monthStartDay: clamp(parseInt(startDay) || 1, 1, 28),
        city,
        prayerMethod: Number(prayMethod) || 0,
        salary: num(salary) > 0 ? num(salary) : null,
        heightCm: num(height) || null,
        goalKg: num(goal) || null,
      });
      toast("اتحفظ ✓");
    };
    const wipeAll = async () => {
      if (
        confirmDo(
          "هتمسح كل بياناتك من الجهاز والسحابة نهائيًا (وكل النسخ الاحتياطية كمان). متأكد؟"
        ) &&
        confirmDo("آخر تأكيد: مفيش رجوع.")
      ) {
        await wipe();
        try {
          Object.keys(localStorage)
            .filter((k) => k.indexOf("allinone:" + user.id) === 0)
            .forEach((k) => localStorage.removeItem(k));
        } catch (e) {}
        try {
          await sb.auth.signOut();
        } catch (e) {}
        location.reload();
      }
    };
    const sec = (t) =>
      h(
        "div",
        { style: { fontWeight: 900, fontSize: 14, margin: "16px 0 8px" } },
        t
      );
    const pick = (val, cur, set, label) =>
      h(
        "button",
        {
          type: "button",
          className: "chip" + (cur === val ? " on" : ""),
          style: { flex: 1, padding: 10 },
          onClick: () => set(val),
        },
        label
      );
    return h(
      "div",
      { className: "fade" },
      h(
        "div",
        { className: "card", style: { marginBottom: 4 } },
        h("div", { style: { fontSize: 12, color: "var(--muted)" } }, "الحساب"),
        h(
          "div",
          { style: { fontWeight: 800, direction: "ltr", textAlign: "right" } },
          user.email
        )
      ),
      grp(
        "info",
        "👤 بياناتك",
        h(
          "div",
          null,
          h(
            Field,
            { label: "الاسم" },
            h("input", {
              value: name,
              onChange: (e) => setName(e.target.value),
              maxLength: 40,
            })
          ),
          h(
            Field,
            { label: "أنا" },
            h(
              "div",
              { style: { display: "flex", gap: 8 } },
              pick("m", gender, setGender, "👨 ولد"),
              pick("f", gender, setGender, "👩 بنت")
            )
          ),
          h(
            Field,
            { label: "اسم الفرد (ميزانية العائلة)" },
            h("input", {
              value: family,
              onChange: (e) => setFamily(e.target.value),
              maxLength: 30,
            })
          ),
          h(
            Field,
            { label: "الفرد ده" },
            h(
              "div",
              { style: { display: "flex", gap: 8 } },
              pick("m", famG, setFamG, "👦 ولد"),
              pick("f", famG, setFamG, "👧 بنت")
            )
          ),
          h(
            Field,
            { label: "العربية" },
            h("input", {
              value: car,
              onChange: (e) => setCar(e.target.value),
              maxLength: 40,
            })
          ),
          h(
            Field,
            { label: "بشتغل بالعربية في النقل الذكي (إندرايف / أوبر)" },
            h(
              "div",
              { style: { display: "flex", gap: 8 } },
              pick(true, ride, setRide, "أيوه"),
              pick(false, ride, setRide, "لأ")
            )
          ),
          h(
            Field,
            {
              label: "الشهر المالي بيبدأ يوم",
              hint: "1 = الشهر العادي. لو مرتبك بينزل يوم 25 مثلاً اكتب 25، وكل شهر هيتحسب من 25 لـ 24 (في المصروفات والعربية). الالتزامات الثابتة بتتخصم أوتوماتيك في اليوم ده.",
            },
            h("input", {
              type: "number",
              inputMode: "numeric",
              min: 1,
              max: 28,
              value: startDay,
              onChange: (e) => setStartDay(e.target.value),
            })
          ),
          h(
            Field,
            {
              label: "المدينة",
              hint: "بتتستخدم في مواقيت الصلاة والأذان لو إذن الموقع مقفول.",
            },
            h(
              "select",
              { value: city, onChange: (e) => setCity(e.target.value) },
              h("option", { value: "" }, "مش محددة"),
              CITIES.map((c) => h("option", { key: c[0], value: c[0] }, c[1]))
            )
          ),
          h(
            Field,
            {
              label: "طريقة حساب المواقيت",
              hint: "«تلقائي» بياخد طريقة المدينة، والافتراضي هو الهيئة المصرية.",
            },
            h(
              "select",
              {
                value: String(prayMethod),
                onChange: (e) => setPrayMethod(Number(e.target.value)),
              },
              PRAYER_METHODS.map((m) =>
                h("option", { key: m[0], value: String(m[0]) }, m[1])
              )
            )
          ),
          h(
            Field,
            {
              label: "المرتب الشهري (اختياري)",
              hint: "بيبدأ منه تقسيم المرتب 50/30/20 لو مسجلتش دخل الشهر.",
            },
            h("input", {
              type: "number",
              inputMode: "decimal",
              value: salary,
              onChange: (e) => setSalary(e.target.value),
            })
          ),
          h(
            "div",
            { style: { display: "flex", gap: 10 } },
            h(
              "div",
              { style: { flex: 1 } },
              h(
                Field,
                { label: "الطول (سم)" },
                h("input", {
                  type: "number",
                  inputMode: "decimal",
                  value: height,
                  onChange: (e) => setHeight(e.target.value),
                })
              )
            ),
            h(
              "div",
              { style: { flex: 1 } },
              h(
                Field,
                { label: "الوزن المستهدف" },
                h("input", {
                  type: "number",
                  inputMode: "decimal",
                  value: goal,
                  onChange: (e) => setGoal(e.target.value),
                })
              )
            )
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              onClick: saveInfo,
            },
            "حفظ"
          )
        )
      ),
      grp(
        "mods",
        "🧩 الأقسام",
        h(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: 8 } },
          modsFor(prof).map((m) =>
            h(
              "button",
              {
                key: m.id,
                className:
                  "chip" +
                  ((
                    m.id === "daily"
                      ? !prof.hideDaily
                      : m.id === "fit"
                      ? !prof.hideFit
                      : mods.includes(m.id)
                  )
                    ? " on"
                    : ""),
                onClick: () => toggle(m.id),
              },
              m.icon + " " + modTitle(m.id, prof)
            )
          ),
          h(
            "div",
            { style: { fontSize: 11, color: "var(--muted)", width: "100%" } },
            "إخفاء قسم مابيمسحش بياناته."
          )
        )
      ),
      grp(
        "theme",
        "🎨 المظهر",
        h(
          "div",
          { style: { display: "flex", gap: 8 } },
          [
            ["auto", "🌗 تلقائي"],
            ["dark", "🌙 داكن"],
            ["light", "☀️ فاتح"],
          ].map(([k, l]) =>
            h(
              "button",
              {
                key: k,
                className: "chip" + (theme === k ? " on" : ""),
                onClick: () => setTheme(k),
              },
              l
            )
          )
        )
      ),
      grp(
        "backup",
        "☁️ نسخك الاحتياطية",
        h("div", { id: "backup-panel" }, h(BackupPanel, {}))
      ),
      grp("apk", "📲 تنزيل نسخة أندرويد", h(ApkCard, {})),
      h(
        "div",
        {
          style: {
            textAlign: "center",
            fontSize: 11,
            color: "var(--muted)",
            margin: "14px 0 4px",
          },
        },
        "نسخة التطبيق: " + APP_VERSION
      ),
      sec("الحساب"),
      h(
        "div",
        { style: { display: "grid", gap: 8 } },
        h(
          "button",
          { className: "btn btn-ghost", onClick: onLogout },
          "تسجيل الخروج"
        ),
        h(
          "button",
          { className: "btn btn-danger", onClick: wipeAll },
          "مسح كل بياناتي"
        )
      ),
      toastNode
    );
  }

  // ══════════════════════════════════════════════════════════════
  // الهيكل الرئيسي
  // ══════════════════════════════════════════════════════════════
  function Shell({ user }) {
    const { get, set, sync, flush, all } = useData();
    const prof = get("profile", {});
    START_DAY = clamp(parseInt(prof.monthStartDay) || 1, 1, 28);
    const setProf = (p) => set("profile", p);
    // المدينة وطريقة الحساب: بيستخدموا في مواقيت الصلاة والأذان (في app.js وفي athkar.js)
    const profCity = cityOf(prof),
      profMethod = prayerMethodOf(prof);
    if (lsGet("allinone:prayerMethod", 0) !== profMethod)
      lsSet("allinone:prayerMethod", profMethod);
    window.ALLINONE_PRAYER = {
      method: profMethod,
      lat: profCity ? profCity.lat : null,
      lon: profCity ? profCity.lon : null,
      city: profCity ? profCity.name : "",
    };
    // إشعارات العربية بتتجدّد من أي شاشة لما البيانات أو اليوم يتغيّر
    const carN = get("car", {});
    const carKey = JSON.stringify([
      !!carN.notif,
      carN.odo,
      carN.odoAt,
      carN.svc,
      (carN.entries || []).filter((e) => e.dueKm > 0),
      START_DAY,
      todayStr(),
    ]);
    useEffect(() => {
      if (carN.notif) svcSchedule(carN);
    }, [carKey]);
    const expR = get("expRemind", {});
    const spentToday =
      (get("expenses", {}).items || []).some(
        (i) => i.type !== "inc" && i.date === todayStr()
      ) ||
      (get("family", {}).items || []).some(
        (i) => i.link && i.date === todayStr()
      );
    const expOn =
      !expR.off && (!prof.modules || prof.modules.includes("expenses"));
    useEffect(() => {
      expSchedule({ ...expR, off: !expOn }, spentToday);
    }, [expOn, expR.am, expR.mid, expR.pm, spentToday, todayStr()]);
    const [mode, setModeS] = useState(themeMode());
    const [mailOff, setMailOff] = useState(false);
    const [mailSent, setMailSent] = useState(false);
    const mailPending = !!(
      user &&
      user.email &&
      !user.email_confirmed_at &&
      !user.confirmed_at
    );
    const [, setTick] = useState(0);
    const setTheme = (t) => {
      lsSet("allinone:themeMode", t);
      lsSet("allinone:themeOv", null);
      setModeS(t);
    };
    const theme = themeNow();
    const toggleTheme = () => {
      const nx = theme === "dark" ? "light" : "dark";
      if (mode === "auto") {
        const w = nightWin(),
          d = new Date(),
          b = new Date(d),
          n = d.getHours() * 60 + d.getMinutes();
        if (autoThemeNow() === "dark") {
          if (n >= w.mg) b.setDate(b.getDate() + 1);
          b.setHours(Math.floor(w.sr / 60), w.sr % 60, 0, 0);
        } else b.setHours(Math.floor(w.mg / 60), w.mg % 60, 0, 0);
        lsSet("allinone:themeOv", { t: nx, until: b.getTime() });
        setTick((x) => x + 1);
      } else setTheme(nx);
    };
    useEffect(() => {
      const rf = () => {
        refreshThemeTimes().then((ok) => {
          if (ok) setTick((x) => x + 1);
        });
      };
      rf();
      const i = setInterval(() => {
          rf();
          setTick((x) => x + 1);
        }, 60000),
        v = () => {
          rf();
          setTick((x) => x + 1);
        };
      document.addEventListener("visibilitychange", v);
      return () => {
        clearInterval(i);
        document.removeEventListener("visibilitychange", v);
      };
    }, []);
    useEffect(() => {
      document.documentElement.setAttribute("data-theme", theme);
      const m = document.querySelector('meta[name="theme-color"]');
      if (m) m.content = theme === "dark" ? "#0d2326" : "#fef7e5";
    }, [theme]);
    const [screen, setScreen] = useState(
      (history.state && history.state.s) || "home"
    );
    useEffect(() => {
      const p = (e) => setScreen((e.state && e.state.s) || "home");
      window.addEventListener("popstate", p);
      if (screen !== "home") {
        history.replaceState({ s: "home" }, "");
        history.pushState({ s: screen }, "");
      } else history.replaceState({ s: "home" }, "");
      return () => window.removeEventListener("popstate", p);
    }, []);
    const go = (s) => {
      history.pushState({ s }, "");
      setScreen(s);
      window.scrollTo(0, 0);
    };
    const back = () => history.back();
    window.__shellScreen = screen;
    useEffect(() => {
      const AP =
        window.Capacitor &&
        window.Capacitor.Plugins &&
        window.Capacitor.Plugins.App;
      if (!AP || !AP.addListener) return;
      let hd;
      const r = AP.addListener("backButton", () => {
        if (window.__shellScreen && window.__shellScreen !== "home")
          history.back();
        else if (AP.exitApp) AP.exitApp();
      });
      Promise.resolve(r).then((x) => {
        hd = x;
      });
      return () => {
        try {
          hd && hd.remove && hd.remove();
        } catch (e) {}
      };
    }, []);
    const goHome = () => {
      if (screen === "home") {
        window.scrollTo(0, 0);
        return;
      }
      history.pushState({ s: "home" }, "");
      setScreen("home");
      window.scrollTo(0, 0);
    };
    const goBackup = () => {
      flush();
      window.__scrollBackup = true;
      if (screen === "settings") {
        window.dispatchEvent(new Event("allinone:open-backup"));
        setTimeout(() => {
          const el = document.getElementById("backup-panel");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 200);
        window.__scrollBackup = false;
      } else go("settings");
    };
    const [pull, setPull] = useState(0);
    const pullRef = useRef({ y: null });
    useEffect(() => {
      const ok = (t) =>
        !(
          t &&
          t.closest &&
          t.closest("input,textarea,select,[role=dialog],.no-pull")
        );
      const ts = (e) => {
        pullRef.current.y =
          window.scrollY <= 0 && e.touches.length === 1 && ok(e.target)
            ? e.touches[0].clientY
            : null;
      };
      const tm = (e) => {
        const y0 = pullRef.current.y;
        if (y0 == null) return;
        const dy = e.touches[0].clientY - y0;
        if (window.scrollY > 0 || dy < 0) {
          setPull(0);
          return;
        }
        setPull(Math.min(dy, 140));
      };
      const te = () => {
        const d = pullRef.current.y != null;
        pullRef.current.y = null;
        setPull((p) => {
          if (d && p >= 100)
            setTimeout(() => window.__goHome && window.__goHome(), 0);
          return 0;
        });
      };
      document.addEventListener("touchstart", ts, { passive: true });
      document.addEventListener("touchmove", tm, { passive: true });
      document.addEventListener("touchend", te, { passive: true });
      return () => {
        document.removeEventListener("touchstart", ts);
        document.removeEventListener("touchmove", tm);
        document.removeEventListener("touchend", te);
      };
    }, []);
    window.__goHome = () => {
      if (!prof.onboarded) {
        location.reload();
        return;
      }
      if (screen !== "home" && screen !== "athkar") goHome();
    };
    useEffect(() => {
      if (!prof.onboarded) return;
      const k = "allinone:" + user.id + ":lastSnap";
      if (lsGet(k, "") === todayStr()) return;
      (async () => {
        if (await writeSnap(user, all())) {
          lsSet(k, todayStr());
          pruneSnaps(user);
        }
      })();
    }, [prof.onboarded]);
    useEffect(() => {
      const MA = window.AllInOneAthkar;
      if (MA && prof.onboarded) {
        MA.init(
          user.id,
          {
            all: () => get("athkar_prefs", {}),
            set: (k, v) =>
              set("athkar_prefs", (d) => ({ ...(d || {}), [k]: v })),
          },
          { sb }
        );
        MA.boot();
      }
    }, [prof.onboarded]);
    useEffect(() => {
      if (!prof.onboarded) return;
      const onA = (e) => {
        const k = e.detail && e.detail.key;
        if (k === "athkar_morning" || k === "athkar_evening")
          dailyTick(set, todayStr(), (x) => {
            const a = dailyAuto(x.t);
            return (
              a && a.k === (k === "athkar_morning" ? "morning" : "evening")
            );
          });
      };
      const onS = (e) => {
        const nm = nzAr(e.detail && e.detail.name);
        if (nm)
          dailyTick(set, todayStr(), (x) => {
            const a = dailyAuto(x.t);
            return (
              a &&
              a.k === "surah" &&
              (a.name === nm || a.name === nzAr("ال" + nm))
            );
          });
      };
      window.addEventListener("allinone:athkar-done", onA);
      window.addEventListener("allinone:surah-read", onS);
      return () => {
        window.removeEventListener("allinone:athkar-done", onA);
        window.removeEventListener("allinone:surah-read", onS);
      };
    }, [prof.onboarded]);
    const [adhanTap, setAdhanTap] = useState("");
    useEffect(() => {
      const applyGo = (g) => {
        if (!g || g === "none") return;
        if (g === "adhan") {
          const MA = window.AllInOneAthkar;
          if (MA && MA.playAdhan)
            MA.playAdhan().then((ok) => setAdhanTap(ok ? "playing" : "tap"));
          return;
        }
        if (
          g === "quran" ||
          g === "athkar" ||
          g === "tasbih" ||
          g.indexOf("athkar_") === 0
        ) {
          window.__pendingGo = g;
          go("athkar");
          window.dispatchEvent(new Event("rafiqi-go"));
        } else {
          const [mod, sub] = String(
            g === "walk"
              ? "fit:walk"
              : g === "tahwish" || g === "finance_add"
              ? "expenses"
              : g
          ).split(":");
          if (!["car", "fit", "expenses", "goals", "meals"].includes(mod))
            return goHome();
          window.__navTo = {
            mod,
            sub: sub || (mod === "expenses" ? "exp" : ""),
          };
          if (window.__shellScreen !== mod) go(mod);
          window.dispatchEvent(new Event("allinone:nav"));
        }
      };
      const onMsg = (e) => {
        if (e.data && e.data.type === "go") applyGo(e.data.go);
      };
      const onNat = (e) => {
        window.__nativeGo = null;
        applyGo(e.detail);
      };
      window.addEventListener("allinone:go", onNat);
      if (window.__nativeGo) {
        const g0 = window.__nativeGo;
        window.__nativeGo = null;
        setTimeout(() => applyGo(g0), 600);
      }
      if ("serviceWorker" in navigator)
        navigator.serviceWorker.addEventListener("message", onMsg);
      try {
        const u = new URL(location.href);
        const g = u.searchParams.get("go");
        if (g) {
          u.searchParams.delete("go");
          history.replaceState(
            history.state,
            "",
            u.pathname + u.search + u.hash
          );
          setTimeout(() => applyGo(g), 400);
        }
      } catch (e) {}
      return () => {
        window.removeEventListener("allinone:go", onNat);
        if ("serviceWorker" in navigator)
          navigator.serviceWorker.removeEventListener("message", onMsg);
      };
    }, [prof.onboarded]);
    useEffect(() => {
      const C = window.Capacitor;
      if (!(C && C.isNativePlatform && C.isNativePlatform())) return;
      const open = (g) => {
        if (!g) return;
        window.__nativeGo = g;
        window.dispatchEvent(new CustomEvent("allinone:go", { detail: g }));
      };
      const LN = C.Plugins && C.Plugins.LocalNotifications;
      let hd;
      if (LN && LN.addListener)
        Promise.resolve(
          LN.addListener("localNotificationActionPerformed", (ev) =>
            open(notifGo(ev && ev.notification))
          )
        ).then((x) => {
          hd = x;
        });
      // إشعار عداد الخطوات الثابت (من خدمة الأندرويد)
      const readNav = () => {
        const P = nativePrefs();
        if (P && document.visibilityState === "visible")
          P.get({ key: "nav_go" })
            .then((r) => {
              if (r && r.value) {
                P.remove({ key: "nav_go" });
                open(String(r.value).split("|")[0]);
              }
            })
            .catch(() => {});
      };
      const later = () => {
        readNav();
        setTimeout(readNav, 700);
      };
      later();
      document.addEventListener("visibilitychange", later);
      return () => {
        document.removeEventListener("visibilitychange", later);
        try {
          hd && hd.remove && hd.remove();
        } catch (e) {}
      };
    }, [prof.onboarded]);
    if (!prof.onboarded)
      return h(Onboarding, {
        defaultName: (user.user_metadata && user.user_metadata.name) || "",
        email: user.email,
        onLogout: async () => {
          await flush();
          await sb.auth.signOut();
        },
        onDone: (p) => setProf(p),
      });
    const mods = (prof.modules || [])
      .filter((id) => id !== "daily" && id !== "fit")
      .concat(prof.hideFit ? [] : ["fit"])
      .concat(prof.hideDaily ? [] : ["daily"])
      .filter((id) => modsFor(prof).some((m) => m.id === id));
    const valid =
      screen === "home" ||
      screen === "settings" ||
      screen === "feedback" ||
      mods.includes(screen);
    const cur = valid ? screen : "home";
    let body;
    if (cur === "home") {
      const hr = new Date().getHours();
      const greet =
        hr < 5
          ? "سهران؟"
          : hr < 12
          ? "صباح الخير"
          : hr < 18
          ? "نهارك سعيد"
          : "مساء الخير";
      body = h(
        "div",
        { className: "fade" },
        h(
          "div",
          { style: { margin: "6px 2px 18px" } },
          h(
            "div",
            { style: { fontSize: 13, color: "var(--muted)", fontWeight: 700 } },
            greet
          ),
          h(
            "div",
            { style: { fontSize: 26, fontWeight: 900 } },
            prof.name || ""
          )
        ),
        h(UpdateBanner, { go }),
        h(HomeMotivation, null),
        h(
          "div",
          {
            style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
          },
          mods.map((id) => {
            const m = MODULES.find((x) => x.id === id);
            return h(
              "button",
              {
                key: id,
                onClick: () => go(id),
                className: "card",
                style: {
                  textAlign: "right",
                  cursor: "pointer",
                  padding: 16,
                  minHeight: 120,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  color: "var(--text)",
                },
              },
              h("span", { style: { fontSize: 32 } }, m.icon),
              h(
                "span",
                { style: { fontWeight: 900, fontSize: 15, lineHeight: 1.5 } },
                modTitle(id, prof)
              )
            );
          })
        ),
        SOON.length > 0 &&
          h(
            "div",
            {
              style: {
                marginTop: 18,
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                alignItems: "center",
                color: "var(--muted)",
                fontSize: 12,
              },
            },
            h("span", null, "قريبًا:"),
            SOON.map((s) =>
              h(
                "span",
                {
                  key: s.title,
                  className: "chip",
                  style: { opacity: 0.6, cursor: "default" },
                },
                s.icon + " " + s.title
              )
            )
          )
      );
    } else if (cur === "feedback") body = h(FeedbackScreen, { user, back });
    else if (cur === "settings")
      body = h(SettingsScreen, {
        prof,
        setProf,
        theme: mode,
        setTheme,
        onLogout: async () => {
          await flush();
          await sb.auth.signOut();
        },
      });
    else if (cur === "expenses")
      body = h(ExpensesModule, {
        docKey: "expenses",
        who: "",
        ride: !!prof.ride,
      });
    else if (cur === "family") body = h(FamilyModule, { prof });
    else if (cur === "period") body = h(PeriodTracker, { docKey: "period" });
    else if (cur === "goals") body = h(GoalsHub, {});
    else if (cur === "daily") body = h(DailyModule, {});
    else if (cur === "car") body = h(CarModule, { prof });
    else if (cur === "weight") body = h(WeightModule, { prof });
    else if (cur === "fit") body = h(FitModule, { prof, go });
    else if (cur === "meals") body = h(MealsModule, {});
    else if (cur === "athkar") body = h(AthkarModule, { user });
    const title =
      cur === "home"
        ? APP_NAME
        : cur === "settings"
        ? "الإعدادات"
        : cur === "feedback"
        ? "ابعت فيدباك"
        : modTitle(cur, prof);
    const syncTxt =
      sync === "saving"
        ? "⏳"
        : sync === "error"
        ? "⚠️"
        : sync === "offline"
        ? "📴"
        : "☁️";
    return h(
      "div",
      {
        style: {
          maxWidth: 520,
          margin: "0 auto",
          padding: "0 14px calc(40px + env(safe-area-inset-bottom))",
        },
      },
      pull > 20 &&
        cur !== "home" &&
        cur !== "athkar" &&
        h(
          "div",
          {
            style: {
              position: "fixed",
              top: "calc(8px + env(safe-area-inset-top))",
              left: 0,
              right: 0,
              textAlign: "center",
              zIndex: 50,
              pointerEvents: "none",
              transform: "translateY(" + Math.min(pull / 3, 40) + "px)",
            },
          },
          h(
            "span",
            { className: "chip on", style: { fontSize: 12 } },
            pull >= 100 ? "↓ سيب للرجوع للرئيسية" : "↓ كمّل السحب للرئيسية"
          )
        ),
      h(
        "header",
        {
          id: "app-top-header",
          style: {
            position: "sticky",
            top: 0,
            zIndex: 20,
            background: "var(--bg)",
            display: "flex",
            alignItems: "center",
            gap: cur === "athkar" ? 5 : 10,
            padding: "calc(12px + env(safe-area-inset-top)) 0 10px",
          },
        },
        cur !== "home" &&
          h(
            "button",
            {
              className: "btn btn-ghost",
              onClick: back,
              "aria-label": "رجوع",
              style: { padding: "6px 13px" },
            },
            "→"
          ),
        h("img", {
          src: "icon-192.png",
          alt: "الرئيسية",
          title: "الرئيسية",
          onClick: goHome,
          width: 34,
          height: 34,
          style: { borderRadius: 10, cursor: "pointer" },
        }),
        h(
          "div",
          {
            style: {
              flex: 1,
              minWidth: 0,
              fontWeight: 900,
              fontSize: cur === "athkar" ? 15 : 18,
              lineHeight: 1.4,
            },
          },
          title
        ),
        h(
          "span",
          {
            title:
              sync === "error"
                ? "في تعديلات لسه ماتحفظتش على السحابة"
                : "النسخ الاحتياطية",
            onClick: goBackup,
            role: "button",
            "aria-label": "النسخ الاحتياطية",
            style: { fontSize: 17, cursor: "pointer", padding: 4 },
          },
          syncTxt
        ),
        cur === "home" &&
          h(
            "div",
            { style: { position: "relative" } },
            h(
              "button",
              {
                className: "btn btn-ghost",
                onClick: () => go("feedback"),
                "aria-label": "ابعت اقتراحك أو مشكلتك",
                style: { padding: "6px 13px" },
              },
              "✉️"
            ),
            h(
              "span",
              {
                onClick: () => go("feedback"),
                style: {
                  position: "absolute",
                  top: "100%",
                  left: "50%",
                  transform: "translateX(-50%)",
                  marginTop: 3,
                  fontSize: 9,
                  color: "var(--muted)",
                  lineHeight: 1.25,
                  textAlign: "center",
                  width: 74,
                  cursor: "pointer",
                },
              },
              "ابعت اقتراحك أو مشكلتك"
            )
          ),
        cur === "athkar" &&
          h(
            "button",
            {
              className: "btn btn-ghost",
              onClick: toggleTheme,
              "aria-label": "تغيير الثيم ليل / نهار",
              title: "ليل / نهار",
              style: { padding: "6px 9px", flexShrink: 0 },
            },
            theme === "dark" ? "☀️" : "🌙"
          ),
        cur === "settings" &&
          h(
            "button",
            {
              className: "btn btn-ghost",
              onClick: () => go("feedback"),
              "aria-label": "ابعت فيدباك",
              title: "ابعت فيدباك",
              style: { padding: "6px 11px" },
            },
            "✉️"
          ),
        cur !== "settings" &&
          cur !== "feedback" &&
          h(
            "button",
            {
              className: "btn btn-ghost",
              onClick: () => go("settings"),
              "aria-label": "الإعدادات",
              style: { padding: "6px 11px" },
            },
            "⚙️"
          )
      ),
      adhanTap &&
        h(
          "div",
          {
            style: {
              position: "fixed",
              bottom: "calc(20px + env(safe-area-inset-bottom))",
              left: 0,
              right: 0,
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              alignItems: "center",
              gap: 8,
              zIndex: 60,
              padding: "0 12px",
            },
          },
          window.__adhanInfo &&
            h(
              "div",
              {
                style: {
                  flexBasis: "100%",
                  textAlign: "center",
                  fontSize: 11,
                  color: "var(--muted)",
                  background: "var(--card)",
                  borderRadius: 10,
                  padding: "4px 8px",
                },
              },
              window.__adhanInfo
            ),
          adhanTap === "tap" &&
            h(
              "button",
              {
                className: "btn btn-primary",
                onClick: () => {
                  const MA = window.AllInOneAthkar;
                  MA.playAdhan().then((ok) => setAdhanTap(ok ? "playing" : ""));
                },
              },
              "▶ شغّل الأذان"
            ),
          h(
            "button",
            {
              className: "btn btn-ghost",
              style: { background: "var(--card)" },
              onClick: () => {
                const MA = window.AllInOneAthkar;
                if (MA && MA.stopAdhan) MA.stopAdhan();
                setAdhanTap("");
              },
            },
            adhanTap === "tap" ? "✕" : "⏹ إيقاف الأذان"
          )
        ),
      mailPending &&
        !mailOff &&
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: 8,
              margin: "0 0 14px",
              padding: "10px 12px",
              borderRadius: 16,
              background: "var(--card2)",
              border: "1px solid var(--line)",
            },
          },
          h(
            "div",
            {
              style: {
                flex: 1,
                fontSize: 12.5,
                lineHeight: 1.7,
                fontWeight: 700,
              },
            },
            mailSent
              ? "✅ بعتنا الرسالة تاني — بص على إيميلك."
              : "فعّل إيميلك (" +
                  user.email +
                  ") — التطبيق شغال عادي، والتفعيل بس بيحمي حسابك."
          ),
          !mailSent &&
            h(
              "button",
              {
                className: "chip",
                onClick: async () => {
                  try {
                    await sb.auth.resend({ type: "signup", email: user.email });
                    setMailSent(true);
                  } catch (e) {}
                },
              },
              "ابعت تاني"
            ),
          h(
            "button",
            {
              "aria-label": "إخفاء",
              onClick: () => setMailOff(true),
              style: {
                background: "none",
                border: "none",
                color: "var(--muted)",
                fontSize: 15,
                cursor: "pointer",
              },
            },
            "✕"
          )
        ),
      body
    );
  }

  function App() {
    const [session, setSession] = useState(undefined);
    const [recovery, setRecovery] = useState(false);
    useEffect(() => {
      sb.auth.getSession().then(({ data }) => setSession(data.session || null));
      const { data: sub } = sb.auth.onAuthStateChange((ev, s) => {
        if (ev === "PASSWORD_RECOVERY") setRecovery(true);
        setSession(s || null);
      });
      return () => sub.subscription.unsubscribe();
    }, []);
    useEffect(() => {
      document.documentElement.setAttribute("data-theme", themeNow());
    }, []);
    if (session === undefined) return h(Splash, { text: "…" });
    if (!session) return h(AuthScreen, {});
    if (recovery) return h(NewPassword, { onDone: () => setRecovery(false) });
    return h(
      DataProvider,
      { user: session.user, key: session.user.id },
      h(Shell, { user: session.user })
    );
  }
  function NewPassword({ onDone }) {
    const [pw, setPw] = useState("");
    const [err, setErr] = useState("");
    const [busy, setBusy] = useState(false);
    const go = async () => {
      if (pw.length < 6) return setErr("الباسورد 6 حروف على الأقل.");
      setBusy(true);
      const { error } = await sb.auth.updateUser({ password: pw });
      setBusy(false);
      if (error) setErr(authErr(error.message));
      else onDone();
    };
    return h(
      "div",
      {
        style: {
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 18,
        },
      },
      h(
        "div",
        { className: "card", style: { width: "100%", maxWidth: 400 } },
        h(
          "div",
          { style: { fontWeight: 900, fontSize: 18, marginBottom: 12 } },
          "باسورد جديد"
        ),
        h(
          Field,
          { label: "الباسورد الجديد" },
          h(PwInput, {
            value: pw,
            onChange: (e) => setPw(e.target.value),
            autoFocus: true,
          })
        ),
        err &&
          h(
            "div",
            {
              style: { color: "var(--danger)", fontSize: 13, marginBottom: 8 },
            },
            err
          ),
        h(
          "button",
          {
            className: "btn btn-primary",
            style: { width: "100%" },
            disabled: busy,
            onClick: go,
          },
          "حفظ"
        )
      )
    );
  }

  // ══════════════════════════════════════════════════════════════
  // تنظيم الوجبات
  // ══════════════════════════════════════════════════════════════
  const MEAL_DAYS = [
    "السبت",
    "الأحد",
    "الإثنين",
    "الثلاثاء",
    "الأربعاء",
    "الخميس",
    "الجمعة",
  ];
  const MEAL_COLS = [
    ["breakfast", "🍳 فطار"],
    ["lunch", "🍛 غداء"],
    ["dinner", "🍽️ عشاء"],
    ["drinks", "🥤 مشروبات"],
    ["notes", "📝 ملاحظات"],
  ];
  const addDaysStr = (ds, k) => {
    const [y, m, d] = ds.split("-").map(Number);
    const dt = new Date(y, m - 1, d + k);
    return (
      dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate())
    );
  };
  const weekDatesFor = (off) => {
    const t = new Date();
    const diff = (t.getDay() + 1) % 7;
    const sat = new Date(
      t.getFullYear(),
      t.getMonth(),
      t.getDate() - diff + off * 7
    );
    const base =
      sat.getFullYear() +
      "-" +
      pad(sat.getMonth() + 1) +
      "-" +
      pad(sat.getDate());
    return MEAL_DAYS.map((_, i) => addDaysStr(base, i));
  };

  // ══════════════════════════════════════════════════════════════
  // مدرّبي — مدرّب تمارين وأكل ذكي (أسئلة بالترتيب + خطة كاملة + ربط بالميزان والأهداف اليومية)
  // ══════════════════════════════════════════════════════════════
  const FIT_DAYS = [
    "السبت",
    "الأحد",
    "الاثنين",
    "الثلاثاء",
    "الأربعاء",
    "الخميس",
    "الجمعة",
  ]; // 0 = السبت
  const fitDayIdx = (d) => ((d || new Date()).getDay() + 1) % 7;
  const FIT_MUSCLES = [
    ["chest", "الصدر"],
    ["triceps", "الترايسبس"],
    ["back", "الضهر (Lats)"],
    ["biceps", "الباي"],
    ["shoulders", "الكتف"],
    ["abs", "البطن"],
    ["forearms", "الساعد"],
    ["traps", "الترابس"],
    ["glutes", "الجلوتس"],
    ["quads", "الفخذ الأمامي"],
    ["hams", "الفخذ الخلفي"],
    ["calves", "السمانة"],
  ];
  const FIT_MN = Object.fromEntries(FIT_MUSCLES);
  const FIT_EQ = {
    none: { t: "جسمي بس (من غير أدوات)", i: "🤸", a: ["bw"] },
    db: { t: "دمبل بس", i: "🏋️", a: ["bw", "db"] },
    garage: { t: "جيم بيت (بار وأثقال)", i: "🏠", a: ["bw", "db", "bb", "pu"] },
    full: {
      t: "جيم كامل (أجهزة وبارات)",
      i: "🏟️",
      a: ["bw", "db", "bb", "pu", "mc"],
    },
    custom: { t: "مخصّص", i: "⚙️", a: [] },
  };
  const FIT_EQ_PARTS = [
    ["db", "دمبلز"],
    ["bb", "بار وأثقال"],
    ["pu", "بار عقلة"],
    ["mc", "أجهزة وكابل"],
  ];
  // [id, الاسم, العضلة, الأداة, مركّب؟, نصيحة, علامة إصابة]
  const FIT_EX = [
    [
      "pushup",
      "ضغط (Push-ups)",
      "chest",
      "bw",
      1,
      "الجسم خط مستقيم، انزل لحد ما صدرك يقرّب من الأرض.",
      "shoulder",
    ],
    [
      "pushup_wide",
      "ضغط واسع",
      "chest",
      "bw",
      0,
      "إيدك أوسع من كتفك شوية، حس بالشدّ في الصدر.",
    ],
    [
      "dbpress",
      "ضغط دمبل (على الأرض)",
      "chest",
      "db",
      1,
      "انزل بتحكّم ٢ ثانية واضغط لفوق بقوة.",
    ],
    [
      "dbfly",
      "فتح دمبل (Fly)",
      "chest",
      "db",
      0,
      "ديّق كوعك شوية وافتح لحد مستوى الصدر.",
    ],
    [
      "bench",
      "بنش بريس بالبار",
      "chest",
      "bb",
      1,
      "كتفك لورا ولزق، والبار ينزل لنص الصدر.",
      "shoulder",
    ],
    [
      "cablefly",
      "كابل كروس أوفر",
      "chest",
      "mc",
      0,
      "اضغط الصدر في آخر الحركة ثانية.",
    ],
    [
      "pikepush",
      "ضغط كتف (Pike)",
      "shoulders",
      "bw",
      1,
      "الوِرك لفوق على شكل V وانزل براسك لقدّام.",
      "shoulder",
    ],
    [
      "dbohp",
      "ضغط كتف بالدمبل",
      "shoulders",
      "db",
      1,
      "اضغط لفوق من غير ما تقوّس ضهرك.",
      "shoulder",
    ],
    [
      "lateral",
      "رفرفة جانبي دمبل",
      "shoulders",
      "db",
      0,
      "ارفع لحد مستوى الكتف وانزل ببطء.",
    ],
    [
      "ohp",
      "ضغط كتف بالبار",
      "shoulders",
      "bb",
      1,
      "شدّ بطنك وماتميّلش لورا.",
      "shoulder",
    ],
    [
      "machshoulder",
      "ضغط كتف على الجهاز",
      "shoulders",
      "mc",
      1,
      "ضهرك لزق في المسند.",
    ],
    [
      "bwrow",
      "سحب مقلوب تحت ترابيزة ثابتة",
      "back",
      "bw",
      1,
      "اسحب صدرك للبار وشد لوحَي الكتف.",
      "back",
    ],
    [
      "superman",
      "سوبرمان",
      "back",
      "bw",
      0,
      "ارفع إيدك ورجلك مع بعض وثبّت ثانيتين.",
    ],
    [
      "dbrow",
      "سحب دمبل بإيد واحدة",
      "back",
      "db",
      1,
      "ظهرك مستقيم واسحب الكوع لورا ناحية الوِرك.",
      "back",
    ],
    [
      "pullup",
      "عقلة (Pull-ups)",
      "back",
      "pu",
      1,
      "انزل كامل واطلع بصدرك للبار.",
    ],
    [
      "bbrow",
      "سحب بالبار (Row)",
      "back",
      "bb",
      1,
      "نص جسمك مايل وضهرك مفرود.",
      "back",
    ],
    [
      "latpull",
      "سحب أمامي على الجهاز",
      "back",
      "mc",
      1,
      "اسحب البار لأعلى صدرك مش ورا الرقبة.",
    ],
    [
      "bwcurl",
      "باي بالمنشفة (مقاومة)",
      "biceps",
      "bw",
      0,
      "قاوم بإيدك التانية طول الحركة.",
    ],
    ["dbcurl", "باي دمبل", "biceps", "db", 0, "الكوع ثابت جنب جسمك."],
    [
      "hammer",
      "هامر كيرل",
      "biceps",
      "db",
      0,
      "كفّك في وضع المطرقة، حركة بطيئة.",
    ],
    ["bbcurl", "باي بالبار", "biceps", "bb", 0, "من غير تأرجح بجسمك."],
    ["cablecurl", "باي كابل", "biceps", "mc", 0, "اضغط في الأعلى ثانية."],
    [
      "diamond",
      "ضغط ضيّق (Diamond)",
      "triceps",
      "bw",
      1,
      "إيديك تحت صدرك على شكل ألماظة.",
    ],
    [
      "benchdip",
      "ديبس على كرسي",
      "triceps",
      "bw",
      0,
      "انزل لحد ٩٠° وماتبعدش عن الكرسي.",
      "shoulder",
    ],
    [
      "dbext",
      "ترايسبس خلف الراس دمبل",
      "triceps",
      "db",
      0,
      "الكوع لفوق وثابت.",
    ],
    [
      "skull",
      "سكول كراشر بالبار",
      "triceps",
      "bb",
      0,
      "انزل ناحية الجبهة بتحكّم.",
    ],
    ["pushdown", "ترايسبس كابل لتحت", "triceps", "mc", 0, "الكوع لزق في جنبك."],
    ["crunch", "كرنش بطن", "abs", "bw", 0, "ارفع كتفك بس ومتشدّش رقبتك."],
    ["plank", "بلانك (ثبات)", "abs", "bw", 1, "جسم مستقيم وبطن مشدودة."],
    ["legraise", "رفع الرجلين", "abs", "bw", 0, "ضهرك لزق في الأرض."],
    ["bicycle", "دراجة هوائية", "abs", "bw", 0, "لفّة بطيئة ومتحكّم فيها."],
    ["cablecrunch", "كرنش كابل", "abs", "mc", 0, "اطوي بطنك مش وسطك."],
    [
      "squat",
      "سكوات (وزن الجسم)",
      "quads",
      "bw",
      1,
      "ركبتك في اتجاه صوابعك وضهرك مفرود.",
      "knee",
    ],
    [
      "lunge",
      "لانجز (طعنات)",
      "quads",
      "bw",
      1,
      "اخطي خطوة كبيرة وانزل بتحكّم.",
      "knee",
    ],
    [
      "goblet",
      "جوبلت سكوات بدمبل",
      "quads",
      "db",
      1,
      "الدمبل قدام صدرك والنزول عميق.",
      "knee",
    ],
    [
      "bbsquat",
      "سكوات بالبار",
      "quads",
      "bb",
      1,
      "البار على الكتف الخلفي والبطن مشدودة.",
      "knee",
    ],
    [
      "legpress",
      "ليج بريس",
      "quads",
      "mc",
      1,
      "ماتقفلش ركبتك آخر الحركة.",
      "knee",
    ],
    [
      "legext",
      "رفع الرجل المفرودة وانت قاعد",
      "quads",
      "bw",
      0,
      "ارفع الرجل لحد ما تتفرد وثبّت ثانية، حركة لطيفة على الركبة.",
    ],
    [
      "bridge1",
      "جسر برجل واحدة",
      "hams",
      "bw",
      1,
      "ارفع وِركك لفوق واضغط الخلفية.",
    ],
    [
      "dbrdl",
      "رومانيان ديدلفت دمبل",
      "hams",
      "db",
      1,
      "ضهرك مستقيم وانزل الدمبل جنب رجلك.",
      "back",
    ],
    [
      "bbrdl",
      "رومانيان ديدلفت بار",
      "hams",
      "bb",
      1,
      "ادفع وِركك لورا وانت ماسك البار.",
      "back",
    ],
    ["legcurl", "ليج كيرل", "hams", "mc", 0, "اسحب بتحكّم وارجع ببطء."],
    [
      "glutebridge",
      "جسر الجلوتس",
      "glutes",
      "bw",
      1,
      "اضغط الجلوتس فوق ثانيتين.",
    ],
    [
      "donkey",
      "ركلة الحمار",
      "glutes",
      "bw",
      0,
      "ارفع رجلك لفوق من غير ما تقوّس ضهرك.",
    ],
    [
      "dbthrust",
      "هيب ثراست بدمبل",
      "glutes",
      "db",
      1,
      "ضهرك على كرسي والدمبل على وِركك.",
    ],
    [
      "hipthrust",
      "هيب ثراست بالبار",
      "glutes",
      "bb",
      1,
      "اضغط الجلوتس بقوة في القمة.",
    ],
    [
      "calfraise",
      "سمانة وقوف",
      "calves",
      "bw",
      0,
      "اطلع على مشط رجلك وانزل ببطء.",
    ],
    [
      "dbcalf",
      "سمانة بالدمبل",
      "calves",
      "db",
      0,
      "امسك دمبل بإيد وثبّت بالتانية.",
    ],
    [
      "machcalf",
      "سمانة على الجهاز",
      "calves",
      "mc",
      0,
      "مدّ كامل ثم شدّ كامل.",
    ],
    [
      "shrug",
      "رفع الكتف بالدمبل (Shrug)",
      "traps",
      "db",
      0,
      "ارفع كتفك لودنك وثبّت ثانية.",
    ],
    ["bbshrug", "شراج بالبار", "traps", "bb", 0, "من غير لف بالكتف."],
    [
      "ytraise",
      "رفع Y مستلقي",
      "traps",
      "bw",
      0,
      "مستلقي على بطنك وارفع دراعاتك على شكل Y.",
    ],
    [
      "wristcurl",
      "رسغ بالدمبل",
      "forearms",
      "db",
      0,
      "الساعد على الفخذ والحركة بالرسغ بس.",
    ],
    [
      "handwalk",
      "مشي بالإيد (Inchworm)",
      "forearms",
      "bw",
      0,
      "ادّي إيديك قدّام واحدة واحدة.",
    ],
    ["hang", "تعلّق بالبار", "forearms", "pu", 0, "اتعلّق أطول وقت ممكن."],
  ];
  const FIT_EXB = Object.fromEntries(FIT_EX.map((e) => [e[0], e]));
  const FIT_SPLIT = {
    1: [["full"]],
    2: [["full"], ["full"]],
    3: [["full"], ["full"], ["full"]],
    4: [["upper"], ["lower"], ["upper"], ["lower"]],
    5: [["push"], ["pull"], ["legs"], ["upper"], ["lower"]],
    6: [["push"], ["pull"], ["legs"], ["push"], ["pull"], ["legs"]],
    7: [["push"], ["pull"], ["legs"], ["upper"], ["lower"], ["abs"], ["push"]],
  };
  const FIT_DAYM = {
    full: ["chest", "back", "quads", "shoulders", "hams", "abs"],
    upper: ["chest", "back", "shoulders", "biceps", "triceps"],
    lower: ["quads", "hams", "glutes", "calves", "abs"],
    push: ["chest", "shoulders", "triceps", "abs"],
    pull: ["back", "traps", "biceps", "forearms"],
    legs: ["quads", "hams", "glutes", "calves"],
    abs: ["abs", "glutes", "calves"],
  };
  const FIT_DAYN = {
    full: "جسم كامل",
    upper: "جزء علوي",
    lower: "جزء سفلي",
    push: "دفع (صدر/كتف/ترايسبس)",
    pull: "سحب (ضهر/باي)",
    legs: "رجل",
    abs: "بطن وثبات",
  };
  const fitAllowed = (pf) =>
    pf.equip === "custom"
      ? ["bw"].concat(pf.eqParts || [])
      : FIT_EQ[pf.equip || "none"].a;
  const fitBlocked = (pf) => {
    const t = String(pf.extra || "");
    const s = [];
    if (/ركب|knee/i.test(t)) s.push("knee");
    if (/ضهر|ظهر|فقر|back|disc/i.test(t)) s.push("back");
    if (/كتف|shoulder/i.test(t)) s.push("shoulder");
    return s;
  };
  const fitNum = (n, d) => {
    const v = Number(n);
    return isFinite(v) && v > 0 ? v : d;
  };
  const fitBmi = (kg, cm) => (kg && cm ? kg / Math.pow(cm / 100, 2) : null);
  const fitBmiInfo = (b) =>
    b == null
      ? ["—", "var(--muted)"]
      : b < 18.5
      ? ["نحافة", "#3b82f6"]
      : b < 25
      ? ["وزن طبيعي", "#22c55e"]
      : b < 30
      ? ["وزن زائد", "#eab308"]
      : b < 35
      ? ["سمنة", "#f97316"]
      : ["سمنة مفرطة", "#ef4444"];
  function fitNutrition(pf, kg, adj) {
    const w = fitNum(kg, 70),
      hh = fitNum(pf.height, 170),
      a = fitNum(pf.age, 30);
    const bmr = 10 * w + 6.25 * hh - 5 * a + (pf.gender === "f" ? -161 : 5);
    const act = [1.2, 1.3, 1.38, 1.45, 1.52, 1.6, 1.68, 1.75][
      clamp(pf.perWeek || 3, 0, 7)
    ];
    const tdee = Math.round(bmr * act);
    const ag = fitNum(pf.age, 30);
    const defc =
      ag < 16
        ? 0
        : ag >= 55
        ? Math.round(tdee * 0.12)
        : Math.max(pf.gender === "f" ? 300 : 350, Math.round(tdee * 0.2));
    let kcal =
      tdee +
      (pf.goal === "lose"
        ? -defc
        : pf.goal === "build"
        ? ag < 16
          ? 250
          : 300
        : 0) +
      (adj || 0);
    kcal =
      Math.round(Math.max(kcal, pf.gender === "f" ? 1200 : 1500) / 10) * 10;
    const protein = Math.round(
      w *
        (ag >= 55
          ? 1.2
          : ag < 16
          ? 1.5
          : pf.gender === "f"
          ? 1.7
          : pf.goal === "fit"
          ? 1.6
          : 2)
    );
    const fat = Math.round((kcal * 0.27) / 9);
    const carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return {
      bmr: Math.round(bmr),
      tdee,
      kcal,
      protein,
      fat,
      carb,
      water: Math.round(w * 0.035 * 10) / 10,
    };
  }
  // بنك الوجبات (سعرات أساسية تقريبية للحصة الواحدة) — أكل مصري بسيط
  const FIT_MEALS = {
    b: [
      ["فول بزيت زيتون + ٢ بيض مسلوق + عيش أسمر", 520],
      ["أومليت ٣ بيضات بالخضار + عيش توست أسمر", 480],
      ["جبنة قريش + خيار وطماطم + عيش أسمر + زيتون", 400],
      ["شوفان بلبن + موز + ملعقة زبدة فول سوداني", 520],
      ["بيض مسلوق + جبنة رومي + عيش بلدي + خضار", 470],
      ["زبادي يوناني + شوفان + فواكه + مكسرات", 450],
      ["فطير مشلتت صغير + بيضة + جبنة قريش", 560],
    ],
    l: [
      ["صدور فراخ مشوية + أرز + سلطة + خضار سوتيه", 650],
      ["كفتة مشوية + أرز بسمتي + سلطة خضراء", 700],
      ["سمك مشوي + بطاطس مسلوقة + سلطة", 600],
      ["لحمة بالخضار + أرز + سلطة", 720],
      ["فراخ بالفرن + مكرونة + سلطة", 680],
      ["عدس بالخضار + ٢ بيض + أرز + سلطة", 640],
      ["تونة + مكرونة + خضار + زيت زيتون", 620],
    ],
    s: [
      ["موزة + حفنة لوز", 230],
      ["زبادي + خيار", 160],
      ["تفاحة + ملعقة زبدة فول سوداني", 230],
      ["علبة تونة صغيرة + عيش توست", 250],
      ["جبنة قريش + طماطم", 170],
      ["سموذي بروتين (لبن + موز + شوفان)", 300],
      ["بيضتين مسلوقتين + ثمرة فاكهة", 240],
    ],
    d: [
      ["سلطة + تونة + بيضتين + عيش", 450],
      ["شوربة خضار + ١٥٠ جم فراخ مشوية", 400],
      ["جبنة قريش + خضار + رغيف صغير", 380],
      ["أومليت + سلطة + عيش أسمر", 430],
      ["زبادي + شوفان + فاكهة", 380],
      ["سمك مشوي + سلطة", 420],
      ["كبدة مشوية + سلطة + عيش", 440],
    ],
  };
  function fitMealPlan(nut) {
    const shr = [
      ["فطار", "b", 0.25],
      ["غدا", "l", 0.35],
      ["سناك", "s", 0.15],
      ["عشا", "d", 0.25],
    ];
    return FIT_DAYS.map((dn, i) => ({
      day: dn,
      meals: shr.map(([t, k, p]) => {
        const o = FIT_MEALS[k][i % 7];
        const target = Math.round(nut.kcal * p);
        const sc = clamp(Math.round((target / o[1]) * 10) / 10, 0.5, 2);
        return { t, txt: o[0], kcal: target, sc };
      }),
    }));
  }
  function fitPick(m, allowed, n, used, blocked, seed) {
    let pool = FIT_EX.filter(
      (e) =>
        e[2] === m &&
        allowed.includes(e[3]) &&
        !blocked.includes(e[6]) &&
        !blocked.includes(e[0]) &&
        !used.has(e[0])
    );
    if (
      !pool.length &&
      !FIT_EX.some((e) => e[2] === m && blocked.includes(e[6]))
    )
      pool = FIT_EX.filter(
        (e) => e[2] === m && e[3] === "bw" && !used.has(e[0])
      );
    const rank = (e) => (allowed.indexOf(e[3]) + 1) * 2 + (e[4] ? 3 : 0);
    pool.sort((a, b) => rank(b) - rank(a));
    const out = [];
    for (let i = 0; i < pool.length && out.length < n; i++) {
      const e = pool[(i + seed) % pool.length];
      if (!out.includes(e)) out.push(e);
    }
    out.forEach((e) => used.add(e[0]));
    return out;
  }
  // يبني الخطة: أيام الأسبوع × تمارين
  const fitBand = (pf) => {
    const a = fitNum(pf.age, 30);
    return a < 16 ? "teen" : a < 40 ? "adult" : a < 55 ? "mid" : "senior";
  };
  const FIT_BAN = {
    teen: [
      "bench",
      "bbsquat",
      "bbrdl",
      "bbrow",
      "bbshrug",
      "hipthrust",
      "skull",
      "dbswing",
      "bbcurl",
      "ohp",
      "legpress",
    ],
    mid: ["dbswing", "pikepush", "handwalk"],
    adult: [],
    senior: [
      "squat",
      "lunge",
      "dblunge",
      "bbsquat",
      "bbrdl",
      "bench",
      "bbrow",
      "bbshrug",
      "hipthrust",
      "skull",
      "ohp",
      "dbswing",
      "pikepush",
      "handwalk",
      "pullup",
      "hang",
      "benchdip",
      "pushup",
      "pushup_wide",
      "diamond",
      "rope",
      "legraise",
      "bbcurl",
    ],
  };
  function fitProfileNote(pf) {
    const f = pf.gender === "f",
      b = fitBand(pf),
      a = fitNum(pf.age, 30);
    const who =
      (f
        ? a >= 40
          ? "سيدة"
          : a < 16
          ? "بنت"
          : "بنت/سيدة"
        : a < 16
        ? "ولد"
        : "رجل") +
      " " +
      a +
      " سنة";
    const t = {
      teen: "تمارين بوزن الجسم وأوزان خفيفة بدون أحمال ثقيلة (مرحلة النمو) مع إحماء وإطالة. استشر دكتور قبل أي برنامج مكثّف.",
      mid: "شدّة متوسطة مع إحماء وإطالة، وراحة أطول بين المجموعات، وكارديو خفيف على المفاصل.",
      senior:
        "تمارين خفيفة على المفاصل (قعود وقيام من الكرسي، ضغط على الحيطة…) بدون قفز ولا أحمال ثقيلة، وراحة أطول بين المجموعات. استشر دكتورك قبل البدء.",
      adult: "خطة على مستواك وأدواتك مع إحماء وإطالة.",
    }[b];
    return (
      "مظبوطة لـ" +
      who +
      ": " +
      t +
      (f && b !== "senior" ? " وتركيز أكبر على الجلوتس والبطن والرجل." : "") +
      (f && b === "senior" ? " وتمارين تقوّي العظام والتوازن." : "")
    );
  }
  function fitBuildPlan(pf, cardio) {
    const band = fitBand(pf),
      fem = pf.gender === "f";
    const allowed = fitAllowed(pf),
      blocked = fitBlocked(pf)
        .concat(FIT_BAN[band] || [])
        .concat(
          fem && pf.exp === "zero"
            ? ["pushup", "pushup_wide", "diamond", "pikepush"]
            : []
        )
        .concat(
          FIT_NEW_NEEDIMG.filter((id) => !(fem ? FIT_GIF_F : FIT_GIF_M)[id])
        );
    const days = (pf.days || []).filter((d) => d.on).map((d) => d.i);
    const n = clamp(days.length || pf.perWeek || 3, 1, 7);
    const tpl = FIT_SPLIT[n];
    let focus = (pf.focus || []).slice();
    if (!focus.length && fem)
      focus =
        pf.goal === "build"
          ? ["glutes", "shoulders"]
          : pf.goal === "lose"
          ? ["glutes", "abs", "quads"]
          : ["glutes", "abs"];
    let total = pf.exp === "pro" ? 7 : pf.exp === "mid" ? 6 : 5;
    if (band === "senior") total = Math.max(4, total - 1);
    let sets0 = pf.exp === "zero" ? 2 : pf.exp === "pro" ? 4 : 3;
    if (band === "senior") sets0 = Math.min(sets0, 2);
    else if (band === "teen" || band === "mid") sets0 = Math.min(sets0, 3);
    let reps =
      pf.goal === "lose" ? "12-15" : pf.goal === "build" ? "8-12" : "10-12";
    if (fem && pf.goal === "build") reps = "10-15";
    else if (fem) reps = "12-15";
    if (band === "teen") reps = "12-15";
    if (band === "senior") reps = "10-12";
    const rest =
      (pf.goal === "lose" ? 45 : pf.goal === "build" ? 75 : 60) +
      (band === "senior" ? 30 : band === "mid" ? 15 : 0);
    const finisher =
      band === "senior" || band === "mid"
        ? "march"
        : allowed.includes("rope")
        ? "rope"
        : "cardio";
    const sess = tpl.map(([t], si) => {
      const used = new Set();
      let ms = FIT_DAYM[t].slice();
      focus.forEach((f) => {
        if (!ms.includes(f) && si % 2 === 0) ms.push(f);
      });
      let exs = [];
      ms.forEach((m) =>
        fitPick(m, allowed, 1, used, blocked, si).forEach((e) =>
          exs.push({ m, e })
        )
      );
      let guard = 0;
      while (exs.length < total && guard++ < 20) {
        const pri = ms.filter((m) => focus.includes(m)).concat(ms);
        const m = pri[(guard - 1) % pri.length];
        const x = fitPick(m, allowed, 1, used, blocked, si + guard);
        if (x.length) exs.push({ m, e: x[0] });
      }
      exs = exs.slice(0, total + (focus.some((f) => ms.includes(f)) ? 1 : 0));
      const main = exs.map(({ m, e }, k) => ({
        id: e[0],
        k,
        sets:
          sets0 +
          (focus.includes(m) && pf.exp !== "zero" && e[4] && band !== "senior"
            ? 1
            : 0),
        reps: e[0] === "plank" || e[0] === "hang" ? "30-45 ث" : reps,
        rest,
      }));
      const gt = fem ? FIT_GIF_F : FIT_GIF_M,
        d0 = new Date().getDate();
      const xw = ["wu_catcow", "wu_thread"].filter((id) => gt[id]),
        xc = ["cd_child", "cd_spine", "cd_legs", "cd_tri", "cd_neck"].filter(
          (id) => gt[id]
        );
      const wu = ["wu_march", "wu_arms", "wu_hips"]
        .concat(xw.length ? [xw[d0 % xw.length]] : [])
        .map((id) => ({ id, w: 1, sets: 1, reps: "30 ث", rest: 0 }));
      const low = ["legs", "lower", "full"].includes(t);
      const cd = (low ? ["cd_quad", "cd_ham"] : ["cd_chest", "cd_ham"])
        .concat(xc.length ? [xc[d0 % xc.length]] : [])
        .map((id) => ({ id, w: 1, sets: 1, reps: "30 ث", rest: 0 }));
      const fin =
        cardio || pf.goal === "lose"
          ? [
              {
                id: finisher,
                w: 1,
                sets: 1,
                reps: band === "senior" ? "8-10 د" : "10-15 د",
                rest: 0,
              },
            ]
          : [];
      return { type: t, name: FIT_DAYN[t], ex: wu.concat(main, fin, cd) };
    });
    return {
      sessions: sess,
      start: todayStr(),
      refKg: fitNum(pf.weight, 70),
      cardio: !!cardio,
      ver: 2,
      band,
      note: fitProfileNote(pf),
    };
  }
  const FIT_CARDIO = [
    "cardio",
    "كارديو خفيف (جري في المكان/نط حبل/مشي سريع)",
    "abs",
    "bw",
    0,
    "خلّي نفَسك منتظم وسرعة متوسطة.",
  ];
  const fitEx = (id) => (id === "cardio" ? FIT_CARDIO : FIT_EXB[id]);
  // أسبوع التمرين الحالي (١–١٢) ونوع المرحلة
  const fitWeekNo = (plan) =>
    Math.max(
      1,
      Math.floor((new Date(todayStr()) - new Date(plan.start)) / 864e5 / 7) + 1
    );
  const fitPhase = (w) =>
    w <= 4
      ? ["تأسيس", "ركّز على الأداء الصح والتحكّم"]
      : w <= 8
      ? ["بناء", "زوّد الأوزان تدريجيًا"]
      : ["تكثيف", "أقوى مرحلة — ادفع نفسك"];
  function fitSets(item, idx, week) {
    if (item.w || item.id === "cardio" || /د/.test(String(item.reps))) return 1;
    const b = item.sets;
    const k = item.k != null ? item.k : idx;
    return week <= 4 ? b : week <= 8 ? (k < 2 ? b + 1 : b) : Math.min(5, b + 1);
  }
  // تكييف الخطة مع تغيّر الوزن (من الميزان)
  function fitAdapt(pf, plan, kgNow) {
    const d = Math.round((kgNow - plan.refKg) * 10) / 10;
    if (Math.abs(d) < 1.5) return null;
    let adj = 0,
      cardio = plan.cardio,
      note = "";
    if (pf.goal === "lose") {
      if (d <= -1.5) {
        adj = 0;
        note =
          "نزلت " +
          Math.abs(d) +
          " كجم — عظمة! حسبنا سعراتك من الوزن الجديد وكملنا بنفس الخطة.";
      } else {
        adj = -150;
        cardio = true;
        note =
          "وزنك زاد " + d + " كجم — قلّلنا ١٥٠ سعر وزوّدنا كارديو في كل تمرين.";
      }
    } else if (pf.goal === "build") {
      if (d >= 1.5) {
        note = "زيادة " + d + " كجم — تمام لبناء العضل. حسبنا سعراتك من جديد.";
      } else {
        adj = 250;
        note =
          "وزنك نزل " + Math.abs(d) + " كجم — زوّدنا ٢٥٠ سعر عشان العضل يكبر.";
      }
      cardio = false;
    } else {
      adj = 0;
      note =
        "وزنك اتغيّر " +
        (d > 0 ? "+" : "") +
        d +
        " كجم — حدّثنا سعراتك للمحافظة على الشكل.";
    }
    return { adj, cardio, note, d, kg: kgNow, at: todayStr() };
  }
  // ── عداد الخطوات (من حساس الحركة، طول ما التطبيق مفتوح) ─────────
  function stepDetector() {
    let g = null,
      s = 0,
      armed = true,
      last = 0,
      run = 0;
    // بيرجّع عدد الخطوات الجديدة من قراءة واحدة. أول ٤ خطوات منتظمة بيتحسبوا مع بعض عشان هزة الموبايل ما تتعدّش
    return (m, t) => {
      if (g === null) g = m;
      g += (m - g) * 0.04;
      s += (m - g - s) * 0.3;
      if (s < 0.2) armed = true;
      if (!armed || s < 1.1 || s > 15 || t - last < 300) return 0;
      armed = false;
      run = t - last > 1600 ? 1 : run + 1;
      last = t;
      return run < 4 ? 0 : run === 4 ? 4 : 1;
    };
  }
  const stepEngine = { on: false, got: false, handler: null, lock: null };
  const stepPendKey = (uidKey) => "allinone:stepsPending:" + uidKey;
  async function stepWake() {
    try {
      if (
        stepEngine.on &&
        navigator.wakeLock &&
        document.visibilityState === "visible"
      )
        stepEngine.lock = await navigator.wakeLock.request("screen");
    } catch (e) {}
  }
  async function stepStart(key) {
    if (stepEngine.on) return "";
    const DM = window.DeviceMotionEvent;
    if (!DM) return "الموبايل أو المتصفح مفيهوش حساس حركة.";
    if (DM.requestPermission) {
      try {
        if ((await DM.requestPermission()) !== "granted")
          return "لازم توافق على إذن الحركة.";
      } catch (e) {
        return "لازم توافق على إذن الحركة.";
      }
    }
    const detect = stepDetector();
    stepEngine.got = false;
    stepEngine.handler = (e) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null) return;
      stepEngine.got = true;
      const n = detect(
        Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z),
        Date.now()
      );
      if (n) {
        const p = lsGet(key, {}),
          d = todayStr();
        p[d] = (p[d] || 0) + n;
        lsSet(key, p);
      }
    };
    window.addEventListener("devicemotion", stepEngine.handler);
    stepEngine.on = true;
    document.addEventListener("visibilitychange", stepWake);
    stepWake();
    return "";
  }
  function stepStop() {
    if (stepEngine.handler)
      window.removeEventListener("devicemotion", stepEngine.handler);
    document.removeEventListener("visibilitychange", stepWake);
    try {
      if (stepEngine.lock) stepEngine.lock.release();
    } catch (e) {}
    stepEngine.on = false;
    stepEngine.handler = null;
    stepEngine.lock = null;
  }
  // قراءة عداد خدمة الأندرويد (تطبيق الـAPK الجديد)
  const nativePrefs = () => {
    const C = window.Capacitor;
    return (
      (C &&
        C.isNativePlatform &&
        C.isNativePlatform() &&
        C.Plugins &&
        C.Plugins.Preferences) ||
      null
    );
  };
  function StepsTab({ kg, height }) {
    const [nat, setNat] = useState(null);
    const [fixed, setFixed] = useState({});
    const { get, set } = useData();
    const doc = get("steps", { days: {}, goal: 6000 });
    const [, setTick] = useState(0);
    const [msg, setMsg] = useState("");
    const key = stepPendKey("me");
    // نقل الخطوات المعدودة لبيانات المستخدم كل شوية (مش مع كل خطوة)
    const flush = () => {
      const p = lsGet(key, {});
      if (!Object.keys(p).length) return;
      lsSet(key, {});
      set("steps", (x) => {
        const days = Object.assign({}, (x && x.days) || {});
        Object.keys(p).forEach((d) => {
          days[d] = (days[d] || 0) + p[d];
        });
        return Object.assign({ goal: 6000 }, x || {}, { days });
      });
    };
    useEffect(() => {
      const P = nativePrefs();
      if (!P) return;
      let off = false;
      const read = () =>
        P.get({ key: "steps_fixed" })
          .then((f) => {
            if (!off && f && f.value) setFixed(JSON.parse(f.value));
            return P.get({ key: "steps_native" });
          })
          .then((r) => {
            if (!off && r && r.value) {
              if (stepEngine.on) stepStop();
              setNat(JSON.parse(r.value));
            }
          })
          .catch(() => {});
      read();
      const i = setInterval(read, 2000);
      return () => {
        off = true;
        clearInterval(i);
      };
    }, []);
    // الهدف وطول الخطوة بيتبعتوا للإشعار الثابت، والأيام بتتحفظ على السحابة
    const stride = height > 0 ? (height * 0.414) / 100 : 0.7;
    useEffect(() => {
      const P = nativePrefs();
      if (P)
        P.set({
          key: "steps_cfg",
          value: JSON.stringify({ goal: doc.goal || 6000, stride }),
        }).catch(() => {});
    }, [doc.goal, stride]);
    useEffect(() => {
      if (!nat) return;
      const more = Object.keys(nat).filter((d) => {
        const diff = nat[d] - ((doc.days || {})[d] || 0);
        return (
          (fixed[d] ? Math.abs(diff) : diff) >= (d === todayStr() ? 100 : 1)
        );
      });
      if (more.length)
        set("steps", (x) => {
          const days = Object.assign({}, (x && x.days) || {});
          more.forEach((d) => {
            days[d] = fixed[d] ? nat[d] : Math.max(days[d] || 0, nat[d]);
          });
          return Object.assign({ goal: 6000 }, x || {}, { days });
        });
    }, [nat, fixed]);
    useEffect(() => {
      flush();
      let n = 0;
      const i = setInterval(() => {
        setTick((x) => x + 1);
        if (++n % 10 === 0) flush();
      }, 1000);
      return () => {
        clearInterval(i);
        flush();
      };
    }, []);
    const today = todayStr(),
      pend = lsGet(key, {});
    const of = (d) =>
      nat && fixed[d] && nat[d] != null
        ? nat[d]
        : Math.max(
            ((doc.days || {})[d] || 0) + (pend[d] || 0),
            (nat && nat[d]) || 0
          );
    const steps = of(today),
      goal = doc.goal || 6000,
      pct = Math.min(100, Math.round((steps / goal) * 100));
    const km = (steps * stride) / 1000;
    const week = [...Array(7)].map((_, k) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - (6 - k));
      return {
        d: FIT_DAYS[fitDayIdx(dt)].slice(0, 3),
        n: of(
          dt.getFullYear() +
            "-" +
            pad(dt.getMonth() + 1) +
            "-" +
            pad(dt.getDate())
        ),
      };
    });
    const top = Math.max(goal, ...week.map((x) => x.n));
    const toggle = async () => {
      if (stepEngine.on) {
        stepStop();
        flush();
        setMsg("");
        return;
      }
      const err = await stepStart(key);
      setMsg(err);
      setTick((x) => x + 1);
      if (!err)
        setTimeout(() => {
          if (stepEngine.on && !stepEngine.got) {
            stepStop();
            setMsg("مفيش قراءة من حساس الحركة على الجهاز ده.");
          }
        }, 3000);
    };
    const ask = (title, val, apply) => {
      const v = prompt(title, val);
      if (v === null) return;
      const n = Math.round(num(v));
      if (n >= 0) {
        flush();
        set("steps", (x) =>
          apply(Object.assign({ days: {}, goal: 6000 }, x || {}), n)
        );
      }
    };
    // تصحيح خطوات النهارده (مثلًا لو اتحسبت خطوات وانت في العربية)
    const fixToday = async () => {
      const v = prompt("عدد خطوات النهارده الصح", steps);
      if (v === null || !String(v).trim()) return;
      const n = Math.max(0, Math.round(num(v)));
      stepStop();
      lsSet(key, {});
      const P = nativePrefs();
      if (P && nat) {
        const nn = Object.assign({}, nat, { [today]: n }),
          nf = Object.assign({}, fixed, { [today]: 1 });
        await P.set({ key: "steps_native", value: JSON.stringify(nn) });
        await P.set({ key: "steps_fixed", value: JSON.stringify(nf) });
        setNat(nn);
        setFixed(nf);
      }
      set("steps", (x) =>
        Object.assign({ goal: 6000 }, x || {}, {
          days: Object.assign({}, (x && x.days) || {}, { [today]: n }),
        })
      );
    };
    return h(
      "div",
      { className: "fade" },
      h(
        "div",
        { className: "card", style: { marginBottom: 12, textAlign: "center" } },
        h(
          "div",
          {
            style: {
              width: 170,
              height: 170,
              margin: "4px auto 12px",
              borderRadius: "50%",
              background:
                "conic-gradient(var(--accent) " + pct + "%, var(--card2) 0)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            },
          },
          h(
            "div",
            {
              style: {
                width: 144,
                height: 144,
                borderRadius: "50%",
                background: "var(--card)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              },
            },
            h(
              "div",
              { style: { fontSize: 11, color: "var(--muted)" } },
              "👟 خطوات النهارده"
            ),
            h(
              "div",
              { style: { fontSize: 32, fontWeight: 900 } },
              fmt(steps, 0)
            ),
            h(
              "div",
              { style: { fontSize: 11, color: "var(--muted)" } },
              "من " + fmt(goal, 0)
            )
          )
        ),
        !nat &&
          h(
            "button",
            {
              className:
                "btn " + (stepEngine.on ? "btn-danger" : "btn-primary"),
              style: { width: "100%" },
              onClick: toggle,
            },
            stepEngine.on ? "⏹ وقّف العدّ" : "▶ ابدأ العدّ"
          ),
        h(
          "div",
          {
            style: {
              fontSize: 11,
              color: msg ? "var(--danger)" : "var(--muted)",
              marginTop: 8,
            },
          },
          nat
            ? "العداد شغال تلقائي ✓"
            : msg ||
                (nativePrefs()
                  ? "حدّث التطبيق عشان يعدّ تلقائي."
                  : "بيعدّ والتطبيق مفتوح والشاشة شغالة.")
        )
      ),
      h(
        "div",
        { style: { display: "flex", gap: 8, marginBottom: 12 } },
        h(Stat, { label: "المسافة", value: km.toFixed(2) + " كم" }),
        h(Stat, {
          label: "سعرات تقريبًا",
          value: Math.round(km * (kg || 70) * 0.55),
        })
      ),
      h(
        "div",
        { className: "card", style: { marginBottom: 12 } },
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "flex-end",
              gap: 6,
              height: 120,
            },
          },
          week.map((x, k) =>
            h(
              "div",
              { key: k, style: { flex: 1, textAlign: "center", minWidth: 0 } },
              h(
                "div",
                { style: { fontSize: 9, color: "var(--muted)" } },
                x.n ? fmt(x.n, 0) : ""
              ),
              h("div", {
                style: {
                  height: Math.max(3, Math.round((x.n / top) * 80)),
                  borderRadius: 6,
                  background: x.n >= goal ? "var(--ok)" : "var(--accent)",
                  opacity: x.n ? 1 : 0.25,
                },
              }),
              h("div", { style: { fontSize: 10 } }, x.d)
            )
          )
        )
      ),
      h(
        "div",
        { style: { display: "flex", gap: 8 } },
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { flex: 1, fontSize: 13 },
            onClick: () =>
              ask("هدفك اليومي كام خطوة؟", goal, (x, n) =>
                Object.assign(x, { goal: n || 6000 })
              ),
          },
          "🎯 الهدف"
        ),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { flex: 1, fontSize: 13 },
            onClick: fixToday,
          },
          "✏️ صحّح النهارده"
        )
      )
    );
  }

  // ── تذكير يومي بتسجيل المصروف (تطبيق الأندرويد) ──────────────
  const EXP_MORNING = [
    ["صباح الخير ☀️", "متنساش تسجّل مصاريف النهارده."],
    ["يوم جديد 🌤️", "متنساش تسجّل مصاريف النهارده أول بأول."],
    ["صباح الفل 🌼", "كل ما تصرف سجّل.. متنساش مصاريف النهارده."],
  ];
  const EXP_NOON = [
    ["تذكرة لطيفة 🌷", "لو صرفت حاجة النهارده، سجّلها دلوقتي وانت فاكرها."],
    ["نص اليوم عدّى ☕", "دقيقة واحدة تسجّل فيها مصاريفك تريّحك آخر اليوم."],
    ["على راحتك 🤍", "لسه مفيش مصاريف متسجلة النهارده.. نسجّلها سوا؟"],
  ];
  const EXP_FORGOT = [
    ["نسيت تسجّل النهارده؟ 👀", "لسه مفيش ولا مصروف متسجل.. دقيقة وتخلّص."],
    ["فينك؟ 🥲", "نسيت تسجّل النهارده، ليه كده؟"],
    ["محفظتك بتسأل عليك 👛", "نسيت تسجّل مصاريف النهارده."],
  ];
  const EXP_THANKS = [
    ["كده صح 👏", "سجّلت النهارده.. إنت في طريقك الصح."],
    ["شكرًا ليك 💚", "تسجيلك النهارده خطوة حلوة، كمّل كده."],
    ["برافو عليك 🌟", "فلوسك تحت عينك.. إنت ماشي صح."],
  ];
  function expNotif(id, at, list) {
    const m =
      list[
        Math.round(
          Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) / 86400000
        ) % list.length
      ];
    return {
      id,
      title: m[0],
      body: m[1],
      schedule: { at, allowWhileIdle: true },
      channelId: "reminders",
      largeIcon: "ic_large",
      smallIcon: "ic_stat_icon",
    };
  }
  // ١٤ يوم قدام: الصبح تذكير، وبالليل «نسيت» أو «شكر» لو النهارده متسجل
  function expNotifList(am, pm, hasToday, now, mid) {
    const out = [];
    const at = (k, t) => {
      const [hh, mm] = t.split(":").map(Number);
      return new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + k,
        hh,
        mm,
        0,
        0
      );
    };
    for (let k = 0; k < 14; k++) {
      const a = at(k, am || "09:00"),
        p = at(k, pm || "21:00");
      if (a > now) out.push(expNotif(9400 + k, a, EXP_MORNING));
      const d = at(k, mid || "15:00");
      if (d > now && !(k === 0 && hasToday))
        out.push(expNotif(9450 + k, d, EXP_NOON));
      if (p > now)
        out.push(
          expNotif(9420 + k, p, k === 0 && hasToday ? EXP_THANKS : EXP_FORGOT)
        );
    }
    return out;
  }
  let expQueue = Promise.resolve();
  function expSchedule(cfg, hasToday) {
    const run = async () => {
      try {
        const LN =
          window.Capacitor &&
          window.Capacitor.Plugins &&
          window.Capacitor.Plugins.LocalNotifications;
        if (!LN) return false;
        const ids = [];
        for (let i = 0; i < 70; i++) ids.push({ id: 9400 + i });
        try {
          await LN.cancel({ notifications: ids });
        } catch (e) {}
        if (cfg.off) return true;
        let p = {};
        try {
          p = await LN.requestPermissions();
        } catch (e) {}
        if (p.display && p.display !== "granted") return false;
        try {
          await LN.createChannel({
            id: "reminders",
            name: "التذكيرات والأذكار",
            importance: 4,
            visibility: 1,
            vibration: true,
          });
        } catch (e) {}
        const now = new Date(),
          pm = cfg.pm || cfg.time || "21:00";
        const list = expNotifList(cfg.am, pm, hasToday, now, cfg.mid);
        // سجّل بعد ميعاد بالليل: الشكر يوصل بعد دقيقة (مرة واحدة في اليوم)
        const [hh, mm] = pm.split(":").map(Number);
        if (
          hasToday &&
          now.getHours() * 60 + now.getMinutes() >= hh * 60 + mm &&
          lsGet("allinone:expThanked", "") !== todayStr()
        ) {
          lsSet("allinone:expThanked", todayStr());
          list.push(
            expNotif(9440, new Date(now.getTime() + 60000), EXP_THANKS)
          );
        }
        if (list.length) await LN.schedule({ notifications: list });
        return true;
      } catch (e) {
        return false;
      }
    };
    return (expQueue = expQueue.then(run));
  }

  // الدوس على الإشعار بيفتح مكانه: من الوجهة المكتوبة فيه أو من رقمه (التمرين والعربية والمصاريف)
  function notifGo(n) {
    const g = n && n.extra && n.extra.go;
    if (g && g !== "none") return g;
    const id = Number(n && n.id);
    if (id >= 9100 && id < 9200) return "fit:today";
    if (id >= 9300 && id < 9380) return "car:svc";
    if (id >= 9380 && id < 9400) return "car:odo";
    if (id >= 9400 && id < 9500) return "expenses";
    if (id >= 9000 && id < 9100) return "athkar";
    if (id > 0 && id < 9000) return "athkar";
    return "";
  }

  // إشعارات تذكير (في تطبيق الأندرويد فقط)
  async function fitSchedule(pf) {
    try {
      const LN =
        window.Capacitor &&
        window.Capacitor.Plugins &&
        window.Capacitor.Plugins.LocalNotifications;
      if (!LN) return;
      const ids = [];
      for (let i = 0; i < 40; i++) ids.push({ id: 9100 + i });
      try {
        await LN.cancel({ notifications: ids });
      } catch (e) {}
      const on = (pf.days || []).filter((d) => d.on);
      if (!on.length) return;
      const list = [];
      const now = new Date();
      for (let k = 0; k < 14 && list.length < 40; k++) {
        const dt = new Date(now);
        dt.setDate(now.getDate() + k);
        const di = fitDayIdx(dt);
        const cfg = on.find((d) => d.i === di);
        if (!cfg) continue;
        for (const tm of [cfg.time || "18:00"].concat(cfg.times || [])) {
          const [hh, mm] = String(tm).split(":").map(Number);
          const d2 = new Date(dt);
          d2.setHours(hh, mm, 0, 0);
          if (d2 <= now || list.length >= 40) continue;
          list.push({
            id: 9100 + list.length,
            title: "وقت التمرين 💪",
            body:
              (pf.name ? pf.name + "، " : "") +
              "تمرين النهارده مستنّيك — ٣٠ دقيقة وبتخلّص.",
            schedule: { at: d2, allowWhileIdle: true },
            channelId: "reminders",
            largeIcon: "ic_large",
            smallIcon: "ic_stat_icon",
          });
        }
      }
      if (list.length) await LN.schedule({ notifications: list });
    } catch (e) {}
  }
  const FW = {
    bg: "#0a1128",
    card: "#141d3a",
    card2: "#1b2650",
    line: "#26335f",
    blue: "#2f6bff",
    blue2: "#5b8cff",
    text: "#fff",
    mut: "#8c98b8",
    ok: "#22c55e",
  };
  const FIGR = {
    front: [
      ["traps", "ellipse", { cx: 49, cy: 41, rx: 9, ry: 4.5 }],
      ["shoulders", "ellipse", { cx: 33, cy: 51, rx: 8, ry: 9.5 }],
      ["chest", "ellipse", { cx: 47, cy: 62, rx: 12.5, ry: 9.5 }],
      ["biceps", "ellipse", { cx: 24, cy: 77, rx: 5.5, ry: 13 }],
      ["forearms", "ellipse", { cx: 20, cy: 106, rx: 5, ry: 16 }],
      ["abs", "rect", { x: 52, y: 74, width: 7.5, height: 38, rx: 4 }],
      ["quads", "ellipse", { cx: 47, cy: 152, rx: 10.5, ry: 30 }],
      ["calves", "ellipse", { cx: 45, cy: 214, rx: 7, ry: 23 }],
    ],
    back: [
      ["traps", "ellipse", { cx: 49, cy: 45, rx: 10, ry: 8 }],
      ["shoulders", "ellipse", { cx: 33, cy: 51, rx: 8, ry: 9.5 }],
      ["back", "ellipse", { cx: 47, cy: 80, rx: 12, ry: 17 }],
      ["triceps", "ellipse", { cx: 24, cy: 77, rx: 5.5, ry: 13 }],
      ["forearms", "ellipse", { cx: 20, cy: 106, rx: 5, ry: 16 }],
      ["glutes", "ellipse", { cx: 48, cy: 126, rx: 11.5, ry: 10 }],
      ["hams", "ellipse", { cx: 47, cy: 168, rx: 10, ry: 26 }],
      ["calves", "ellipse", { cx: 45, cy: 214, rx: 7, ry: 23 }],
    ],
  };
  function BodyFig({ hl, side, h: ht, fem, all }) {
    const hs = hl || [];
    const bk = ["back", "triceps", "hams", "glutes"],
      fr = ["chest", "abs", "biceps", "quads"];
    const sd =
      side ||
      (hs.some((m) => bk.includes(m)) && !hs.some((m) => fr.includes(m))
        ? "back"
        : "front");
    const col = (m) => (hs.includes(m) ? FW.blue : all ? "#3a4a86" : "#2a355f");
    const part = (k, mirror) =>
      FIGR[sd].map(([m, t, p]) =>
        h(
          t,
          Object.assign(
            {
              key: k + m,
              fill: col(m),
              stroke: hs.includes(m) ? FW.blue2 : "#0a1128",
              strokeWidth: 0.8,
              style: hs.includes(m)
                ? { filter: "drop-shadow(0 0 4px rgba(47,107,255,.9))" }
                : null,
            },
            p
          )
        )
      );
    const base = "#17204a";
    return h(
      "svg",
      {
        viewBox: "0 0 120 252",
        height: ht || 200,
        style: { display: "block", margin: "0 auto" },
      },
      h(
        "g",
        { transform: fem ? "translate(6,0) scale(.9,1)" : null },
        h("circle", { cx: 60, cy: 17, r: 12, fill: base }),
        h("rect", { x: 54, y: 27, width: 12, height: 12, fill: base }),
        h("rect", { x: 34, y: 36, width: 52, height: 86, rx: 16, fill: base }),
        h("rect", { x: 12, y: 44, width: 15, height: 80, rx: 7, fill: base }),
        h("rect", { x: 93, y: 44, width: 15, height: 80, rx: 7, fill: base }),
        h("rect", {
          x: 35,
          y: 118,
          width: 24,
          height: 130,
          rx: 11,
          fill: base,
        }),
        h("rect", {
          x: 61,
          y: 118,
          width: 24,
          height: 130,
          rx: 11,
          fill: base,
        }),
        part("l", false),
        h("g", { transform: "translate(120,0) scale(-1,1)" }, part("r", true))
      )
    );
  }
  function Wheel({ min, max, value, onChange, unit }) {
    const ref = useRef(null),
      IT = 44,
      t = useRef(0);
    const items = [];
    for (let i = min; i <= max; i++) items.push(i);
    useEffect(() => {
      if (ref.current) ref.current.scrollTop = (value - min) * IT;
    }, []);
    const onSc = (e) => {
      const el = e.currentTarget;
      clearTimeout(t.current);
      t.current = setTimeout(() => {
        const v = clamp(min + Math.round(el.scrollTop / IT), min, max);
        if (v !== value) onChange(v);
      }, 60);
    };
    return h(
      "div",
      {
        style: {
          position: "relative",
          height: IT * 5,
          margin: "10px auto",
          width: 200,
        },
      },
      h("div", {
        style: {
          position: "absolute",
          top: IT * 2,
          height: IT,
          left: 0,
          right: 0,
          borderTop: "1px solid " + FW.blue,
          borderBottom: "1px solid " + FW.blue,
          background: "rgba(47,107,255,.12)",
          borderRadius: 12,
          pointerEvents: "none",
        },
      }),
      h(
        "div",
        {
          ref,
          onScroll: onSc,
          style: {
            height: "100%",
            overflowY: "scroll",
            scrollSnapType: "y mandatory",
            scrollbarWidth: "none",
            paddingTop: IT * 2,
            paddingBottom: IT * 2,
            boxSizing: "border-box",
          },
        },
        items.map((i) =>
          h(
            "div",
            {
              key: i,
              style: {
                height: IT,
                lineHeight: IT + "px",
                textAlign: "center",
                scrollSnapAlign: "center",
                fontSize: i === value ? 30 : 20,
                fontWeight: 900,
                color: i === value ? "#fff" : FW.mut,
                transition: "font-size .1s",
              },
            },
            i,
            i === value &&
              unit &&
              h(
                "span",
                { style: { fontSize: 13, color: FW.mut, marginRight: 6 } },
                unit
              )
          )
        )
      )
    );
  }
  function Ruler({ min, max, value, onChange }) {
    const ref = useRef(null),
      t = useRef(0),
      U = 12,
      ticks = [];
    for (let v = min; v <= max + 1e-6; v += 0.5) ticks.push(v);
    useEffect(() => {
      if (ref.current) ref.current.scrollLeft = ((value - min) / 0.5) * U;
    }, []);
    const onSc = (e) => {
      const el = e.currentTarget;
      clearTimeout(t.current);
      t.current = setTimeout(() => {
        const v = clamp(min + Math.round(el.scrollLeft / U) * 0.5, min, max);
        if (v !== value) onChange(v);
      }, 50);
    };
    return h(
      "div",
      {
        dir: "ltr",
        style: { position: "relative", height: 70, margin: "10px 0" },
      },
      h("div", {
        style: {
          position: "absolute",
          left: "50%",
          top: 0,
          bottom: 0,
          width: 3,
          marginLeft: -1.5,
          background: FW.blue,
          zIndex: 2,
          borderRadius: 3,
        },
      }),
      h(
        "div",
        {
          ref,
          onScroll: onSc,
          style: {
            height: "100%",
            overflowX: "scroll",
            scrollbarWidth: "none",
            display: "flex",
            alignItems: "flex-end",
          },
        },
        h("div", { style: { flex: "0 0 50%" } }),
        ticks.map((v, i) => {
          const big = Math.abs(v % 5) < 1e-6;
          return h(
            "div",
            {
              key: i,
              style: {
                flex: "0 0 " + U + "px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-end",
                height: "100%",
              },
            },
            big &&
              h(
                "div",
                { style: { fontSize: 10, color: FW.mut, marginBottom: 2 } },
                Math.round(v)
              ),
            h("div", {
              style: {
                width: 1.5,
                height: big ? 30 : Math.abs(v % 1) < 1e-6 ? 20 : 12,
                background: big ? "#8c98b8" : FW.line,
              },
            })
          );
        }),
        h("div", { style: { flex: "0 0 50%" } })
      )
    );
  }
  function BmiBar({ bmi }) {
    const seg = [
      ["#3b82f6", 18.5],
      ["#22c55e", 25],
      ["#eab308", 30],
      ["#f97316", 35],
      ["#ef4444", 45],
    ];
    const pos = clamp(((bmi - 12) / (45 - 12)) * 100, 1, 99);
    const [lb, c] = fitBmiInfo(bmi);
    return h(
      "div",
      {
        style: {
          background: FW.card,
          borderRadius: 16,
          padding: 14,
          border: "1px solid " + FW.line,
        },
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 10,
          },
        },
        h(
          "span",
          { style: { color: FW.mut, fontWeight: 700 } },
          "مؤشر كتلة الجسم"
        ),
        h(
          "span",
          { style: { fontWeight: 900, color: c } },
          bmi.toFixed(1) + " • " + lb
        )
      ),
      h(
        "div",
        {
          dir: "ltr",
          style: {
            position: "relative",
            display: "flex",
            height: 10,
            borderRadius: 9,
            overflow: "hidden",
          },
        },
        seg.map((s, i) =>
          h("div", {
            key: i,
            style: {
              flex: i === 0 ? 18.5 - 12 : i === 4 ? 10 : s[1] - seg[i - 1][1],
              background: s[0],
            },
          })
        ),
        h("div", {
          style: {
            position: "absolute",
            top: -3,
            bottom: -3,
            left: pos + "%",
            width: 4,
            marginLeft: -2,
            background: "#fff",
            borderRadius: 3,
            boxShadow: "0 0 6px #000",
          },
        })
      )
    );
  }
  const FIT_COACH = {
    gender: "هنظبط خطتك على جسمك، فاختار الأنسب.",
    age: "العمر بيحدد حرق جسمك وسرعة التعافي بين التمارين.",
    height: "طولك بيدخل في حساب احتياجك من السعرات ومؤشر الجسم.",
    weight: "هنربط وزنك بالميزان — ولو اتغيّر هنعدّل خطتك لوحدنا.",
    goal: "هدفك هو اللي بيحدد نوع التمارين والأكل.",
    focus: "اختار العضلات اللي عايز تركّز عليها وهنزوّد لها حجم التمرين.",
    exp: "مستواك بيحدد عدد المجموعات وشدّة التمرين، وهنتدرّج معاك.",
    perweek: "الثبات أهم من الكمية. ابدأ بعدد تقدر تلتزم بيه.",
    remind: "هنفكّرك في ميعاد تمرينك بإشعار — الالتزام نص النجاح.",
    analysis: "ده تحليل أولي بناءً على إجاباتك. الخطة الكاملة جاية.",
    equip: "هنختار لك تمارين على قد الأدوات اللي معاك.",
    intro: "جهّز مكان فاضي، وموبايلك قدّامك — وإحنا هنوجّهك خطوة بخطوة.",
    extra: "أي إصابة أو ملاحظة بتخلّينا نستبعد التمارين الغلط.",
    name: "هنناديك باسمك في التذكير وخطتك.",
  };
  const FIT_STEPS = [
    "gender",
    "age",
    "height",
    "weight",
    "goal",
    "focus",
    "exp",
    "perweek",
    "remind",
    "analysis",
    "equip",
    "intro",
    "extra",
    "name",
    "loading",
  ];
  const FIT_PAT = {
    1: [0],
    2: [0, 3],
    3: [0, 2, 4],
    4: [0, 1, 3, 4],
    5: [0, 1, 2, 4, 5],
    6: [0, 1, 2, 3, 4, 5],
    7: [0, 1, 2, 3, 4, 5, 6],
  };
  const fitDefDays = (n) =>
    FIT_DAYS.map((_, i) => ({
      i,
      on: (FIT_PAT[n] || FIT_PAT[3]).includes(i),
      time: "18:00",
    }));

  function FitWizard({ initial, defaultName, onExit, onFinish }) {
    const [d, setD] = useState(() =>
      Object.assign(
        {
          gender: "m",
          age: 30,
          height: 170,
          weight: 70,
          unit: "kg",
          goal: "build",
          focus: [],
          exp: "zero",
          perWeek: 3,
          days: fitDefDays(3),
          equip: "none",
          eqParts: [],
          extra: "",
          name: defaultName || "",
        },
        lsGet("allinone:fitdraft", {}),
        initial || {}
      )
    );
    const [st, setSt] = useState(0);
    const [pc, setPc] = useState(0);
    const [more, setMore] = useState(false);
    const step = FIT_STEPS[st];
    const up = (o) =>
      setD((x) => {
        const n = Object.assign({}, x, o);
        lsSet("allinone:fitdraft", n);
        return n;
      });
    const kg =
      d.unit === "lb" ? Math.round((d.weight / 2.2046) * 10) / 10 : d.weight;
    useEffect(() => {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }, []);
    useEffect(() => {
      if (step !== "loading") return;
      let p = 0;
      const t = setInterval(() => {
        p += 2 + Math.random() * 3;
        if (p >= 100) {
          p = 100;
          clearInterval(t);
          setTimeout(() => {
            lsSet("allinone:fitdraft", {});
            onFinish(
              Object.assign({}, d, {
                weight: kg,
                unit: "kg",
                perWeek: Math.max(1, d.days.filter((x) => x.on).length),
              })
            );
          }, 500);
        }
        setPc(Math.round(p));
      }, 90);
      return () => clearInterval(t);
    }, [step]);
    const next = () => setSt((s) => Math.min(s + 1, FIT_STEPS.length - 1));
    const prev = () => (st === 0 ? onExit() : setSt((s) => s - 1));
    const bmi = fitBmi(kg, d.height);
    const nut = fitNutrition(
      Object.assign({}, d, { perWeek: d.days.filter((x) => x.on).length }),
      kg,
      0
    );
    const card = (on, onClick, children, extra) =>
      h(
        "div",
        {
          onClick,
          style: Object.assign(
            {
              background: on ? "rgba(47,107,255,.18)" : FW.card,
              border: "2px solid " + (on ? FW.blue : FW.line),
              borderRadius: 18,
              padding: "14px 16px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontWeight: 800,
              fontSize: 16,
              color: "#fff",
            },
            extra || {}
          ),
        },
        children
      );
    const title = (ic, q) =>
      h(
        "div",
        { style: { textAlign: "center", margin: "6px 0 14px" } },
        h("div", { style: { fontSize: 30, marginBottom: 6 } }, ic),
        h(
          "div",
          { style: { fontSize: 24, fontWeight: 900, lineHeight: 1.4 } },
          q
        )
      );
    const coach = (txt) =>
      h(
        "div",
        {
          style: {
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
            background: FW.card,
            border: "1px solid " + FW.line,
            borderRadius: 16,
            padding: "12px 14px",
            marginTop: 16,
            fontSize: 13.5,
            lineHeight: 1.8,
            color: "#cdd6f4",
          },
        },
        h("span", { style: { fontSize: 18, color: FW.blue2 } }, "•"),
        h("span", null, txt)
      );
    const goalMap = {
      build: ["🏋️", "بناء عضل"],
      fit: ["🧘", "محافظة على اللياقة"],
      lose: ["🔥", "خسارة وزن"],
    };
    const hlAll = FIT_MUSCLES.map((x) => x[0]);
    let body = null,
      canNext = true;
    if (step === "gender")
      body = h(
        "div",
        null,
        title("🧬", "إنت ولد ولا بنت؟"),
        h(
          "div",
          { style: { display: "flex", gap: 12 } },
          [
            ["m", "ذكر"],
            ["f", "أنثى"],
          ].map(([k, t]) =>
            h(
              "div",
              {
                key: k,
                onClick: () => up({ gender: k }),
                style: {
                  flex: 1,
                  background: d.gender === k ? "rgba(47,107,255,.18)" : FW.card,
                  border: "2px solid " + (d.gender === k ? FW.blue : FW.line),
                  borderRadius: 20,
                  padding: "14px 6px 12px",
                  textAlign: "center",
                  cursor: "pointer",
                },
              },
              h(BodyFig, {
                hl: d.gender === k ? hlAll : [],
                all: true,
                h: 170,
                fem: k === "f",
              }),
              h("div", { style: { fontWeight: 900, marginTop: 8 } }, t)
            )
          )
        ),
        coach(FIT_COACH.gender)
      );
    else if (step === "age")
      body = h(
        "div",
        null,
        title("🎂", "عندك كام سنة؟"),
        h(Wheel, {
          min: 14,
          max: 80,
          value: d.age,
          onChange: (v) => up({ age: v }),
          unit: "سنة",
        }),
        coach(FIT_COACH.age)
      );
    else if (step === "height")
      body = h(
        "div",
        null,
        title("📏", "طولك كام؟"),
        h(Wheel, {
          min: 120,
          max: 220,
          value: d.height,
          onChange: (v) => up({ height: v }),
          unit: "سم",
        }),
        coach(FIT_COACH.height)
      );
    else if (step === "weight")
      body = h(
        "div",
        null,
        title("⚖️", "وزنك كام؟"),
        h(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "center",
              margin: "6px 0",
            },
          },
          h(
            "div",
            {
              style: {
                display: "inline-flex",
                background: FW.card,
                borderRadius: 99,
                padding: 3,
                border: "1px solid " + FW.line,
              },
            },
            ["kg", "lb"].map((u) =>
              h(
                "button",
                {
                  key: u,
                  onClick: () => {
                    if (u !== d.unit)
                      up({
                        unit: u,
                        weight:
                          u === "lb"
                            ? Math.round(d.weight * 2.2046)
                            : Math.round((d.weight / 2.2046) * 2) / 2,
                      });
                  },
                  style: {
                    border: "none",
                    borderRadius: 99,
                    padding: "6px 22px",
                    fontWeight: 900,
                    background: d.unit === u ? FW.blue : "transparent",
                    color: "#fff",
                    cursor: "pointer",
                  },
                },
                u
              )
            )
          )
        ),
        h(
          "div",
          {
            style: {
              textAlign: "center",
              fontSize: 54,
              fontWeight: 900,
              direction: "ltr",
            },
          },
          d.weight,
          h(
            "span",
            { style: { fontSize: 18, color: FW.mut, marginLeft: 6 } },
            d.unit
          )
        ),
        h(Ruler, {
          key: d.unit,
          min: d.unit === "kg" ? 30 : 66,
          max: d.unit === "kg" ? 200 : 440,
          value: d.weight,
          onChange: (v) => up({ weight: v }),
        }),
        bmi && h(BmiBar, { bmi }),
        coach(FIT_COACH.weight)
      );
    else if (step === "goal")
      body = h(
        "div",
        null,
        title("🎯", "إيه هدفك الأساسي؟"),
        h(
          "div",
          { style: { display: "grid", gap: 10 } },
          [
            ["build", "بناء عضل", "حجم وقوة أكتر"],
            ["fit", "محافظة على اللياقة", "جسم نشيط ومتوازن"],
            ["lose", "خسارة وزن", "حرق دهون وتنشيف"],
          ].map(([k, t, s]) =>
            card(d.goal === k, () => up({ goal: k }), [
              h("span", { key: "i", style: { fontSize: 28 } }, goalMap[k][0]),
              h(
                "div",
                { key: "t", style: { flex: 1 } },
                h("div", null, t),
                h(
                  "div",
                  { style: { fontSize: 12, color: FW.mut, fontWeight: 600 } },
                  s
                )
              ),
            ])
          )
        ),
        coach(FIT_COACH.goal)
      );
    else if (step === "focus") {
      const sel = d.focus;
      const tg = (k) =>
        up({
          focus: sel.includes(k) ? sel.filter((x) => x !== k) : sel.concat(k),
        });
      body = h(
        "div",
        null,
        title("💪", "عايز تركّز على أنهي عضلات؟"),
        h(
          "div",
          { style: { display: "flex", gap: 4, alignItems: "flex-start" } },
          h(
            "div",
            { style: { flex: "0 0 38%" } },
            h(BodyFig, { hl: sel, side: "front", h: 150 }),
            h(BodyFig, { hl: sel, side: "back", h: 150 })
          ),
          h(
            "div",
            { style: { flex: 1, display: "grid", gap: 6 } },
            FIT_MUSCLES.map(([k, t]) =>
              h(
                "div",
                {
                  key: k,
                  onClick: () => tg(k),
                  style: {
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    background: sel.includes(k)
                      ? "rgba(47,107,255,.2)"
                      : FW.card,
                    border:
                      "1.5px solid " + (sel.includes(k) ? FW.blue : FW.line),
                    borderRadius: 12,
                    padding: "8px 10px",
                    fontSize: 13.5,
                    fontWeight: 800,
                    cursor: "pointer",
                  },
                },
                h(
                  "span",
                  {
                    style: {
                      width: 18,
                      height: 18,
                      borderRadius: 5,
                      background: sel.includes(k) ? FW.blue : "transparent",
                      border:
                        "1.5px solid " + (sel.includes(k) ? FW.blue : FW.mut),
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11,
                    },
                  },
                  sel.includes(k) ? "✓" : ""
                ),
                t
              )
            )
          )
        ),
        h(
          "button",
          {
            onClick: () => up({ focus: sel.length === 12 ? [] : hlAll }),
            style: {
              marginTop: 10,
              background: "none",
              border: "none",
              color: FW.blue2,
              fontWeight: 900,
              cursor: "pointer",
              width: "100%",
            },
          },
          sel.length === 12 ? "إلغاء الكل" : "اختار الكل"
        ),
        coach(FIT_COACH.focus)
      );
    } else if (step === "exp")
      body = h(
        "div",
        null,
        title("📈", "خبرتك في التمارين؟"),
        h(
          "div",
          { style: { display: "grid", gap: 10 } },
          [
            ["zero", "مبتدئ تمامًا", "أول مرة أتمرّن"],
            ["beg", "مبتدئ", "تمرّنت قبل كده بشكل متقطّع"],
            ["mid", "متوسط", "بتمرّن بانتظام من فترة"],
            ["pro", "متقدّم", "خبرة طويلة وبتمرّن بجدّية"],
          ].map(([k, t, s]) =>
            card(
              d.exp === k,
              () => up({ exp: k }),
              h(
                "div",
                { style: { flex: 1 } },
                h("div", null, t),
                h(
                  "div",
                  { style: { fontSize: 12, color: FW.mut, fontWeight: 600 } },
                  s
                )
              )
            )
          )
        ),
        coach(FIT_COACH.exp)
      );
    else if (step === "perweek")
      body = h(
        "div",
        null,
        title("📅", "كام تمرين في الأسبوع؟"),
        h(
          "div",
          {
            style: {
              textAlign: "center",
              fontSize: 64,
              fontWeight: 900,
              color: FW.blue2,
            },
          },
          d.perWeek
        ),
        h(
          "div",
          { style: { textAlign: "center", color: FW.mut, marginTop: -6 } },
          "أيام في الأسبوع"
        ),
        h("input", {
          type: "range",
          min: 1,
          max: 7,
          value: d.perWeek,
          onChange: (e) => {
            const n = +e.target.value;
            up({ perWeek: n, days: fitDefDays(n) });
          },
          style: {
            width: "100%",
            margin: "22px 0 4px",
            accentColor: FW.blue,
            direction: "ltr",
          },
        }),
        h(
          "div",
          {
            dir: "ltr",
            style: {
              display: "flex",
              justifyContent: "space-between",
              color: FW.mut,
              fontSize: 12,
              padding: "0 4px",
            },
          },
          [1, 2, 3, 4, 5, 6, 7].map((n) => h("span", { key: n }, n))
        ),
        coach(
          d.perWeek <= 2
            ? "بداية هادية وممتازة — الراحة مهمة زي التمرين."
            : d.perWeek <= 4
            ? "٣–٤ أيام توازن ممتاز بين التمرين والتعافي."
            : d.perWeek <= 6
            ? "التزام عالي! هنقسّم العضلات عشان كل عضلة تاخد راحتها."
            : "٧ أيام: هنخلّي أحدهم خفيف عشان جسمك يتعافى."
        )
      );
    else if (step === "remind") {
      const cnt = d.days.filter((x) => x.on).length;
      body = h(
        "div",
        null,
        title("🔔", "أيام التمرين وميعاد التذكير"),
        h(
          "div",
          { style: { display: "grid", gap: 8 } },
          d.days.map((x, k) =>
            h(
              "div",
              {
                key: k,
                style: {
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: FW.card,
                  border: "1.5px solid " + (x.on ? FW.blue : FW.line),
                  borderRadius: 14,
                  padding: "10px 12px",
                },
              },
              h(
                "span",
                {
                  onClick: () =>
                    up({
                      days: d.days.map((y, j) =>
                        j === k ? Object.assign({}, y, { on: !y.on }) : y
                      ),
                    }),
                  style: {
                    width: 22,
                    height: 22,
                    borderRadius: 6,
                    background: x.on ? FW.blue : "transparent",
                    border: "2px solid " + (x.on ? FW.blue : FW.mut),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 13,
                    cursor: "pointer",
                  },
                },
                x.on ? "✓" : ""
              ),
              h(
                "span",
                {
                  style: { flex: 1, fontWeight: 800, opacity: x.on ? 1 : 0.55 },
                },
                FIT_DAYS[k]
              ),
              h("input", {
                type: "time",
                value: x.time,
                disabled: !x.on,
                onChange: (e) =>
                  up({
                    days: d.days.map((y, j) =>
                      j === k
                        ? Object.assign({}, y, {
                            time: e.target.value || "18:00",
                          })
                        : y
                    ),
                  }),
                style: {
                  background: FW.card2,
                  color: "#fff",
                  border: "1px solid " + FW.line,
                  borderRadius: 10,
                  padding: "6px 8px",
                  opacity: x.on ? 1 : 0.4,
                },
              })
            )
          )
        ),
        cnt === 0 &&
          h(
            "div",
            {
              style: {
                color: "#f87171",
                fontSize: 12,
                textAlign: "center",
                marginTop: 8,
              },
            },
            "اختار يوم واحد على الأقل."
          ),
        coach(FIT_COACH.remind)
      );
      canNext = cnt > 0;
    } else if (step === "analysis") {
      const cnt = d.days.filter((x) => x.on).length;
      const gain = d.goal === "build" ? 38 : d.goal === "lose" ? 25 : 30;
      const pts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((w) => [
        20 + w * 25,
        110 - (1 - Math.exp(-(w + 1) / 5)) * 85 * (0.8 + gain / 200),
      ]);
      const path = pts
        .map(
          (p, i) => (i ? "L" : "M") + p[0].toFixed(0) + " " + p[1].toFixed(0)
        )
        .join(" ");
      body = h(
        "div",
        null,
        h(
          "div",
          {
            style: {
              textAlign: "center",
              color: FW.ok,
              fontWeight: 900,
              letterSpacing: 1,
              margin: "4px 0 12px",
            },
          },
          "✓ اكتمل التحليل"
        ),
        h(
          "div",
          { style: { display: "flex", gap: 10 } },
          h(
            "div",
            {
              style: {
                flex: 1,
                background: FW.card,
                borderRadius: 16,
                padding: 14,
                border: "1px solid " + FW.line,
              },
            },
            h(
              "div",
              { style: { color: FW.mut, fontSize: 12, fontWeight: 700 } },
              "BMI"
            ),
            h(
              "div",
              {
                style: {
                  fontSize: 26,
                  fontWeight: 900,
                  color: fitBmiInfo(bmi)[1],
                },
              },
              bmi ? bmi.toFixed(1) : "—"
            ),
            h(
              "div",
              { style: { fontSize: 12, color: FW.mut } },
              fitBmiInfo(bmi)[0]
            )
          ),
          h(
            "div",
            {
              style: {
                flex: 1,
                background: FW.card,
                borderRadius: 16,
                padding: 14,
                border: "1px solid " + FW.line,
              },
            },
            h(
              "div",
              { style: { color: FW.mut, fontSize: 12, fontWeight: 700 } },
              "سعراتك اليومية"
            ),
            h(
              "div",
              { style: { fontSize: 26, fontWeight: 900, color: FW.blue2 } },
              nut.kcal
            ),
            h(
              "div",
              { style: { fontSize: 12, color: FW.mut } },
              "سعر/يوم • بروتين " + nut.protein + " جم"
            )
          )
        ),
        h(
          "div",
          {
            style: {
              background: FW.card,
              borderRadius: 16,
              padding: 14,
              border: "1px solid " + FW.line,
              marginTop: 10,
            },
          },
          h(
            "div",
            { style: { fontWeight: 800, marginBottom: 6 } },
            "منحنى قوّتك المتوقّع — ١٢ أسبوع"
          ),
          h(
            "svg",
            {
              viewBox: "0 0 320 130",
              width: "100%",
              style: { display: "block" },
            },
            h(
              "defs",
              null,
              h(
                "linearGradient",
                { id: "fg1", x1: 0, y1: 0, x2: 0, y2: 1 },
                h("stop", {
                  offset: "0",
                  stopColor: FW.blue,
                  stopOpacity: 0.5,
                }),
                h("stop", { offset: "1", stopColor: FW.blue, stopOpacity: 0 })
              )
            ),
            h("path", { d: path + " L295 120 L20 120 Z", fill: "url(#fg1)" }),
            h("path", {
              d: path,
              fill: "none",
              stroke: FW.blue2,
              strokeWidth: 3,
              strokeLinecap: "round",
            }),
            [0, 3, 7, 11].map((i) =>
              h(
                "g",
                { key: i },
                h("circle", {
                  cx: pts[i][0],
                  cy: pts[i][1],
                  r: 4,
                  fill: "#fff",
                }),
                h(
                  "text",
                  {
                    x: pts[i][0],
                    y: 126,
                    fontSize: 9,
                    fill: FW.mut,
                    textAnchor: "middle",
                  },
                  i + 1
                )
              )
            )
          )
        ),
        h(
          "div",
          {
            style: {
              background: FW.card,
              borderRadius: 16,
              padding: 14,
              border: "1px solid " + FW.line,
              marginTop: 10,
            },
          },
          h(
            "div",
            { style: { fontWeight: 800, marginBottom: 10 } },
            "إيقاعك الأسبوعي • " + cnt + " أيام"
          ),
          h(
            "div",
            { style: { display: "flex", justifyContent: "space-between" } },
            d.days.map((x, k) =>
              h(
                "div",
                { key: k, style: { textAlign: "center" } },
                h(
                  "div",
                  {
                    style: {
                      width: 34,
                      height: 34,
                      borderRadius: 99,
                      background: x.on ? FW.blue : FW.card2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 14,
                      boxShadow: x.on ? "0 0 10px rgba(47,107,255,.6)" : "none",
                    },
                  },
                  x.on ? "💪" : ""
                ),
                h(
                  "div",
                  { style: { fontSize: 10, color: FW.mut, marginTop: 4 } },
                  FIT_DAYS[k].slice(0, 3)
                )
              )
            )
          )
        ),
        coach(FIT_COACH.analysis)
      );
    } else if (step === "equip")
      body = h(
        "div",
        null,
        title("🏋️", "معاك أدوات إيه؟"),
        h(
          "div",
          { style: { display: "grid", gap: 10 } },
          Object.entries(FIT_EQ).map(([k, v]) =>
            card(d.equip === k, () => up({ equip: k }), [
              h("span", { key: "i", style: { fontSize: 26 } }, v.i),
              h("span", { key: "t" }, v.t),
            ])
          )
        ),
        d.equip === "custom" &&
          h(
            "div",
            {
              style: {
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                marginTop: 12,
              },
            },
            FIT_EQ_PARTS.map(([k, t]) =>
              h(
                "button",
                {
                  key: k,
                  onClick: () =>
                    up({
                      eqParts: d.eqParts.includes(k)
                        ? d.eqParts.filter((x) => x !== k)
                        : d.eqParts.concat(k),
                    }),
                  style: {
                    border:
                      "1.5px solid " +
                      (d.eqParts.includes(k) ? FW.blue : FW.line),
                    background: d.eqParts.includes(k)
                      ? "rgba(47,107,255,.25)"
                      : FW.card,
                    color: "#fff",
                    borderRadius: 99,
                    padding: "8px 14px",
                    fontWeight: 800,
                    cursor: "pointer",
                  },
                },
                t
              )
            )
          ),
        coach(FIT_COACH.equip)
      );
    else if (step === "intro")
      body = h(
        "div",
        { style: { textAlign: "center", paddingTop: 10 } },
        h("div", { style: { fontSize: 70 } }, "📱⌚"),
        h(
          "div",
          { style: { fontSize: 24, fontWeight: 900, margin: "10px 0" } },
          "جهّز نفسك للتمرين"
        ),
        h(
          "div",
          { style: { color: FW.mut, lineHeight: 2, fontSize: 14 } },
          "هتتابع كل تمرين خطوة بخطوة على موبايلك: الاسم، عدد المجموعات والتكرار، ومؤقّت الراحة. وبعد ما تخلّص بيتأشّر في «الأهداف اليومية» لوحده."
        ),
        coach(FIT_COACH.intro)
      );
    else if (step === "extra")
      body = h(
        "div",
        null,
        title("📝", "في تفاصيل تانية؟"),
        !more
          ? h(
              "div",
              { style: { display: "grid", gap: 10 } },
              card(false, next, [
                h("span", { key: "i", style: { fontSize: 24 } }, "✅"),
                h("span", { key: "t" }, "تمام، أنا جاهز"),
              ]),
              card(false, () => setMore(true), [
                h("span", { key: "i", style: { fontSize: 24 } }, "➕"),
                h("span", { key: "t" }, "أضيف تفاصيل (إصابة/ملاحظة)"),
              ])
            )
          : h(
              "div",
              null,
              h("textarea", {
                value: d.extra,
                onChange: (e) => up({ extra: e.target.value }),
                rows: 5,
                placeholder:
                  "مثلًا: عندي ألم في الركبة / ضهري بيوجعني / كتفي متعب…",
                style: {
                  width: "100%",
                  background: FW.card,
                  border: "1.5px solid " + FW.line,
                  color: "#fff",
                  borderRadius: 14,
                  padding: 12,
                  fontSize: 14,
                  fontFamily: "inherit",
                  boxSizing: "border-box",
                },
              }),
              h(
                "div",
                { style: { fontSize: 12, color: FW.mut, marginTop: 6 } },
                "هنستبعد التمارين اللي ممكن تضايق (ركبة / ضهر / كتف) تلقائي."
              )
            ),
        coach(FIT_COACH.extra)
      );
    else if (step === "name") {
      body = h(
        "div",
        null,
        title("🙋", "اسمك إيه؟"),
        h("input", {
          value: d.name,
          onChange: (e) => up({ name: e.target.value }),
          placeholder: "اكتب اسمك",
          style: {
            width: "100%",
            background: FW.card,
            border: "1.5px solid " + FW.line,
            color: "#fff",
            borderRadius: 14,
            padding: 14,
            fontSize: 18,
            textAlign: "center",
            boxSizing: "border-box",
            fontFamily: "inherit",
          },
        }),
        coach(FIT_COACH.name)
      );
      canNext = d.name.trim().length > 0;
    } else if (step === "loading")
      body = h(
        "div",
        { style: { textAlign: "center", paddingTop: 6 } },
        h(
          "div",
          { style: { fontSize: 20, fontWeight: 900, marginBottom: 14 } },
          "بنجهّز خطتك الشخصية…"
        ),
        h(
          "div",
          {
            style: {
              position: "relative",
              width: 150,
              height: 150,
              margin: "0 auto",
            },
          },
          h(
            "svg",
            { viewBox: "0 0 100 100", width: 150, height: 150 },
            h("circle", {
              cx: 50,
              cy: 50,
              r: 44,
              fill: "none",
              stroke: FW.card2,
              strokeWidth: 8,
            }),
            h("circle", {
              cx: 50,
              cy: 50,
              r: 44,
              fill: "none",
              stroke: FW.blue,
              strokeWidth: 8,
              strokeLinecap: "round",
              strokeDasharray: 276.5,
              strokeDashoffset: 276.5 * (1 - pc / 100),
              transform: "rotate(-90 50 50)",
            })
          ),
          h(
            "div",
            {
              style: {
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 34,
                fontWeight: 900,
              },
            },
            pc + "%"
          )
        ),
        h(
          "div",
          {
            style: {
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
              marginTop: 20,
              textAlign: "right",
            },
          },
          [
            ["العمر", d.age],
            ["النوع", d.gender === "f" ? "أنثى" : "ذكر"],
            ["الطول", d.height + " سم"],
            ["الوزن", kg + " كجم"],
            ["الأدوات", FIT_EQ[d.equip].t],
            [
              "الخبرة",
              {
                zero: "مبتدئ تمامًا",
                beg: "مبتدئ",
                mid: "متوسط",
                pro: "متقدّم",
              }[d.exp],
            ],
          ].map(([a, b]) =>
            h(
              "div",
              {
                key: a,
                style: {
                  background: FW.card,
                  borderRadius: 12,
                  padding: "10px 12px",
                  border: "1px solid " + FW.line,
                },
              },
              h("div", { style: { fontSize: 11, color: FW.mut } }, a),
              h("div", { style: { fontWeight: 800 } }, b)
            )
          )
        )
      );
    const fig = ["goal", "exp", "perweek", "equip", "name", "extra"].includes(
      step
    )
      ? h(BodyFig, {
          hl:
            step === "goal"
              ? d.goal === "lose"
                ? ["abs", "quads"]
                : d.goal === "build"
                ? ["chest", "shoulders", "biceps", "quads"]
                : []
              : [],
          all: true,
          h: 130,
        })
      : null;
    return h(
      "div",
      {
        dir: "rtl",
        style: {
          position: "fixed",
          inset: 0,
          zIndex: 80,
          background: FW.bg,
          color: "#fff",
          display: "flex",
          flexDirection: "column",
          fontFamily: "inherit",
        },
      },
      h(
        "div",
        {
          style: {
            padding: "calc(12px + env(safe-area-inset-top)) 16px 8px",
            display: "flex",
            alignItems: "center",
            gap: 12,
            maxWidth: 520,
            width: "100%",
            margin: "0 auto",
            boxSizing: "border-box",
          },
        },
        step !== "loading" &&
          h(
            "button",
            {
              onClick: prev,
              "aria-label": "رجوع",
              style: {
                background: FW.card,
                border: "1px solid " + FW.line,
                color: "#fff",
                borderRadius: 12,
                width: 38,
                height: 38,
                fontSize: 18,
                cursor: "pointer",
              },
            },
            "→"
          ),
        h(
          "div",
          { style: { fontWeight: 900, fontSize: 18, color: FW.blue2 } },
          "مدرّبي"
        ),
        h(
          "div",
          {
            style: {
              flex: 1,
              height: 6,
              background: FW.card2,
              borderRadius: 9,
              overflow: "hidden",
            },
          },
          h("div", {
            style: {
              width: (st / (FIT_STEPS.length - 1)) * 100 + "%",
              height: "100%",
              background: FW.blue,
              borderRadius: 9,
              transition: "width .3s",
            },
          })
        )
      ),
      h(
        "div",
        {
          key: step,
          className: "fade",
          style: {
            flex: 1,
            overflowY: "auto",
            padding: "6px 16px 14px",
            maxWidth: 520,
            width: "100%",
            margin: "0 auto",
            boxSizing: "border-box",
          },
        },
        fig,
        body
      ),
      step !== "loading" &&
        !(step === "extra" && !more) &&
        h(
          "div",
          {
            style: {
              padding: "10px 16px calc(14px + env(safe-area-inset-bottom))",
              maxWidth: 520,
              width: "100%",
              margin: "0 auto",
              boxSizing: "border-box",
            },
          },
          h(
            "button",
            {
              disabled: !canNext,
              onClick: next,
              style: {
                width: "100%",
                background: FW.blue,
                color: "#fff",
                border: "none",
                borderRadius: 16,
                padding: "16px",
                fontSize: 17,
                fontWeight: 900,
                cursor: "pointer",
                opacity: canNext ? 1 : 0.5,
                boxShadow: "0 6px 22px rgba(47,107,255,.45)",
              },
            },
            step === "name" ? "إنهاء وبناء الخطة" : "متابعة"
          )
        )
    );
  }
  // ── شرح التمارين: رسوم متحركة + خطوات + فيديو ──
  const FIT_NEWEX = [
    [
      "dblunge",
      "لانجز بالدمبل",
      "quads",
      "db",
      1,
      "امسك دمبل في كل إيد، اخطي خطوة كبيرة وانزل بتحكّم.",
      "knee",
    ],
    [
      "dbsumo",
      "سومو سكوات بدمبل",
      "glutes",
      "db",
      1,
      "رجليك أوسع من كتفك والدمبل بين رجليك.",
      "knee",
    ],
    [
      "dbswing",
      "دمبل سوينج",
      "glutes",
      "db",
      1,
      "ادفع وِركك لقدّام بقوة والدمبل يطلع لمستوى الصدر.",
      "back",
    ],
    [
      "dbfront",
      "رفرفة أمامي دمبل",
      "shoulders",
      "db",
      0,
      "ارفع الدمبل قدّامك لمستوى الكتف وانزل ببطء.",
    ],
    [
      "dbkick",
      "ترايسبس كيك باك بالدمبل",
      "triceps",
      "db",
      0,
      "الكوع ثابت جنب جسمك ومدّ دراعك لورا.",
    ],
    [
      "dbpull",
      "بولأوفر بالدمبل",
      "chest",
      "db",
      0,
      "نزّل الدمبل ورا راسك بدراعات شبه مفرودة وارجع.",
    ],
    [
      "rope",
      "نط الحبل",
      "abs",
      "rope",
      0,
      "نطّات صغيرة على مشط الرجل ومعصمك هو اللي بيلف الحبل.",
    ],
  ];
  FIT_NEWEX.forEach((e) => {
    FIT_EX.push(e);
    FIT_EXB[e[0]] = e;
  });
  FIT_EQ_PARTS.push(["rope", "حبل نط"]);
  const FIT_TPL = {
    stand: [
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
    ],
    pushup: [
      [70, 0, 0, -70, -70],
      [78, -70, 45, -78, -78],
    ],
    pike: [
      [150, 15, 15, -25, -15],
      [130, -25, 40, -25, -15],
    ],
    ohp: [
      [0, 20, 170, 0, 0],
      [0, 170, 178, 0, 0],
    ],
    lateral: [
      [0, 0, 0, 0, 0],
      [0, 88, 88, 0, 0],
    ],
    curl: [
      [0, 0, 0, 0, 0],
      [0, 5, 155, 0, 0],
    ],
    wrist: [
      [0, 90, 60, 0, 0],
      [0, 90, 125, 0, 0],
    ],
    triext: [
      [0, 175, -40, 0, 0],
      [0, 175, 175, 0, 0],
    ],
    pushdown: [
      [0, 5, 100, 0, 0],
      [0, 3, 3, 0, 0],
    ],
    squat: [
      [0, 90, 90, 0, 0],
      [38, 90, 90, 95, -12],
    ],
    goblet: [
      [0, 25, 150, 0, 0],
      [38, 25, 150, 95, -12],
    ],
    lunge: [
      [0, 0, 0, 15, -5, -15, -10],
      [0, 0, 0, 85, -5, -30, -100],
    ],
    bridge: [
      [88, -90, -90, -125, 8],
      [112, -90, -90, -98, 0],
    ],
    crunch: [
      [88, 125, -35, -125, 8],
      [55, 125, -35, -125, 8],
    ],
    plank: [
      [80, 0, 90, -80, -80],
      [82, 0, 90, -82, -82],
    ],
    legraise: [
      [90, -95, -95, -85, -85],
      [90, -95, -95, -175, -175],
    ],
    calf: [
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 9],
    ],
    row: [
      [70, 0, 0, 15, -8],
      [70, -115, -15, 15, -8],
    ],
    hinge: [
      [0, 0, 0, 0, 0],
      [75, 0, 0, 8, -6],
    ],
    press: [
      [88, -100, -180, -125, 8],
      [88, -180, -180, -125, 8],
    ],
    fly: [
      [88, -180, -180, -125, 8],
      [88, -95, -95, -125, 8],
    ],
    pullup: [[0, 175, 178, -3, -6], [0, 15, 170, -15, -30], "bar"],
    hang: [[0, 175, 178, -3, -6], [0, 175, 178, -3, -6], "bar"],
    shrug: [
      [0, 0, 0, 0, 0, 0, 0, 0, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 1.15],
    ],
    superman: [
      [90, 90, 90, -90, -90],
      [80, 115, 115, -105, -105],
    ],
    legext: [
      [0, 0, 0, 90, 0],
      [0, 0, 0, 90, 90],
    ],
    donkey: [
      [80, 0, 0, 0, -90, 0, -90],
      [80, 0, 0, 0, -90, -110, -110],
    ],
    hamcurl: [
      [90, 95, 95, -90, -90],
      [90, 95, 95, -90, -180],
    ],
    skull: [
      [88, -180, -180, -125, 8],
      [88, -180, 60, -125, 8],
    ],
    dip: [
      [10, -10, -5, 60, 0],
      [10, -60, 10, 60, 0],
    ],
    cardio: [[0, 25, 90, 0, 0, 90, 0], [0, 25, 90, 90, 0, 0, 0], "pel"],
    rope: [[0, 35, 95, 0, 0, 0, 0, 0], [0, 35, 95, 0, 0, 0, 0, 12], "pel"],
    swing: [
      [65, 15, 15, 10, -5],
      [0, 90, 90, 0, 0],
    ],
    pullover: [
      [88, -180, -180, -125, 8],
      [88, 100, 100, -125, 8],
    ],
    kick: [
      [70, -95, 0, 15, -8],
      [70, -95, -95, 15, -8],
    ],
    wallpush: [
      [12, 92, 92, -8, -8],
      [28, 55, 100, -8, -8],
    ],
    qstretch: [
      [0, 5, 5, 0, 0, 0, 0],
      [0, 10, 10, 0, 0, 0, -150],
    ],
    hips: [
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
    ],
  };
  FIT_TPL.march = FIT_TPL.cardio;
  FIT_EX.push(
    [
      "chairsq",
      "قعود وقيام من الكرسي",
      "quads",
      "bw",
      1,
      "اقعد على حرف كرسي ثابت وقوم بدفع الكعبين من غير ما تتسند بإيدك.",
      "knee",
    ],
    [
      "wallpush",
      "ضغط على الحيطة",
      "chest",
      "bw",
      1,
      "إيديك على الحيطة بعرض الكتف وقرّب صدرك منها وابعد.",
    ],
    [
      "kneepush",
      "ضغط على الركبة",
      "chest",
      "bw",
      1,
      "نفس الضغط العادي لكن الركبة على الأرض — الجسم خط مستقيم من الراس للركبة.",
    ]
  );
  FIT_EXB.chairsq = FIT_EX[FIT_EX.length - 3];
  FIT_EXB.wallpush = FIT_EX[FIT_EX.length - 2];
  FIT_EXB.kneepush = FIT_EX[FIT_EX.length - 1];
  [
    [
      "wu_march",
      "إحماء: مشي في المكان",
      "warm",
      "مشي بخفة مع رفع الركبة لتسخين الجسم.",
    ],
    [
      "wu_arms",
      "إحماء: لفّ الدراعين",
      "warm",
      "لفّ دراعيك دواير كبيرة للأمام ثم للخلف.",
    ],
    [
      "wu_hips",
      "إحماء: لفّ الوِرك",
      "warm",
      "إيدك على وِركك ولفّ الوِرك دواير واسعة.",
    ],
    [
      "march",
      "كارديو خفيف: مشي سريع في المكان",
      "warm",
      "مشي سريع في المكان بنفَس منتظم — خفيف على المفاصل.",
    ],
    [
      "cd_quad",
      "إطالة الفخذ الأمامي",
      "cool",
      "امسك رجلك من الخلف وقرّب كعبك من الجلوتس وثبّت.",
    ],
    [
      "cd_ham",
      "إطالة الفخذ الخلفي",
      "cool",
      "ميّل بجسمك لقدّام ببطء ومدّ إيدك ناحية رجلك من غير ما تقوّس ضهرك.",
    ],
    [
      "cd_chest",
      "إطالة الصدر",
      "cool",
      "افتح دراعيك للجنب وشدّ لوح الكتف لورا.",
    ],
  ]
    .concat([
      [
        "wu_catcow",
        "إحماء: القطة والجمل",
        "warm",
        "على أربع: قوّس ضهرك لفوق ثم انزله لتحت ببطء مع التنفّس.",
      ],
      [
        "wu_thread",
        "إحماء: لفّ الصدر (Thread the needle)",
        "warm",
        "على أربع: لفّ جذعك وارفع دراعك لفوق ثم مرّره تحت جسمك.",
      ],
      [
        "cd_child",
        "إطالة وضع الطفل",
        "cool",
        "اقعد على كعبك ومدّ دراعيك لقدّام وريّح جبهتك على الأرض.",
      ],
      [
        "cd_spine",
        "إطالة لفّة العمود الفقري",
        "cool",
        "نايم على ضهرك: ودّي ركبتك للجنب وشدّ دراعك للعكس وتنفّس.",
      ],
      [
        "cd_legs",
        "رجلين على الحيطة",
        "cool",
        "نايم على ضهرك ورجليك مرفوعة على الحيطة لتهدئة الدورة الدموية.",
      ],
      [
        "cd_tri",
        "إطالة الترايسبس",
        "cool",
        "ارفع دراعك فوق راسك وانثني الكوع وشدّه بالإيد التانية.",
      ],
      [
        "cd_neck",
        "إطالة الرقبة",
        "cool",
        "اقعد معدول وميّل راسك لقدّام وللجنب ببطء من غير ما ترفع كتفك.",
      ],
    ])
    .forEach(([id, nm, mu, tip]) => {
      FIT_EXB[id] = [id, nm, mu, "bw", 0, tip];
    });
  [
    [
      "birddog",
      "برد دوج (Bird Dog)",
      "back",
      "bw",
      0,
      "على أربع: مدّ دراع ورجل من الناحية العكسية وثبّت ثانيتين من غير ما وسطك يتحرك.",
      "back",
    ],
    [
      "deadbug",
      "ديد باج (Dead Bug)",
      "abs",
      "bw",
      0,
      "نايم وضهرك لازق في الأرض: نزّل دراع ورجل عكس بعض ببطء.",
    ],
    [
      "vsit",
      "رفع الجسم والرجلين (V-Sit)",
      "abs",
      "bw",
      1,
      "اقعد وشيل رجليك وميّل صدرك لورا شوية وحافظ على بطنك مشدودة.",
      "back",
    ],
    [
      "mountain",
      "متسلّق الجبال (Mountain Climber)",
      "abs",
      "bw",
      1,
      "وضع الضغط: قرّب ركبتك من صدرك بالتبادل بسرعة ووسطك ثابت.",
    ],
    [
      "wallsit",
      "الجلوس على الحيطة (Wall Sit)",
      "quads",
      "bw",
      1,
      "ضهرك على الحيطة والركبة ٩٠° وثبّت أطول وقت ممكن.",
      "knee",
    ],
    [
      "cobra",
      "الكوبرا (Cobra)",
      "back",
      "bw",
      0,
      "نايم على بطنك: ارفع صدرك بقوة الضهر من غير ما تضغط على إيديك.",
      "back",
    ],
    [
      "plankleg",
      "بلانك برفع الرجل",
      "glutes",
      "bw",
      0,
      "وضع البلانك: ارفع رجل لورا بالتبادل واشدّ الجلوتس.",
    ],
  ].forEach((e) => {
    FIT_EX.push(e);
    FIT_EXB[e[0]] = e;
  });
  FIT_MN.warm = "إحماء";
  FIT_MN.cool = "إطالة";
  const FIT_MAP = {
    pushup: "pushup",
    pushup_wide: "pushup",
    diamond: "pushup",
    pikepush: "pike",
    handwalk: "pike",
    dbohp: "ohp",
    ohp: "ohp",
    machshoulder: "ohp",
    lateral: "lateral",
    dbfront: "lateral",
    dbcurl: "curl",
    hammer: "curl",
    bbcurl: "curl",
    cablecurl: "curl",
    bwcurl: "curl",
    wristcurl: "wrist",
    dbext: "triext",
    pushdown: "pushdown",
    skull: "skull",
    benchdip: "dip",
    dbkick: "kick",
    squat: "squat",
    bbsquat: "squat",
    legpress: "squat",
    goblet: "goblet",
    dbsumo: "goblet",
    lunge: "lunge",
    dblunge: "lunge",
    bridge1: "bridge",
    glutebridge: "bridge",
    hipthrust: "bridge",
    dbthrust: "bridge",
    crunch: "crunch",
    bicycle: "crunch",
    cablecrunch: "crunch",
    plank: "plank",
    legraise: "legraise",
    calfraise: "calf",
    dbcalf: "calf",
    machcalf: "calf",
    dbrow: "row",
    bbrow: "row",
    bwrow: "row",
    dbrdl: "hinge",
    bbrdl: "hinge",
    dbpress: "press",
    bench: "press",
    dbfly: "fly",
    cablefly: "fly",
    dbpull: "pullover",
    pullup: "pullup",
    latpull: "pullup",
    hang: "hang",
    shrug: "shrug",
    bbshrug: "shrug",
    superman: "superman",
    ytraise: "superman",
    legext: "legext",
    donkey: "donkey",
    legcurl: "hamcurl",
    dbswing: "swing",
    cardio: "cardio",
    rope: "rope",
    chairsq: "squat",
    wallpush: "wallpush",
    kneepush: "pushup",
    wu_march: "march",
    wu_arms: "armc",
    wu_hips: "hips",
    march: "march",
    cd_quad: "qstretch",
    cd_ham: "hinge",
    cd_chest: "lateral",
  };
  const FIT_STEPS_AR = {
    pushup: [
      "ضع إيديك على الأرض أوسع من كتفك شوية وجسمك خط مستقيم من الراس للكعب.",
      "انزل بصدرك لحد ما يقرّب من الأرض والكوعين بزاوية ٤٥° من جسمك.",
      "ادفع الأرض لفوق لحد ما دراعك تتفرد (لو صعب: ركبتك على الأرض).",
    ],
    pike: [
      "ابدأ بوضع V مقلوب: إيديك ورجليك على الأرض والوِرك لفوق.",
      "ثني كوعك وانزل براسك ناحية الأرض بين إيديك.",
      "ادفع لفوق ورجّع الوضع الأول.",
    ],
    ohp: [
      "قف ورجليك بعرض الكتف وشدّ بطنك، والأوزان عند الكتف.",
      "اضغط الأوزان لفوق فوق راسك لحد ما دراعك تتفرد.",
      "نزّل ببطء لمستوى الكتف من غير ما تقوّس ضهرك.",
    ],
    lateral: [
      "قف مستقيم والدمبل جنب جسمك.",
      "ارفع دراعاتك لمستوى الكتف (للجنب أو للأمام) بكوع مثني شوية.",
      "نزّل ببطء ٢–٣ ثواني من غير تأرجح.",
    ],
    curl: [
      "قف والدمبل في إيدك وكوعك لزق في جنبك.",
      "اثني كوعك وارفع الدمبل لحد الكتف من غير ما تحرّك كتفك.",
      "نزّل ببطء لحد ما دراعك تتفرد.",
    ],
    wrist: [
      "اقعد وساعدك على فخذك وكفك لفوق والدمبل في إيدك.",
      "ارفع الدمبل بحركة الرسغ بس.",
      "نزّل ببطء وكرّر.",
    ],
    triext: [
      "امسك دمبل بإيديك الاتنين فوق راسك والكوع لفوق.",
      "نزّل الدمبل ورا راسك بثني الكوع بس.",
      "مدّ دراعك لفوق وارجع للوضع الأول.",
    ],
    pushdown: [
      "الكوع لزق في جنبك وإيدك ماسكة الكابل/المقاومة.",
      "اضغط لتحت لحد ما دراعك تتفرد.",
      "ارجع ببطء من غير ما الكوع يتحرك.",
    ],
    squat: [
      "قف ورجليك بعرض الكتف ومشط الرجل بيبصّ شوية للخارج.",
      "انزل كأنك هتقعد على كرسي: الوِرك لورا والركبة في اتجاه صوابعك.",
      "ادفع بكعبك واطلع لفوق وشدّ الجلوتس.",
    ],
    goblet: [
      "امسك دمبل قدّام صدرك بالإيدين.",
      "انزل بالسكوات والضهر مفرود والركبة في اتجاه الصوابع.",
      "اطلع بدفع الأرض بكعبك.",
    ],
    lunge: [
      "قف وخطّي خطوة كبيرة لقدّام (ممكن دمبل في كل إيد).",
      "انزل لحد ما الركبتين بزاوية ٩٠° وضهرك مستقيم.",
      "ادفع بالرجل الأمامية ورجّع، وبدّل الرجل.",
    ],
    bridge: [
      "نام على ضهرك، الركبة مثنية والقدم على الأرض.",
      "ارفع وِركك لفوق واضغط الجلوتس ٢ ثانية.",
      "نزّل ببطء من غير ما تلمس الأرض تمامًا وكرّر.",
    ],
    crunch: [
      "نام على ضهرك والركبة مثنية وإيديك ورا راسك (من غير شدّ رقبتك).",
      "ارفع كتفك بس عن الأرض وشدّ البطن.",
      "نزّل ببطء.",
    ],
    plank: [
      "اسند على ساعديك والكوع تحت الكتف.",
      "جسمك خط مستقيم من الراس للكعب، شدّ البطن والجلوتس.",
      "ثبّت وتنفّس بانتظام للوقت المطلوب.",
    ],
    legraise: [
      "نام على ضهرك وإيديك جنبك أو تحت وِركك.",
      "ارفع رجليك مفرودتين لحد ٩٠°.",
      "نزّلهم ببطء من غير ما ضهرك يتقوّس.",
    ],
    calf: [
      "قف على حرف سلمة أو على الأرض (وممكن دمبل في إيدك).",
      "اطلع على مشط رجلك لأعلى حد.",
      "نزّل ببطء وكرّر.",
    ],
    row: [
      "ميّل جسمك لقدّام والضهر مفرود وامسك الدمبل بإيد.",
      "اسحب الكوع لورا ناحية الوِرك وشدّ لوح الكتف.",
      "نزّل ببطء لحد ما دراعك تتفرد.",
    ],
    hinge: [
      "قف والدمبل قدام فخذك وركبتك مثنية شوية.",
      "ادفع الوِرك لورا وانزل بجسمك والضهر مفرود.",
      "ارجع بدفع الوِرك لقدّام وشدّ الجلوتس.",
    ],
    press: [
      "نام على ضهرك (أرض/بنش) والدمبل عند الصدر والكوع مفتوح ٤٥°.",
      "اضغط الدمبل لفوق لحد ما دراعك تتفرد.",
      "نزّل ببطء لحد ما الكوع يلمس الأرض.",
    ],
    fly: [
      "نام على ضهرك والدمبل فوق صدرك والدراع شبه مفرودة.",
      "افتح دراعاتك للجنب بقوس واسع لحد مستوى الصدر.",
      "ارجع ضم الدمبل فوق صدرك.",
    ],
    pullup: [
      "اتعلّق بالبار بإيديك أوسع من كتفك.",
      "اسحب جسمك لحد ما دقنك تعدّي البار.",
      "نزّل ببطء لحد ما دراعك تتفرد.",
    ],
    hang: [
      "امسك البار واتعلّق ودراعك مفرودة.",
      "كتفك بعيد عن ودنك وشدّ البطن.",
      "ثبّت أطول وقت ممكن.",
    ],
    shrug: [
      "قف والدمبل جنب جسمك.",
      "ارفع كتفك لناحية ودنك.",
      "ثبّت ثانية ونزّل ببطء.",
    ],
    superman: [
      "نام على بطنك ودراعك قدّامك.",
      "ارفع الدراعات والرجلين مع بعض عن الأرض.",
      "ثبّت ٢ ثانية ونزّل.",
    ],
    legext: [
      "اقعد على كرسي والضهر مسنود.",
      "مدّ رجلك لحد ما تتفرد وشدّ الفخذ.",
      "نزّل ببطء.",
    ],
    donkey: [
      "ابدأ على إيديك وركبتك والضهر مستقيم.",
      "ارفع رجل لورا وفوق والركبة مثنية ٩٠°.",
      "اضغط الجلوتس فوق ونزّل ببطء.",
    ],
    hamcurl: [
      "نام على بطنك والرجلين مفرودة.",
      "اثني ركبتك واسحب كعبك ناحية الجلوتس.",
      "نزّل ببطء.",
    ],
    skull: [
      "نام على ضهرك والدمبل/البار فوق صدرك والكوع لفوق.",
      "ثني كوعك ونزّل ناحية جبهتك.",
      "مدّ دراعك لفوق من غير ما الكوع يتحرك.",
    ],
    dip: [
      "اسند إيديك على كرسي وراك ورجليك قدّامك.",
      "انزل بثني الكوع لحد ٩٠° والجسم قريب من الكرسي.",
      "ادفع لفوق لحد ما دراعك تتفرد.",
    ],
    cardio: [
      "قف وابدأ جري في المكان بخفة.",
      "ارفع ركبتك لمستوى الوِرك بالتبادل.",
      "حافظ على نفَس منتظم وسرعة متوسطة.",
    ],
    rope: [
      "امسك الحبل وإيدك قريبة من وِركك.",
      "لفّ الحبل بالرسغ وانط نطّات صغيرة على المشط.",
      "نفَس منتظم، ولو اتلخبط ابدأ تاني.",
    ],
    swing: [
      "قف رجليك أوسع من كتفك والدمبل بإيديك بين رجليك.",
      "ادفع وِركك لقدّام بقوة وخلّي الدمبل يطلع لمستوى الصدر.",
      "سيبه ينزل ورجّع الوِرك لورا وكرّر.",
    ],
    pullover: [
      "نام على ضهرك وامسك دمبل فوق صدرك بالإيدين.",
      "نزّله ورا راسك بدراعات شبه مفرودة.",
      "ارجع للوضع الأول بشدّ الصدر.",
    ],
    kick: [
      "ميّل جسمك لقدّام والكوع لزق في جنبك.",
      "مدّ دراعك لورا لحد ما تتفرد.",
      "ارجع ببطء من غير ما الكوع يتحرك.",
    ],
    stand: ["قف مستقيم.", "نفّذ الحركة بتحكّم.", "كرّر."],
  };
  Object.assign(FIT_STEPS_AR, {
    march: [
      "قف مستقيم ومرجح دراعيك.",
      "ارفع ركبتك بالتبادل لمستوى الوِرك أو أقل شوية.",
      "كمّل بنفَس منتظم.",
    ],
    armc: [
      "قف ودراعيك للجنب.",
      "لفّ الدراعين دواير كبيرة للأمام.",
      "بعد نص الوقت اعكس الاتجاه.",
    ],
    hips: [
      "قف ورجليك بعرض الكتف وإيدك على وِركك.",
      "لفّ الوِرك دواير واسعة.",
      "اعكس الاتجاه في نص الوقت.",
    ],
    qstretch: [
      "قف وامسك حاجة ثابتة للتوازن.",
      "اثني ركبتك وامسك رجلك من الخلف وقرّب الكعب من الجلوتس.",
      "ثبّت ٣٠ ثانية وبدّل.",
    ],
    wallpush: [
      "قف قدّام حيطة على مسافة ذراع.",
      "إيديك على الحيطة بعرض الكتف وانزل بصدرك ناحيتها بكوع مثني.",
      "ادفع لترجع للوضع الأول.",
    ],
  });
  FIT_STEPS_AR.sumo = [
    "قف برجليك أوسع من كتفك ومشط الرجل للخارج شوية.",
    "انزل بالوِرك لتحت والركبة في اتجاه صوابعك والضهر مفرود.",
    "ادفع الأرض واطلع لفوق وشدّ الجلوتس.",
  ];
  FIT_STEPS_AR.fraise = FIT_STEPS_AR.lateral;
  const FIT_MIST = {
    pushup: "ماتنزّلش بوِركك ولا ترفعه.",
    squat: "ماتخلّيش ركبتك تدخل لجوّه.",
    row: "ماتقوّسش ضهرك.",
    hinge: "ماتقوّسش ضهرك — الوِرك هو اللي بيرجع لورا.",
    plank: "ماتخلّيش وِركك ينزل.",
    curl: "ماتتأرجحش بجسمك.",
    ohp: "ماتميّلش لورا.",
    bridge: "ماتقوّسش أسفل ضهرك — الجلوتس هو اللي يرفع.",
    crunch: "ماتشدّش رقبتك بإيدك.",
    lunge: "الركبة الأمامية ماتعدّيش صوابع رجلك أوي.",
  };
  const FIT_EN = {
    wu_march: "marching on the spot",
    wu_arms: "arm circles warm up",
    wu_hips: "hip circles",
    march: "marching in place",
    cd_quad: "standing quad stretch",
    cd_ham: "standing hamstring stretch",
    cd_chest: "chest stretch",
    chairsq: "chair squat",
    wallpush: "wall push up",
    kneepush: "knee push up",
    pushup: "push up",
    pushup_wide: "wide push up",
    dbpress: "dumbbell floor press",
    dbfly: "dumbbell chest fly",
    bench: "barbell bench press",
    cablefly: "cable fly",
    pikepush: "pike push up",
    dbohp: "dumbbell shoulder press",
    lateral: "dumbbell lateral raise",
    ohp: "overhead press",
    machshoulder: "machine shoulder press",
    bwrow: "inverted row",
    superman: "superman exercise",
    dbrow: "one arm dumbbell row",
    pullup: "pull up",
    bbrow: "barbell row",
    latpull: "lat pulldown",
    bwcurl: "towel isometric curl",
    dbcurl: "dumbbell curl",
    hammer: "hammer curl",
    bbcurl: "barbell curl",
    cablecurl: "cable curl",
    diamond: "diamond push up",
    benchdip: "bench dip",
    dbext: "overhead dumbbell triceps extension",
    skull: "skull crusher",
    pushdown: "triceps pushdown",
    crunch: "crunch",
    plank: "plank",
    legraise: "lying leg raise",
    bicycle: "bicycle crunch",
    cablecrunch: "cable crunch",
    squat: "bodyweight squat",
    lunge: "lunge",
    goblet: "goblet squat",
    bbsquat: "barbell squat",
    legpress: "leg press",
    bridge1: "single leg glute bridge",
    dbrdl: "dumbbell romanian deadlift",
    bbrdl: "romanian deadlift",
    legcurl: "leg curl",
    glutebridge: "glute bridge",
    donkey: "donkey kick",
    dbthrust: "dumbbell hip thrust",
    hipthrust: "barbell hip thrust",
    calfraise: "standing calf raise",
    dbcalf: "dumbbell calf raise",
    machcalf: "calf raise machine",
    shrug: "dumbbell shrug",
    bbshrug: "barbell shrug",
    ytraise: "prone y raise",
    wristcurl: "dumbbell wrist curl",
    handwalk: "inchworm exercise",
    hang: "dead hang",
    legext: "seated leg extension",
    dblunge: "dumbbell lunge",
    dbsumo: "dumbbell sumo squat",
    dbswing: "dumbbell swing",
    dbfront: "dumbbell front raise",
    dbkick: "dumbbell triceps kickback",
    dbpull: "dumbbell pullover",
    rope: "jump rope",
    cardio: "high knees",
    birddog: "bird dog exercise",
    deadbug: "dead bug exercise",
    vsit: "v sit up",
    mountain: "mountain climber",
    wallsit: "wall sit",
    cobra: "cobra stretch",
    plankleg: "plank leg lift",
    wu_catcow: "cat cow stretch",
    wu_thread: "thread the needle stretch",
    cd_child: "child pose stretch",
    cd_spine: "supine spinal twist",
    cd_legs: "legs up the wall",
    cd_tri: "triceps stretch",
    cd_neck: "seated neck stretch",
  };
  const FIT_IMG = {
    pushup: "Pushups",
    pushup_wide: "Push-Ups_-_Close_Triceps_Position",
    dbpress: "Dumbbell_Bench_Press",
    dbfly: "Dumbbell_Flyes",
    bench: "Barbell_Bench_Press_-_Medium_Grip",
    cablefly: "Cable_Crossover",
    pikepush: "Handstand_Push-Ups",
    dbohp: "Dumbbell_Shoulder_Press",
    lateral: "Side_Lateral_Raise",
    ohp: "Standing_Military_Press",
    bwrow: "Inverted_Row",
    superman: "Superman",
    dbrow: "One-Arm_Dumbbell_Row",
    pullup: "Pullups",
    bbrow: "Bent_Over_Barbell_Row",
    latpull: "Wide-Grip_Lat_Pulldown",
    dbcurl: "Dumbbell_Bicep_Curl",
    hammer: "Hammer_Curls",
    bbcurl: "Barbell_Curl",
    cablecurl: "Standing_Biceps_Cable_Curl",
    diamond: "Close-Grip_Push-Up_off_of_a_Dumbbell",
    benchdip: "Bench_Dips",
    dbext: "Standing_Dumbbell_Triceps_Extension",
    skull: "EZ-Bar_Skullcrusher",
    pushdown: "Triceps_Pushdown",
    crunch: "Crunches",
    plank: "Plank",
    legraise: "Flat_Bench_Lying_Leg_Raise",
    bicycle: "Air_Bike",
    cablecrunch: "Cable_Crunch",
    squat: "Bodyweight_Squat",
    lunge: "Bodyweight_Walking_Lunge",
    goblet: "Goblet_Squat",
    bbsquat: "Barbell_Squat",
    legpress: "Leg_Press",
    bridge1: "Single_Leg_Glute_Bridge",
    legcurl: "Lying_Leg_Curls",
    glutebridge: "Barbell_Glute_Bridge",
    donkey: "Donkey_Calf_Raises",
    hipthrust: "Barbell_Hip_Thrust",
    calfraise: "Standing_Calf_Raises",
    dbcalf: "Standing_Dumbbell_Calf_Raise",
    machcalf: "Standing_Calf_Raises",
    shrug: "Dumbbell_Shrug",
    bbshrug: "Barbell_Shrug",
    wristcurl: "Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench",
    handwalk: "Inchworm",
    hang: "Pullups",
    legext: "Leg_Extensions",
    dblunge: "Dumbbell_Lunges",
    dbsumo: "Plie_Dumbbell_Squat",
    dbswing: "One-Arm_Kettlebell_Swings",
    dbfront: "Front_Dumbbell_Raise",
    dbkick: "Tricep_Dumbbell_Kickback",
    dbpull: "Bent-Arm_Dumbbell_Pullover",
    rope: "Rope_Jumping",
    cardio: "Mountain_Climbers",
    machshoulder: "Cable_Shoulder_Press",
  };
  const fitImgUrl = (id, n) =>
    "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/" +
    FIT_IMG[id] +
    "/" +
    n +
    ".jpg";
  function FitPic({ id, h: ht }) {
    const [n, setN] = useState(0);
    const [bad, setBad] = useState(false);
    useEffect(() => {
      setBad(false);
      const t = setInterval(() => setN((x) => 1 - x), 1000);
      return () => clearInterval(t);
    }, [id]);
    if (!FIT_IMG[id] || bad) return h(FitAnim, { id, h: ht });
    return h(
      "div",
      {
        style: {
          position: "relative",
          background: "#fff",
          borderRadius: 16,
          overflow: "hidden",
          maxWidth: 300,
          margin: "0 auto",
        },
      },
      h("img", {
        src: fitImgUrl(id, n),
        alt: "",
        onError: () => setBad(true),
        style: {
          width: "100%",
          height: ht || 190,
          objectFit: "contain",
          display: "block",
        },
      }),
      h("img", {
        src: fitImgUrl(id, 1 - n),
        alt: "",
        style: { display: "none" },
      }),
      h(
        "div",
        {
          style: {
            position: "absolute",
            bottom: 4,
            left: 6,
            fontSize: 10,
            color: "#667",
          },
        },
        n ? "النهاية" : "البداية"
      )
    );
  }
  const fitVideo = (id) =>
    "https://www.youtube.com/results?search_query=" +
    encodeURIComponent(
      (FIT_EN[id] || "home workout") + " exercise proper form"
    );
  function fitSolve(p, mode, ref) {
    const r = (a) => (a * Math.PI) / 180,
      sn = (a) => Math.sin(r(a)),
      cs = (a) => Math.cos(r(a));
    const [t, u, f, th, sh, th2, sh2, lift, ts] = [
      p[0],
      p[1],
      p[2],
      p[3],
      p[4],
      p[5] == null ? p[3] : p[5],
      p[6] == null ? p[4] : p[6],
      p[7] || 0,
      p[8] || 1,
    ];
    const LT = 38 * ts,
      P = [0, 0],
      S = [LT * sn(t), -LT * cs(t)],
      Hd = [S[0] + 15 * sn(t), S[1] - 15 * cs(t)];
    const E = [S[0] + 22 * sn(u), S[1] + 22 * cs(u)],
      W = [E[0] + 22 * sn(f), E[1] + 22 * cs(f)];
    const K = [30 * sn(th), 30 * cs(th)],
      A = [K[0] + 30 * sn(sh), K[1] + 30 * cs(sh)];
    const K2 = [30 * sn(th2), 30 * cs(th2)],
      A2 = [K2[0] + 30 * sn(sh2), K2[1] + 30 * cs(sh2)];
    const o = { P, S, Hd, E, W, K, A, K2, A2, fa: f };
    let dy, dx;
    if (mode === "bar") {
      dy = 14 - W[1];
      dx = 100 - W[0];
    } else {
      const low = Math.max(
        A[1] + 4,
        A2[1] + 4,
        K[1],
        K2[1],
        P[1],
        S[1],
        E[1],
        W[1],
        Hd[1] + 8
      );
      dy = 138 - low;
      if (mode === "pel") dx = 100;
      else {
        if (ref == null) {
          const xs = [S[0], Hd[0], A[0], A2[0], W[0], P[0]];
          dx = 100 - (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
          o.anchor = A[0] + dx;
        } else dx = ref - A[0];
      }
    }
    const mv = (q) => [q[0] + dx, q[1] + dy - (mode === "bar" ? 0 : lift)];
    ["P", "S", "Hd", "E", "W", "K", "A", "K2", "A2"].forEach((k) => {
      o[k] = mv(o[k]);
    });
    o.toe = [o.A[0] + 10, 138];
    o.toe2 = [o.A2[0] + 10, 138];
    o.mode = mode;
    return o;
  }
  const FIT_FTPL = {
    armc: [
      [88, 88, 2, 2],
      [40, 130, 2, 2],
    ],
    lateral: [
      [8, 8, 2, 2],
      [88, 88, 2, 2],
    ],
    ohp: [
      [72, 172, 2, 2],
      [150, 165, 2, 2],
    ],
    curl: [
      [6, 6, 2, 2],
      [6, 176, 2, 2],
    ],
    cardio: [
      [8, 8, 2, 2],
      [150, 165, 20, 20],
    ],
    rope: [
      [26, 40, 2, 2, 98, 0, 0],
      [26, 40, 2, 2, 98, 0, 9],
    ],
    sumo: [
      [10, 10, 2, 2, 98, 1],
      [10, 10, 42, -4, 116, 1],
    ],
    calf: [
      [8, 8, 2, 2, 98, 0, 0],
      [8, 8, 2, 2, 98, 0, 9],
    ],
  };
  FIT_TPL.fraise = FIT_TPL.lateral;
  FIT_MAP.dbfront = "fraise";
  FIT_MAP.dbsumo = "sumo";
  FIT_MAP.goblet = "goblet";

  let FIT_CHAR = "human";
  const FIT_FUR = {
    dog: { k: "dog", f: "#ecc9a0", f2: "#d3aa7e", d: "#8a5a35" },
    cat: { k: "cat", f: "#f6c48a", f2: "#e0a465", d: "#d98a3e" },
    bear: { k: "bear", f: "#cfa47a", f2: "#b4875c", d: "#7a5538" },
  };
  const fitAnimal = () => FIT_FUR[FIT_CHAR] || null;
  function fitAnSide(o, A) {
    const H = o.Hd,
      dx = o.P[0] - o.S[0],
      dy = o.P[1] - o.S[1],
      L = Math.hypot(dx, dy) || 1,
      ux = dx / L,
      uy = dy / L,
      e = [];
    const tl = A.k === "cat" ? 24 : A.k === "dog" ? 17 : 0;
    if (tl) {
      const T1 = [o.P[0] + ux * tl, o.P[1] + uy * tl - 9],
        M = [o.P[0] + ux * tl * 0.55, o.P[1] + uy * tl * 0.55 + 4];
      e.push(
        h("path", {
          key: "t",
          d:
            "M" +
            o.P[0] +
            "," +
            o.P[1] +
            " Q" +
            M[0] +
            "," +
            M[1] +
            " " +
            T1[0] +
            "," +
            T1[1],
          stroke: A.f,
          strokeWidth: 4.6,
          strokeLinecap: "round",
          fill: "none",
        })
      );
    } else
      e.push(
        h("circle", {
          key: "t",
          cx: o.P[0] + ux * 7,
          cy: o.P[1] + uy * 7,
          r: 4.6,
          fill: A.f,
        })
      );
    if (A.k === "dog")
      e.push(
        h("ellipse", {
          key: "e",
          cx: H[0] - 3,
          cy: H[1] - 2,
          rx: 3.8,
          ry: 7.5,
          fill: A.d,
          transform: "rotate(18 " + (H[0] - 3) + " " + (H[1] - 2) + ")",
        })
      );
    else if (A.k === "cat")
      e.push(
        h("polygon", {
          key: "e1",
          points:
            H[0] -
            7 +
            "," +
            (H[1] - 5) +
            " " +
            (H[0] - 6) +
            "," +
            (H[1] - 17) +
            " " +
            (H[0] + 1) +
            "," +
            (H[1] - 8),
          fill: A.f,
        }),
        h("polygon", {
          key: "e2",
          points:
            H[0] +
            1 +
            "," +
            (H[1] - 8) +
            " " +
            (H[0] + 5) +
            "," +
            (H[1] - 17) +
            " " +
            (H[0] + 8) +
            "," +
            (H[1] - 4),
          fill: A.f2,
        })
      );
    else
      e.push(
        h("circle", {
          key: "e1",
          cx: H[0] - 5,
          cy: H[1] - 8,
          r: 3.6,
          fill: A.f2,
        }),
        h("circle", {
          key: "e2",
          cx: H[0] + 3,
          cy: H[1] - 9,
          r: 3.6,
          fill: A.f2,
        })
      );
    e.push(
      h("circle", {
        key: "f",
        cx: H[0] + 1,
        cy: H[1] + 0.5,
        r: 9.6,
        fill: A.f,
      }),
      h("ellipse", {
        key: "s",
        cx: H[0] + 8.5,
        cy: H[1] + 3,
        rx: 5.2,
        ry: 3.9,
        fill: "#f8e9d6",
      }),
      h("circle", {
        key: "n",
        cx: H[0] + 12.8,
        cy: H[1] + 1.8,
        r: 1.9,
        fill: "#2a2320",
      }),
      h("circle", {
        key: "y",
        cx: H[0] + 4.5,
        cy: H[1] - 1.8,
        r: 1.4,
        fill: "#2a2320",
      })
    );
    if (A.k === "dog")
      e.push(
        h("ellipse", {
          key: "e3",
          cx: H[0] - 2,
          cy: H[1] + 1,
          rx: 3,
          ry: 6,
          fill: A.d,
          opacity: 0.9,
        })
      );
    return h("g", null, e);
  }
  function fitAnFront(A) {
    let s = "";
    if (A.k === "dog")
      s +=
        '<ellipse cx="84" cy="26" rx="5" ry="10" fill="' +
        A.d +
        '"/><ellipse cx="116" cy="26" rx="5" ry="10" fill="' +
        A.d +
        '"/>';
    else if (A.k === "cat")
      s +=
        '<polygon points="87,16 88,1 99,10" fill="' +
        A.f +
        '"/><polygon points="113,16 112,1 101,10" fill="' +
        A.f +
        '"/>';
    else
      s +=
        '<circle cx="87" cy="12" r="6" fill="' +
        A.f2 +
        '"/><circle cx="113" cy="12" r="6" fill="' +
        A.f2 +
        '"/>';
    return (
      s +
      '<circle cx="100" cy="24" r="14.5" fill="' +
      A.f +
      '"/><ellipse cx="100" cy="30" rx="8" ry="6" fill="#f8e9d6"/><circle cx="100" cy="28" r="2.6" fill="#2a2320"/><circle cx="93.5" cy="22" r="1.8" fill="#2a2320"/><circle cx="106.5" cy="22" r="1.8" fill="#2a2320"/><path d="M96,33 Q100,36 104,33" fill="none" stroke="#2a2320" stroke-width="1.2" stroke-linecap="round"/>'
    );
  }
  // Lottie: أنيميشنز جاهزة لتمارين معيّنة (ملفاتها في مجلد lottie/)
  const FIT_LOTP = {
    pushup: "lottie-pushup.json",
    walk: "lottie-walk.json",
    go: "lottie-go.json",
    clock: "lottie-clock.json",
    dog: "lottie-dog.json",
  };
  const FIT_LOT = {
    pushup: "pushup",
    pushup_wide: "pushup",
    diamond: "pushup",
    kneepush: "pushup",
    wu_march: "walk",
    march: "walk",
    cardio: "walk",
    cd_quad: "dog",
    cd_ham: "dog",
    cd_chest: "dog",
  };
  let FIT_LOTLIB = null;
  function fitLoadLottie() {
    if (window.lottie) return Promise.resolve(window.lottie);
    if (FIT_LOTLIB) return FIT_LOTLIB;
    FIT_LOTLIB = new Promise((res, rej) => {
      const sc = document.createElement("script");
      sc.src =
        "https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie_light.min.js";
      sc.onload = () => (window.lottie ? res(window.lottie) : rej());
      sc.onerror = () => {
        FIT_LOTLIB = null;
        rej();
      };
      document.head.appendChild(sc);
    });
    return FIT_LOTLIB;
  }
  function FitLottie(p) {
    const ref = useRef(null);
    const [bad, setBad] = useState(false);
    useEffect(() => {
      let an = null,
        dead = false,
        tm = null;
      const fail = () => {
        if (dead) return;
        if (p.id) setBad(true);
        else if (p.onDone) p.onDone();
      };
      fitLoadLottie()
        .then((L) => {
          if (dead || !ref.current) return;
          an = L.loadAnimation({
            container: ref.current,
            renderer: "svg",
            loop: p.loop !== false,
            autoplay: true,
            path: FIT_LOTP[p.k],
            rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
          });
          an.addEventListener("data_failed", fail);
          if (p.onDone) an.addEventListener("complete", () => p.onDone());
        })
        .catch(fail);
      return () => {
        dead = true;
        try {
          an && an.destroy();
        } catch (e) {}
      };
    }, [p.k, p.id]);
    if (bad && p.id) return h(FitAnimRig, { id: p.id, h: p.h, sm: p.sm });
    const bg = p.plain ? "none" : "#fff";
    const st = p.sm
      ? {
          width: p.sm,
          height: p.sm,
          borderRadius: 12,
          flexShrink: 0,
          background: bg,
          overflow: "hidden",
        }
      : {
          height: p.h || 150,
          width: "100%",
          maxWidth: 420,
          margin: "0 auto",
          borderRadius: 16,
          background: bg,
          overflow: "hidden",
        };
    return h("div", { ref, style: st });
  }
  // صور متحركة احترافية (WebP): الرجّالة في media/ والستات في media/f/ — لو الصورة مش موجودة بيرجع للأنيميشن القديم تلقائي
  let FIT_GENDER = "m";
  const FIT_GIF_M = {
    pushup: "pushup",
    pushup_wide: "pushup",
    diamond: "pushup",
    dbpress: "dbpress",
    bench: "altpress",
    dbfly: "altpress",
    dbpull: "pullover",
    cardio: "sprint",
    glutebridge: "glutebridge",
    crunch: "crunch",
    plank: "plank",
    cd_chest: "cd_chest",
    birddog: "birddog",
    wu_catcow: "catcow",
    mountain: "mountain",
    wallsit: "wallsit",
  };
  const FIT_GIF_F = {
    pushup: "pushup",
    pushup_wide: "pushup",
    diamond: "pushup",
    kneepush: "kneepush",
    dbpress: "dbpress",
    dbfly: "dbfly",
    ohp: "ohp",
    glutebridge: "glutebridge",
    lunge: "lunge",
    deadbug: "deadbug",
    vsit: "vsit",
    birddog: "birddog",
    wu_catcow: "catcow",
    cobra: "cobra",
    cd_child: "childpose",
    cd_spine: "spinetwist",
    cd_legs: "legsupwall",
    cd_ham: "cd_ham",
    cd_quad: "cd_quad",
    wu_hips: "wu_hips",
    cd_tri: "tricepstretch",
    cd_neck: "neckstretch",
    wu_thread: "threadneedle",
    plankleg: "plankleg",
    rope: "rope",
    wu_march: "walk",
    march: "walk",
    cardio: "run",
  };
  const FIT_NEW_NEEDIMG = [
    "birddog",
    "deadbug",
    "vsit",
    "mountain",
    "wallsit",
    "cobra",
    "plankleg",
  ];
  function fitGifName(id) {
    return (FIT_GENDER === "f" ? FIT_GIF_F : FIT_GIF_M)[id] || null;
  }
  function FitGif(p) {
    const [bad, setBad] = useState(false);
    useEffect(() => {
      setBad(false);
    }, [p.id, FIT_GENDER]);
    if (bad) return h(FitAnimRig, p);
    const st = p.sm
      ? {
          width: p.sm,
          height: p.sm,
          borderRadius: 14,
          flexShrink: 0,
          background: "#fff",
          overflow: "hidden",
          boxShadow: "0 2px 10px rgba(0,0,0,.18)",
        }
      : {
          height: p.h || 190,
          width: "100%",
          maxWidth: 360,
          margin: "0 auto",
          borderRadius: 20,
          background: "#fff",
          overflow: "hidden",
          boxShadow: "0 10px 28px rgba(0,0,0,.28)",
          border: "1px solid rgba(91,140,255,.35)",
        };
    return h(
      "div",
      { style: st },
      h("img", {
        src:
          "media/" +
          (FIT_GENDER === "f" ? "f/" : "") +
          fitGifName(p.id) +
          ".webp",
        alt: "",
        draggable: false,
        onError: () => setBad(true),
        style: {
          width: "100%",
          height: "100%",
          objectFit: "contain",
          display: "block",
        },
      })
    );
  }
  const FIT_NEWPIC = [
    "bbcurl",
    "bbrdl",
    "bbrow",
    "bbshrug",
    "bbsquat",
    "bench",
    "benchdip",
    "bicycle",
    "birddog",
    "bridge1",
    "bwcurl",
    "bwrow",
    "cablecrunch",
    "cablecurl",
    "cablefly",
    "calfraise",
    "cd_chest",
    "cd_child",
    "cd_ham",
    "cd_legs",
    "cd_neck",
    "cd_quad",
    "cd_spine",
    "cd_tri",
    "chairsq",
    "cobra",
    "crunch",
    "dbcalf",
    "dbcurl",
    "dbext",
    "dbfly",
    "dbfront",
    "dbkick",
    "dblunge",
    "dbohp",
    "dbpress",
    "dbpull",
    "dbrdl",
    "dbrow",
    "dbsumo",
    "dbswing",
    "dbthrust",
    "deadbug",
    "diamond",
    "donkey",
    "glutebridge",
    "goblet",
    "hammer",
    "handwalk",
    "hang",
    "hipthrust",
    "kneepush",
    "lateral",
    "latpull",
    "legcurl",
    "legext",
    "legpress",
    "legraise",
    "lunge",
    "machcalf",
    "machshoulder",
    "mountain",
    "ohp",
    "pikepush",
    "plank",
    "plankleg",
    "pullup",
    "pushdown",
    "pushup",
    "pushup_wide",
    "rope",
    "shrug",
    "skull",
    "squat",
    "superman",
    "vsit",
    "wallpush",
    "wallsit",
    "wristcurl",
    "wu_arms",
    "wu_catcow",
    "wu_hips",
    "wu_march",
    "wu_thread",
    "ytraise",
  ];
  const FIT_STILLFIRST = ["plank", "cd_chest", "wallsit"]; // originals for these are single-frame: use the generated still
  const FIT_ANIM = [
    "bbcurl",
    "bbrdl",
    "bbrow",
    "bbsquat",
    "benchdip",
    "bridge1",
    "bwcurl",
    "bwrow",
    "cablecrunch",
    "cablecurl",
    "cablefly",
    "calfraise",
    "cd_child",
    "cd_ham",
    "cd_neck",
    "cd_quad",
    "cd_spine",
    "cd_tri",
    "chairsq",
    "cobra",
    "dbcalf",
    "dbcurl",
    "dbext",
    "dbfront",
    "dbkick",
    "dblunge",
    "dbohp",
    "dbrdl",
    "dbrow",
    "dbsumo",
    "dbswing",
    "dbthrust",
    "donkey",
    "goblet",
    "hammer",
    "handwalk",
    "hipthrust",
    "kneepush",
    "lateral",
    "latpull",
    "legcurl",
    "legext",
    "legpress",
    "legraise",
    "lunge",
    "machcalf",
    "machshoulder",
    "ohp",
    "pikepush",
    "plankleg",
    "pullup",
    "pushdown",
    "rope",
    "skull",
    "squat",
    "vsit",
    "wallpush",
    "wristcurl",
    "wu_arms",
    "wu_catcow",
    "wu_hips",
    "wu_march",
    "ytraise",
  ];
  function fitPicSrc(id) {
    return FIT_NEWPIC.indexOf(id) >= 0 ? "media/x/" + id + ".png" : null;
  }
  function fitAnimSrc(id) {
    return FIT_ANIM.indexOf(id) >= 0 ? "media/x/" + id + ".webp" : null;
  }
  function FitPic(p) {
    const src = fitPicSrc(p.id);
    if (!src) return h(FitAnim, p);
    const z = p.sm || p.h || 44;
    return h(
      "div",
      {
        style: {
          width: z,
          height: z,
          flexShrink: 0,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "none",
        },
      },
      h("img", {
        src,
        alt: "",
        draggable: false,
        style: {
          width: "100%",
          height: "100%",
          objectFit: "contain",
          display: "block",
        },
      })
    );
  }
  function FitLoop(p) {
    const src = fitAnimSrc(p.id);
    const z = p.sm || p.h || 190;
    const st = p.sm
      ? {
          width: z,
          height: z,
          flexShrink: 0,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "none",
        }
      : {
          height: z,
          width: "100%",
          maxWidth: 360,
          margin: "0 auto",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        };
    return h(
      "div",
      { style: st },
      h("img", {
        src,
        alt: "",
        draggable: false,
        style: {
          width: "100%",
          height: "100%",
          objectFit: "contain",
          display: "block",
        },
      })
    );
  }
  function FitAnim(p) {
    if (fitAnimSrc(p.id)) return h(FitLoop, p);
    if (FIT_STILLFIRST.indexOf(p.id) >= 0 && fitPicSrc(p.id))
      return h(FitPic, p);
    if (fitGifName(p.id)) return h(FitGif, p);
    if (fitPicSrc(p.id)) return h(FitPic, p);
    const k = FIT_LOT[p.id];
    return k
      ? h(FitLottie, { k, id: p.id, h: p.h, sm: p.sm })
      : h(FitAnimRig, p);
  }
  function fitFrontStr(p, ex) {
    let SK = "#e4e7ec",
      SKd = "#c3c9d3",
      SH = "#d3d8e0",
      SHd = "#b4bcc9",
      DK = "#2b3142",
      HR = "#2b1d17",
      SHOE = "#f4f6fa";
    const AN = fitAnimal();
    if (AN) {
      SK = AN.f;
      SKd = AN.f2;
      SH = AN.f;
      SHd = AN.f2;
      HR = AN.d;
    }
    const rad = (a) => (a * Math.PI) / 180,
      pt = (o, L, a) => [
        o[0] + L * Math.sin(rad(a)),
        o[1] + L * Math.cos(rad(a)),
      ];
    const tp = (a, b, w1, w2, c) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy) || 1,
        nx = -dy / l,
        ny = dx / l;
      const q = [
        [a[0] + (nx * w1) / 2, a[1] + (ny * w1) / 2],
        [b[0] + (nx * w2) / 2, b[1] + (ny * w2) / 2],
        [b[0] - (nx * w2) / 2, b[1] - (ny * w2) / 2],
        [a[0] - (nx * w1) / 2, a[1] - (ny * w1) / 2],
      ];
      return (
        '<polygon points="' +
        q.map((x) => x.join(",")).join(" ") +
        '" fill="' +
        c +
        '"/><circle cx="' +
        a[0] +
        '" cy="' +
        a[1] +
        '" r="' +
        w1 / 2 +
        '" fill="' +
        c +
        '"/><circle cx="' +
        b[0] +
        '" cy="' +
        b[1] +
        '" r="' +
        w2 / 2 +
        '" fill="' +
        c +
        '"/>'
      );
    };
    const u = p[0],
      f = p[1],
      th = p[2],
      sh = p[3],
      hipY = p[4] || 98,
      hands = p[5] || 0,
      lift = p[6] || 0;
    const hasDb = ex && ex[3] === "db";
    const hip = [
        [91, hipY],
        [109, hipY],
      ],
      sho = [
        [77, 54],
        [123, 54],
      ];
    let s = '<g transform="translate(0 ' + -lift + ')">';
    const mm = ex && ex[2],
      RD = "rgba(230,30,40,.92)";
    for (let side = 0; side < 2; side++) {
      const sg = side ? 1 : -1,
        hp = hip[side],
        K = pt(hp, 38, sg * th),
        A = pt(K, 36, sg * sh);
      s +=
        tp(hp, K, 17, 13, SK) +
        tp(
          hp,
          [hp[0] + (K[0] - hp[0]) * 0.55, hp[1] + (K[1] - hp[1]) * 0.55],
          20,
          17,
          DK
        ) +
        tp(K, A, 13, 9, SK) +
        '<ellipse cx="' +
        (A[0] + sg * 5) +
        '" cy="' +
        (A[1] + 7) +
        '" rx="12" ry="6" fill="' +
        SHOE +
        '" stroke="#c9d0dc" stroke-width="1"/><ellipse cx="' +
        (A[0] + sg * 5) +
        '" cy="' +
        (A[1] + 10) +
        '" rx="12" ry="3" fill="#8e97a8"/>';
      if (mm === "quads" || mm === "hams") s += tp(hp, K, 15, 12, RD);
      if (mm === "calves") s += tp(K, A, 10, 7.5, RD);
      if (mm === "glutes")
        s +=
          '<circle cx="' +
          hp[0] +
          '" cy="' +
          hp[1] +
          '" r="9" fill="' +
          RD +
          '"/>';
    }
    s +=
      '<path d="M' +
      (sho[0][0] - 4) +
      ",48 Q100,40 " +
      (sho[1][0] + 4) +
      ",48 L" +
      (sho[1][0] - 2) +
      ",72 Q" +
      (sho[1][0] - 8) +
      ",92 " +
      (hip[1][0] + 7) +
      "," +
      (hipY + 4) +
      " L" +
      (hip[0][0] - 7) +
      "," +
      (hipY + 4) +
      " Q" +
      (sho[0][0] + 8) +
      ",92 " +
      (sho[0][0] + 2) +
      ',72 Z" fill="' +
      SH +
      '"/>';
    s +=
      '<path d="M' +
      (hip[0][0] - 9) +
      "," +
      (hipY - 8) +
      " L" +
      (hip[1][0] + 9) +
      "," +
      (hipY - 8) +
      " L" +
      (hip[1][0] + 10) +
      "," +
      (hipY + 10) +
      " L" +
      (hip[0][0] - 10) +
      "," +
      (hipY + 10) +
      ' Z" fill="' +
      DK +
      '"/><path d="M92,48 Q100,60 108,48" fill="none" stroke="' +
      SHd +
      '" stroke-width="3"/><rect x="' +
      (hip[0][0] - 9) +
      '" y="' +
      (hipY - 10) +
      '" width="38" height="4" fill="#3a4160"/><path d="M' +
      (sho[0][0] + 6) +
      ",60 Q100,66 " +
      (sho[1][0] - 6) +
      ',60" fill="none" stroke="' +
      SHd +
      '" stroke-width="2" opacity=".6"/>';
    if (mm === "chest" || mm === "back")
      s += '<ellipse cx="100" cy="66" rx="21" ry="11" fill="' + RD + '"/>';
    if (mm === "abs")
      s +=
        '<rect x="91" y="74" width="18" height="22" rx="6" fill="' + RD + '"/>';
    if (mm === "traps")
      s += '<ellipse cx="100" cy="48" rx="13" ry="5" fill="' + RD + '"/>';
    s +=
      tp([100, 44], [100, 36], 10, 9, SKd) +
      (AN
        ? fitAnFront(AN)
        : '<circle cx="100" cy="24" r="14.5" fill="' +
          SK +
          '"/><path d="M85.5,22 Q86,8 100,8 Q114,8 114.5,22 Q108,14 100,15 Q92,14 85.5,22Z" fill="' +
          HR +
          '"/><circle cx="94.5" cy="25" r="1.7" fill="#2a2320"/><circle cx="105.5" cy="25" r="1.7" fill="#2a2320"/><path d="M95,31 Q100,35 105,31" fill="none" stroke="#b86f58" stroke-width="1.6" stroke-linecap="round"/><circle cx="85.5" cy="26" r="2.6" fill="' +
          SKd +
          '"/><circle cx="114.5" cy="26" r="2.6" fill="' +
          SKd +
          '"/>');
    for (let side = 0; side < 2; side++) {
      const sg = side ? 1 : -1,
        S = sho[side];
      let E,
        W,
        fa = sg * f;
      if (hands) {
        E = [S[0] + sg * -8, S[1] + 30];
        W = [100 + sg * -3, S[1] + 42];
        fa = 0;
      } else {
        E = pt(S, 30, sg * u);
        W = pt(E, 28, sg * f);
      }
      s +=
        tp(S, E, 12, 10, SK) +
        tp(
          S,
          [S[0] + (E[0] - S[0]) * 0.45, S[1] + (E[1] - S[1]) * 0.45],
          15,
          13,
          SH
        ) +
        tp(E, W, 10, 8, SK) +
        '<circle cx="' +
        W[0] +
        '" cy="' +
        W[1] +
        '" r="6" fill="' +
        SK +
        '"/>';
      if (mm === "biceps" || mm === "triceps") s += tp(S, E, 10, 9, RD);
      if (mm === "forearms") s += tp(E, W, 8, 7, RD);
      if (mm === "shoulders")
        s +=
          '<circle cx="' +
          S[0] +
          '" cy="' +
          S[1] +
          '" r="10" fill="' +
          RD +
          '"/>';
      if (hasDb)
        s +=
          '<g transform="translate(' +
          W[0] +
          " " +
          W[1] +
          ") rotate(" +
          -fa +
          ')"><rect x="-11" y="-3" width="22" height="6" rx="2" fill="#2c303c"/><rect x="-14" y="-7" width="5" height="14" rx="2" fill="#1b1e28"/><rect x="9" y="-7" width="5" height="14" rx="2" fill="#1b1e28"/></g>';
    }
    return s + "</g>";
  }
  function fitFrontScene(id, T, e, ht, sm) {
    const A = T[0],
      B = T[1];
    const p = A.map((v, i) => v + ((B[i] == null ? v : B[i]) - v) * e);
    for (let i = A.length; i < B.length; i++) p[i] = (B[i] || 0) * e;
    return h(
      "svg",
      {
        viewBox: "0 -14 200 214",
        height: ht || 150,
        style: sm
          ? {
              width: sm,
              height: sm,
              display: "block",
              background: "#fff",
              borderRadius: 12,
              flexShrink: 0,
            }
          : {
              display: "block",
              margin: "0 auto",
              background: "#fff",
              borderRadius: 16,
              width: "100%",
              maxWidth: 300,
            },
      },
      h("ellipse", { cx: 100, cy: 186, rx: 64, ry: 5, fill: "#c6d1e4" }),
      h("g", {
        dangerouslySetInnerHTML: { __html: fitFrontStr(p, FIT_EXB[id]) },
      })
    );
  }
  function fitFit(T, mode) {
    const A = T[0],
      B = T[1];
    const ref = fitSolve(A, mode).anchor;
    let xs = [],
      ys = [140];
    [0, 0.25, 0.5, 0.75, 1].forEach((q) => {
      const p = A.map((v, i) => v + ((B[i] == null ? v : B[i]) - v) * q);
      for (let i = A.length; i < B.length; i++) p[i] = (B[i] || 0) * q;
      const o = fitSolve(p, mode, ref);
      [o.P, o.S, o.E, o.W, o.K, o.A, o.K2, o.A2, o.toe, o.toe2].forEach(
        (pt) => {
          xs.push(pt[0]);
          ys.push(pt[1]);
        }
      );
      xs.push(o.Hd[0] - 10, o.Hd[0] + 10);
      ys.push(o.Hd[1] - 11, o.Hd[1] + 9);
    });
    const x0 = Math.min.apply(null, xs) - 10,
      x1 = Math.max.apply(null, xs) + 10,
      y0 = Math.min.apply(null, ys) - 6,
      y1 = Math.max.apply(null, ys) + 6;
    const sc = Math.min(184 / (x1 - x0), 140 / (y1 - y0), 1.9);
    return {
      sc,
      tx: 100 - (sc * (x0 + x1)) / 2,
      ty: 82 - (sc * (y0 + y1)) / 2,
      ref,
    };
  }
  function fitScene(id, T, ft, e, ht, sm) {
    const mode = T[2] || "floor";
    const A = T[0],
      B = T[1];
    const pose = A.map((v, i) => v + ((B[i] == null ? v : B[i]) - v) * e);
    for (let i = A.length; i < B.length; i++) pose[i] = (B[i] || 0) * e;
    const o = fitSolve(pose, mode, ft.ref);
    const ex = FIT_EXB[id];
    const hasDb = ex && ex[3] === "db",
      hasBb = ex && ex[3] === "bb";
    let SK = "#e4e7ec",
      SK2 = "#c3c9d3",
      SH = "#d3d8e0",
      SH2 = "#b4bcc9",
      DK = "#2b3142",
      DK2 = "#1f2433",
      HR = "#2b1d17";
    const AN = fitAnimal();
    if (AN) {
      SK = AN.f;
      SK2 = AN.f2;
      SH = AN.f;
      SH2 = AN.f2;
      HR = AN.d;
    }
    const lp = (a, b, q) => [
      a[0] + (b[0] - a[0]) * q,
      a[1] + (b[1] - a[1]) * q,
    ];
    const tp = (a, b, w1, w2, c) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        ln = Math.hypot(dx, dy) || 1,
        nx = -dy / ln,
        ny = dx / ln;
      const p = [
        [a[0] + (nx * w1) / 2, a[1] + (ny * w1) / 2],
        [b[0] + (nx * w2) / 2, b[1] + (ny * w2) / 2],
        [b[0] - (nx * w2) / 2, b[1] - (ny * w2) / 2],
        [a[0] - (nx * w1) / 2, a[1] - (ny * w1) / 2],
      ];
      return h(
        "g",
        { key: Math.random() },
        h("polygon", { points: p.map((x) => x.join(",")).join(" "), fill: c }),
        h("circle", { cx: a[0], cy: a[1], r: w1 / 2, fill: c }),
        h("circle", { cx: b[0], cy: b[1], r: w2 / 2, fill: c })
      );
    };
    const leg = (K, Af, toe, far) =>
      h(
        "g",
        { key: far ? "lf" : "ln" },
        tp(o.P, K, 14, 10.5, far ? SK2 : SK),
        tp(o.P, lp(o.P, K, 0.62), 17, 14.5, far ? DK2 : DK),
        tp(K, Af, 10, 7, far ? SK2 : SK),
        tp(Af, toe, 8, 6, far ? "#9aa3b3" : "#f1f4f9")
      );
    const arm = (far) =>
      h(
        "g",
        { key: far ? "af" : "an" },
        tp(o.S, o.E, 9, 7, far ? SK2 : SK),
        tp(o.S, lp(o.S, o.E, 0.5), 11, 9.5, far ? SH2 : SH),
        tp(o.E, o.W, 7, 5.5, far ? SK2 : SK),
        h("circle", { cx: o.W[0], cy: o.W[1], r: 4.6, fill: far ? SK2 : SK })
      );
    const plate =
      hasDb || hasBb
        ? h(
            "g",
            null,
            hasBb
              ? h("line", {
                  x1: o.W[0] - 40,
                  y1: o.W[1],
                  x2: o.W[0] + 40,
                  y2: o.W[1],
                  stroke: "#555",
                  strokeWidth: 3.5,
                  strokeLinecap: "round",
                })
              : null,
            h("circle", {
              cx: o.W[0],
              cy: o.W[1],
              r: hasBb ? 8 : 7,
              fill: "#2c303c",
            }),
            h("circle", { cx: o.W[0], cy: o.W[1], r: 3, fill: "#8c93a6" })
          )
        : null;
    const dir = o.Hd[0] >= o.S[0] ? 1 : 1;
    return h(
      "svg",
      {
        viewBox: "0 0 200 160",
        height: ht || 150,
        style: sm
          ? {
              width: sm,
              height: sm,
              display: "block",
              background: "#fff",
              borderRadius: 14,
              flexShrink: 0,
              boxShadow: "0 2px 10px rgba(0,0,0,.18)",
            }
          : {
              display: "block",
              margin: "0 auto",
              background: "#fff",
              borderRadius: 20,
              width: "100%",
              maxWidth: 360,
              boxShadow: "0 10px 28px rgba(0,0,0,.28)",
              border: "1px solid rgba(91,140,255,.35)",
            },
      },
      h(
        "g",
        {
          transform:
            "translate(" + ft.tx + " " + ft.ty + ") scale(" + ft.sc + ")",
        },
        h("ellipse", { cx: 100, cy: 141, rx: 78, ry: 3.5, fill: "#cdd7e8" }),
        mode === "bar" &&
          h("line", {
            x1: 55,
            y1: 14,
            x2: 145,
            y2: 14,
            stroke: "#7b8497",
            strokeWidth: 4,
            strokeLinecap: "round",
          }),
        arm(true),
        leg(o.K2, o.A2, o.toe2, true),
        tp(o.P, o.S, 17, 24, SH),
        h("circle", { cx: o.P[0], cy: o.P[1], r: 9.5, fill: DK }),
        leg(o.K, o.A, o.toe, false),
        arm(false),
        (() => {
          const m = ex && ex[2],
            RD = "rgba(230,30,40,.92)";
          if (!m || !FIT_MN[m] || m === "warm" || m === "cool") return null;
          const els = [];
          if (m === "chest" || m === "back")
            els.push(tp(lp(o.S, o.P, 0.04), lp(o.S, o.P, 0.42), 15, 14, RD));
          else if (m === "abs")
            els.push(tp(lp(o.S, o.P, 0.5), lp(o.S, o.P, 0.88), 13, 13, RD));
          else if (m === "shoulders")
            els.push(
              h("circle", {
                key: "hs",
                cx: o.S[0],
                cy: o.S[1],
                r: 9.5,
                fill: RD,
              })
            );
          else if (m === "biceps" || m === "triceps")
            els.push(tp(o.S, o.E, 9, 8, RD));
          else if (m === "forearms") els.push(tp(o.E, o.W, 7.5, 6.5, RD));
          else if (m === "quads" || m === "hams")
            els.push(tp(o.P, o.K, 15, 12, RD));
          else if (m === "glutes")
            els.push(
              h("circle", {
                key: "hg",
                cx: o.P[0],
                cy: o.P[1],
                r: 11,
                fill: RD,
              })
            );
          else if (m === "calves") els.push(tp(o.K, o.A, 10, 7.5, RD));
          else if (m === "traps") els.push(tp(o.S, o.Hd, 9, 8, RD));
          return h("g", { key: "hl" }, els);
        })(),
        tp(o.S, o.Hd, 7, 6, SK),
        AN
          ? fitAnSide(o, AN)
          : h(
              "g",
              null,
              h("circle", {
                cx: o.Hd[0] - 2.2,
                cy: o.Hd[1] - 1.8,
                r: 10.2,
                fill: HR,
              }),
              h("circle", {
                cx: o.Hd[0] + 1.4,
                cy: o.Hd[1] + 0.8,
                r: 9,
                fill: SK,
              }),
              h("circle", {
                cx: o.Hd[0] + 4.6,
                cy: o.Hd[1] - 0.2,
                r: 1.2,
                fill: "#2a2a2a",
              })
            ),
        plate
      )
    );
  }
  function FitAnimRig({ id, h: ht, sm }) {
    const key = FIT_MAP[id] || "stand";
    const FT = FIT_FTPL[key];
    const T = FT || FIT_TPL[key];
    const mode = T[2] || "floor";
    const ft = useMemo(() => (FT ? null : fitFit(T, mode)), [id]);
    const [ph, setPh] = useState(0);
    useEffect(() => {
      const t0 = Date.now();
      const iv = setInterval(
        () => {
          const x = ((Date.now() - t0) / 2800) % 1;
          setPh(
            x < 0.12
              ? 0
              : x < 0.5
              ? (x - 0.12) / 0.38
              : x < 0.62
              ? 1
              : 1 - (x - 0.62) / 0.38
          );
        },
        sm ? 70 : 40
      );
      return () => clearInterval(iv);
    }, [id]);
    const e = ph * ph * (3 - 2 * ph);
    return FT
      ? fitFrontScene(id, T, e, ht, sm)
      : fitScene(id, T, ft, e, ht, sm);
  }
  function FitInfo({ id }) {
    const key = FIT_MAP[id] || "stand";
    const st = FIT_STEPS_AR[key] || FIT_STEPS_AR.stand;
    const e = FIT_EXB[id];
    return h(
      "div",
      { style: { textAlign: "right" } },
      h(FitAnim, { id, h: 190 }),
      h(
        "div",
        { style: { marginTop: 10 } },
        st.map((s, i) =>
          h(
            "div",
            {
              key: i,
              style: {
                display: "flex",
                gap: 8,
                margin: "6px 0",
                fontSize: 13.5,
                lineHeight: 1.8,
              },
            },
            h(
              "span",
              {
                style: {
                  width: 22,
                  height: 22,
                  borderRadius: 99,
                  background: "#2f6bff",
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 900,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  marginTop: 3,
                },
              },
              i + 1
            ),
            h("span", null, s)
          )
        )
      ),
      FIT_MIST[key] &&
        h(
          "div",
          { style: { fontSize: 12.5, color: "#fbbf24", margin: "6px 0" } },
          "⚠️ غلطة شائعة: " + FIT_MIST[key]
        ),
      e &&
        e[5] &&
        h(
          "div",
          { style: { fontSize: 12.5, color: "#9db7ff", margin: "4px 0" } },
          "• " + e[5]
        ),
      FIT_IMG[id] &&
        h(
          "details",
          { style: { marginTop: 8 } },
          h(
            "summary",
            { style: { cursor: "pointer", color: "#9db7ff", fontSize: 12.5 } },
            "📷 صورة حقيقية للتمرين (للمرجع)"
          ),
          h(FitPic, { id, h: 170 })
        ),
      id !== "cardio" &&
        h(
          "a",
          {
            href: fitVideo(id),
            target: "_blank",
            rel: "noopener",
            style: {
              display: "inline-block",
              marginTop: 8,
              background: "#ff0033",
              color: "#fff",
              padding: "8px 14px",
              borderRadius: 12,
              fontWeight: 800,
              fontSize: 13,
              textDecoration: "none",
            },
          },
          "▶ شوف فيديو حقيقي للتمرين"
        )
    );
  }

  function FitPlayer({ sess, week, pf, hist, onClose, onDone }) {
    const [i, setI] = useState(0);
    const [s, setS] = useState(1);
    const [rest, setRest] = useState(0);
    const [t0] = useState(Date.now());
    const [fin, setFin] = useState(false);
    const [guide, setGuide] = useState(false);
    const [cd, setCd] = useState(true);
    useEffect(() => {
      const t = setTimeout(() => setCd(false), 6000);
      return () => clearTimeout(t);
    }, []);
    const recRef = useRef({});
    const list = sess.ex;
    const it = list[i];
    const ex = it && fitEx(it.id);
    const usesW = ex && (ex[3] === "db" || ex[3] === "bb" || ex[3] === "mc");
    const hs = it && hist && hist[it.id];
    const lo = it ? parseInt(String(it.reps)) || 10 : 10;
    const hi = it ? parseInt(String(it.reps).split("-")[1]) || lo : 10;
    const [kg, setKg] = useState(0);
    const [rp, setRp] = useState(0);
    useEffect(() => {
      if (!it) return;
      setKg(hs ? hs.kg : usesW ? pf.dbMax || 10 : 0);
      setRp(hs && hs.reps && hs.reps.length ? hs.reps[hs.reps.length - 1] : lo);
      setGuide(false);
    }, [i]);
    useEffect(() => {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }, []);
    useEffect(() => {
      if (rest <= 0) return;
      const t = setTimeout(() => {
        setRest((r) => {
          if (r <= 1) {
            try {
              navigator.vibrate && navigator.vibrate([200, 100, 200]);
            } catch (e) {}
          }
          return r - 1;
        });
      }, 1000);
      return () => clearTimeout(t);
    }, [rest]);
    const sets = it ? fitSets(it, i, week) : 0;
    const isT = it && /[د]|ث/.test(String(it.reps));
    const nextEx = () => {
      if (i + 1 >= list.length) setFin(true);
      else {
        setI(i + 1);
        setS(1);
        setRest(0);
      }
    };
    const doneSet = () => {
      if (isT) {
        if (s >= sets) nextEx();
        else {
          setS(s + 1);
          setRest(it.rest || 45);
        }
        return;
      }
      const r =
        recRef.current[it.id] ||
        (recRef.current[it.id] = { kg: usesW ? kg : 0, reps: [] });
      r.kg = usesW ? kg : 0;
      r.reps.push(rp);
      if (s >= sets) nextEx();
      else {
        setS(s + 1);
        setRest(it.rest || 45);
      }
    };
    const mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
    const btn = (bg) => ({
      width: "100%",
      background: bg || FW.blue,
      color: "#fff",
      border: "none",
      borderRadius: 16,
      padding: 16,
      fontSize: 17,
      fontWeight: 900,
      cursor: "pointer",
    });
    const sb2 = {
      width: 34,
      height: 34,
      borderRadius: 10,
      border: "1px solid " + FW.line,
      background: FW.card2,
      color: "#fff",
      fontSize: 18,
      cursor: "pointer",
    };
    const step = (v, set, d, mn) =>
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: 6 } },
        h(
          "button",
          {
            onClick: () => set(Math.max(mn, Math.round((v - d) * 10) / 10)),
            style: sb2,
          },
          "−"
        ),
        h(
          "div",
          {
            style: {
              minWidth: 44,
              textAlign: "center",
              fontWeight: 900,
              fontSize: 20,
            },
          },
          v
        ),
        h(
          "button",
          { onClick: () => set(Math.round((v + d) * 10) / 10), style: sb2 },
          "+"
        )
      );
    const lastTxt = hs
      ? "آخر مرة: " +
        (hs.kg ? hs.kg + " كجم × " : "") +
        (hs.reps || []).join("/")
      : "";
    const hint =
      hs && hs.reps && hs.reps.length && hs.reps.every((x) => x >= hi)
        ? usesW && hs.kg < (pf.dbMax || 10)
          ? "ممتاز! جرّب تزوّد الوزن المرة دي."
          : "وصلت للحد الأعلى — بطّئ النزول ٣ ثواني أو زوّد التكرار أو جرّب نسخة أصعب."
        : "";
    return h(
      "div",
      {
        dir: "rtl",
        style: {
          position: "fixed",
          inset: 0,
          zIndex: 90,
          background: FW.bg,
          color: "#fff",
          display: "flex",
          flexDirection: "column",
          fontFamily: "inherit",
        },
      },
      h(
        "div",
        {
          style: {
            padding: "calc(12px + env(safe-area-inset-top)) 16px 8px",
            display: "flex",
            gap: 12,
            alignItems: "center",
            maxWidth: 520,
            width: "100%",
            margin: "0 auto",
            boxSizing: "border-box",
          },
        },
        h(
          "button",
          {
            onClick: () => {
              if (confirm("تنهي التمرين من غير ما يتسجّل؟")) onClose();
            },
            style: {
              background: FW.card,
              border: "1px solid " + FW.line,
              color: "#fff",
              borderRadius: 12,
              width: 38,
              height: 38,
              fontSize: 16,
              cursor: "pointer",
            },
          },
          "✕"
        ),
        h(
          "div",
          {
            style: {
              flex: 1,
              height: 6,
              background: FW.card2,
              borderRadius: 9,
              overflow: "hidden",
            },
          },
          h("div", {
            style: {
              width: ((fin ? list.length : i) / list.length) * 100 + "%",
              height: "100%",
              background: FW.blue,
              transition: "width .3s",
            },
          })
        ),
        h(
          "span",
          { style: { fontSize: 12, color: FW.mut, fontWeight: 800 } },
          (fin ? list.length : i + 1) + "/" + list.length
        )
      ),
      fin
        ? h(
            "div",
            {
              className: "fade",
              style: {
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: 24,
                textAlign: "center",
                maxWidth: 520,
                margin: "0 auto",
              },
            },
            h("div", { style: { fontSize: 80 } }, "🏆"),
            h(
              "div",
              { style: { fontSize: 26, fontWeight: 900, margin: "8px 0" } },
              "عاش يا " + (pf.name || "بطل") + "!"
            ),
            h(
              "div",
              { style: { color: FW.mut, lineHeight: 2 } },
              "خلّصت " + list.length + " تمرين في حوالي " + mins + " دقيقة."
            ),
            h(
              "div",
              { style: { color: "#cdd6f4", marginTop: 8, fontSize: 13 } },
              "هيتأشّر في الأهداف اليومية ✅ وأوزانك هتتحفظ"
            ),
            h(
              "div",
              { style: { width: "100%", marginTop: 28 } },
              h(
                "button",
                {
                  style: btn(FW.ok),
                  onClick: () => onDone(mins, recRef.current),
                },
                "تسجيل التمرين"
              )
            )
          )
        : h(
            "div",
            {
              key: i + "-" + s + "-" + (rest > 0),
              className: "fade",
              style: {
                flex: 1,
                overflowY: "auto",
                padding: "4px 18px",
                maxWidth: 520,
                width: "100%",
                margin: "0 auto",
                boxSizing: "border-box",
                textAlign: "center",
              },
            },
            rest > 0
              ? h(
                  "div",
                  { style: { paddingTop: 10 } },
                  FIT_GENDER === "f"
                    ? h("img", {
                        src: "media/f/rest.webp",
                        alt: "",
                        style: {
                          height: 120,
                          display: "block",
                          margin: "0 auto 4px",
                        },
                      })
                    : h(FitLottie, { k: "clock", h: 80, plain: true }),
                  h(
                    "div",
                    { style: { color: FW.mut, fontWeight: 800 } },
                    "راحة"
                  ),
                  h(
                    "div",
                    {
                      style: {
                        fontSize: 88,
                        fontWeight: 900,
                        color: FW.blue2,
                        lineHeight: 1.1,
                      },
                    },
                    rest
                  ),
                  h(
                    "div",
                    {
                      style: {
                        display: "flex",
                        gap: 10,
                        margin: "10px 0 14px",
                      },
                    },
                    h(
                      "button",
                      {
                        style: Object.assign(btn(FW.card2), { flex: 1 }),
                        onClick: () => setRest((r) => r + 15),
                      },
                      "+١٥ ثانية"
                    ),
                    h(
                      "button",
                      {
                        style: Object.assign(btn(), { flex: 1 }),
                        onClick: () => setRest(0),
                      },
                      "جاهز، كمّل"
                    )
                  ),
                  h(
                    "div",
                    {
                      style: {
                        color: "#cdd6f4",
                        marginBottom: 8,
                        fontSize: 13,
                      },
                    },
                    "الجاي: السيت " + s + " من " + sets
                  ),
                  h(FitAnim, { id: it.id, h: 200 }),
                  h(
                    "div",
                    { style: { fontSize: 20, fontWeight: 900, marginTop: 8 } },
                    ex[1]
                  )
                )
              : h(
                  "div",
                  null,
                  h(
                    "div",
                    {
                      style: {
                        position: "relative",
                        maxWidth: 360,
                        margin: "0 auto",
                      },
                    },
                    h(FitAnim, { id: it.id, h: 250 }),
                    h(
                      "div",
                      {
                        style: {
                          position: "absolute",
                          top: 8,
                          right: 8,
                          background: "rgba(10,17,40,.88)",
                          borderRadius: 12,
                          padding: "4px 8px",
                          textAlign: "center",
                        },
                      },
                      h(BodyFig, { hl: [ex[2]], h: 70 }),
                      h(
                        "div",
                        {
                          style: {
                            fontSize: 10,
                            color: FW.blue2,
                            fontWeight: 800,
                          },
                        },
                        FIT_MN[ex[2]] || "كارديو"
                      )
                    )
                  ),
                  h(
                    "div",
                    {
                      style: {
                        fontSize: 23,
                        fontWeight: 900,
                        margin: "10px 0 8px",
                        lineHeight: 1.5,
                      },
                    },
                    ex[1]
                  ),
                  h(
                    "div",
                    {
                      style: {
                        display: "flex",
                        gap: 10,
                        justifyContent: "center",
                        marginBottom: 10,
                      },
                    },
                    h(
                      "div",
                      {
                        style: {
                          background: FW.card,
                          borderRadius: 14,
                          padding: "8px 16px",
                          border: "1px solid " + FW.line,
                        },
                      },
                      h(
                        "div",
                        { style: { fontSize: 11, color: FW.mut } },
                        "السيت"
                      ),
                      h(
                        "div",
                        { style: { fontSize: 20, fontWeight: 900 } },
                        s + "/" + sets
                      )
                    ),
                    h(
                      "div",
                      {
                        style: {
                          background: FW.card,
                          borderRadius: 14,
                          padding: "8px 16px",
                          border: "1px solid " + FW.line,
                        },
                      },
                      h(
                        "div",
                        { style: { fontSize: 11, color: FW.mut } },
                        "المطلوب"
                      ),
                      h(
                        "div",
                        { style: { fontSize: 20, fontWeight: 900 } },
                        it.reps
                      )
                    )
                  ),
                  !isT &&
                    h(
                      "div",
                      {
                        style: {
                          display: "flex",
                          gap: 18,
                          justifyContent: "center",
                          alignItems: "center",
                          background: FW.card,
                          border: "1px solid " + FW.line,
                          borderRadius: 16,
                          padding: 10,
                          marginBottom: 8,
                        },
                      },
                      usesW &&
                        h(
                          "div",
                          null,
                          h(
                            "div",
                            {
                              style: {
                                fontSize: 11,
                                color: FW.mut,
                                marginBottom: 2,
                              },
                            },
                            "الوزن (كجم)"
                          ),
                          step(kg, setKg, 2.5, 0)
                        ),
                      h(
                        "div",
                        null,
                        h(
                          "div",
                          {
                            style: {
                              fontSize: 11,
                              color: FW.mut,
                              marginBottom: 2,
                            },
                          },
                          "عملت كام تكرار"
                        ),
                        step(rp, setRp, 1, 1)
                      )
                    ),
                  lastTxt &&
                    h(
                      "div",
                      { style: { fontSize: 12, color: FW.mut } },
                      lastTxt
                    ),
                  hint &&
                    h(
                      "div",
                      {
                        style: {
                          fontSize: 12.5,
                          color: "#86efac",
                          margin: "3px 0",
                        },
                      },
                      "💡 " + hint
                    ),
                  h(
                    "div",
                    {
                      style: {
                        background: FW.card,
                        border: "1px solid " + FW.line,
                        borderRadius: 16,
                        padding: "10px 12px",
                        textAlign: "right",
                        marginTop: 6,
                      },
                    },
                    h(
                      "div",
                      {
                        style: {
                          fontWeight: 900,
                          fontSize: 13,
                          color: FW.blue2,
                          marginBottom: 4,
                        },
                      },
                      "إزاي تعمله؟"
                    ),
                    (FIT_STEPS_AR[FIT_MAP[it.id] || "stand"] || []).map(
                      (t, q) =>
                        h(
                          "div",
                          {
                            key: q,
                            style: {
                              display: "flex",
                              gap: 8,
                              margin: "5px 0",
                              fontSize: 13,
                              lineHeight: 1.7,
                            },
                          },
                          h(
                            "span",
                            {
                              style: {
                                width: 20,
                                height: 20,
                                borderRadius: 99,
                                background: FW.blue,
                                color: "#fff",
                                fontSize: 11,
                                fontWeight: 900,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                                marginTop: 2,
                              },
                            },
                            q + 1
                          ),
                          h("span", null, t)
                        )
                    ),
                    FIT_MIST[FIT_MAP[it.id]] &&
                      h(
                        "div",
                        {
                          style: {
                            fontSize: 12,
                            color: "#fbbf24",
                            marginTop: 4,
                          },
                        },
                        "⚠️ " + FIT_MIST[FIT_MAP[it.id]]
                      ),
                    it.id !== "cardio" &&
                      h(
                        "a",
                        {
                          href: fitVideo(it.id),
                          target: "_blank",
                          rel: "noopener",
                          style: {
                            display: "inline-block",
                            marginTop: 6,
                            color: "#ff6b81",
                            fontWeight: 800,
                            fontSize: 12.5,
                            textDecoration: "none",
                          },
                        },
                        "▶ شوف فيديو حقيقي"
                      )
                  ),
                  list[i + 1] &&
                    h(
                      "div",
                      {
                        style: {
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          marginTop: 10,
                          padding: "8px 10px",
                          background: FW.card,
                          borderRadius: 14,
                          border: "1px solid " + FW.line,
                          textAlign: "right",
                        },
                      },
                      h(FitAnim, { id: list[i + 1].id, sm: 46 }),
                      h(
                        "div",
                        { style: { flex: 1 } },
                        h(
                          "div",
                          { style: { fontSize: 11, color: FW.mut } },
                          "التمرين الجاي"
                        ),
                        h(
                          "div",
                          { style: { fontWeight: 800, fontSize: 13.5 } },
                          fitEx(list[i + 1].id)[1]
                        )
                      )
                    )
                )
          ),
      cd &&
        h(
          "div",
          {
            style: {
              position: "absolute",
              inset: 0,
              zIndex: 5,
              background: FW.bg,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
            },
          },
          h(
            "div",
            { style: { fontWeight: 900, fontSize: 20 } },
            "جهّز نفسك 💪"
          ),
          h(FitLottie, {
            k: "go",
            h: 260,
            loop: false,
            plain: true,
            onDone: () => setCd(false),
          }),
          h(
            "button",
            {
              onClick: () => setCd(false),
              style: {
                background: "none",
                border: "1px solid " + FW.line,
                color: FW.mut,
                borderRadius: 12,
                padding: "8px 18px",
                fontWeight: 800,
                cursor: "pointer",
              },
            },
            "ابدأ فورًا"
          )
        ),
      !fin &&
        rest <= 0 &&
        h(
          "div",
          {
            style: {
              padding: "8px 18px calc(12px + env(safe-area-inset-bottom))",
              maxWidth: 520,
              width: "100%",
              margin: "0 auto",
              boxSizing: "border-box",
              display: "grid",
              gap: 6,
            },
          },
          h("button", { style: btn(), onClick: doneSet }, "خلّصت السيت ✓"),
          h(
            "button",
            {
              onClick: nextEx,
              style: {
                background: "none",
                border: "none",
                color: FW.mut,
                fontWeight: 800,
                cursor: "pointer",
                padding: 4,
              },
            },
            "تخطّي التمرين ⏭"
          )
        )
    );
  }

  // ══════════════════════════════════════════════════════════════
  // مدرّبي — أيقونات SVG (بدل الإيموجي) + حلقة تقدّم
  // ══════════════════════════════════════════════════════════════
  const FIT_ICO = {
    calendar: ["M8 2v4M16 2v4", "M3.5 6.5h17v14h-17z", "M3.5 11h17"],
    list: ["M9 6h11M9 12h11M9 18h11", "M4.2 6h.01M4.2 12h.01M4.2 18h.01"],
    utensils: [
      "M6 3v6.5a2 2 0 004 0V3",
      "M8 11.5V21",
      "M16.5 3c-1.7 2.1-2.6 4-2.6 6.4 0 1.6 1.2 2.9 2.6 2.9s2.6-1.3 2.6-2.9C19.1 7 18.2 5.1 16.5 3z",
      "M16.5 12.3V21",
    ],
    route: [
      "M4.5 19.5a2 2 0 100-4 2 2 0 000 4z",
      "M19.5 8.5a2 2 0 100-4 2 2 0 000 4z",
      "M6.5 15.5V9a3 3 0 013-3h8",
    ],
    chart: ["M18 20V10M12 20V4M6 20v-6"],
    play: ["M8.5 4.5l10.5 7.5-10.5 7.5z"],
    clock: ["M12 21a9 9 0 100-18 9 9 0 000 18z", "M12 7.3V12l3.2 2.1"],
    dumbbell: ["M6.5 6v12M17.5 6v12M3 9.5v5M21 9.5v5M6.5 12h11"],
    check: ["M20 6.5L9.2 17.3 4 12.1"],
    chevron: ["M14.5 6l-6 6 6 6"],
    plus: ["M12 5v14M5 12h14"],
    droplet: ["M12 3l5.2 5.4a7.4 7.4 0 11-10.4 0z"],
    spark: [
      "M12 3l1.7 4.6L18 9.3l-4.3 1.7L12 15.6l-1.7-4.6L6 9.3l4.3-1.7L12 3z",
      "M18.6 15.6l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7.7-1.9z",
    ],
    bolt: ["M13.2 2L4 14h6.8L9.8 22 20 9.8h-7L13.2 2z"],
    flame: [
      "M12 22c3.9 0 6.5-2.6 6.5-6.2C18.5 11.2 12 4.5 12 4.5S5.5 11.2 5.5 15.8C5.5 19.4 8.1 22 12 22z",
      "M12 22c1.8 0 3-1.3 3-3 0-2.1-3-5-3-5s-3 2.9-3 5c0 1.7 1.2 3 3 3z",
    ],
    sun: [
      "M12 17a5 5 0 100-10 5 5 0 000 10z",
      "M12 1.6v2.4M12 20v2.4M2.6 12H1M23 12h-1.6M5.6 5.6L3.9 3.9M20.1 20.1l-1.7-1.7M18.4 5.6l1.7-1.7M3.9 20.1l1.7-1.7",
    ],
    moon: ["M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"],
    ruler: [
      "M3.2 15.6L15.6 3.2l5.2 5.2L8.4 20.8z",
      "M7.6 11.2l2 2M10.6 8.2l2 2M13.6 5.2l2 2",
    ],
    scale: [
      "M12 3.2v2.6",
      "M5 6.4h14l2 6.4H3l2-6.4z",
      "M8 20.8h8",
      "M12 12.8v8",
    ],
    trophy: [
      "M8.2 3.5h7.6v5.2a3.8 3.8 0 01-7.6 0V3.5z",
      "M6 4.2H3.4v1.5a3.4 3.4 0 003.3 3.4M18 4.2h2.6v1.5a3.4 3.4 0 01-3.3 3.4",
      "M9.6 20.5h4.8M12 12.5v8",
    ],
    bell: [
      "M18 8.6a6 6 0 10-12 0c0 6.4-2.5 7.9-2.5 7.9h17S18 15 18 8.6",
      "M13.7 20.4a2 2 0 01-3.4 0",
    ],
    backpack: [
      "M6.6 8.6a5.4 5.4 0 0110.8 0V19a2 2 0 01-2 2H8.6a2 2 0 01-2-2z",
      "M9.6 8.6h4.8",
      "M9.4 13.2h5.2",
    ],
    pencil: [
      "M12.4 20.6h8.6",
      "M16.6 3.6a2.1 2.1 0 013 3L7.2 19.2l-4.1 1.1 1.1-4.1z",
    ],
    refresh: ["M20.6 12a8.6 8.6 0 11-2.9-6.4", "M20.6 3.2v6h-6"],
    info: ["M12 21a9 9 0 100-18 9 9 0 000 18z", "M12 16.6v-5.1M12 8.1h.01"],
    send: ["M21.4 2.6L11 13", "M21.4 2.6l-6.7 18.8-3.7-8.4-8.4-3.7 18.8-6.7z"],
    target: [
      "M12 21a9 9 0 100-18 9 9 0 000 18z",
      "M12 16.4a4.4 4.4 0 100-8.8 4.4 4.4 0 000 8.8z",
      "M12 13.4a1.4 1.4 0 100-2.8 1.4 1.4 0 000 2.8z",
    ],
    weight: [
      "M6.6 8h10.8l2.2 12.4H4.4z",
      "M9.4 8a2.6 2.6 0 015.2 0",
      "M12 12.4v2.2",
    ],
    apple: [
      "M12 8.4c-1.4-2.2-4-2.4-5.4-.8-1.6 1.8-1 5.6 1 8.6 1.2 1.8 2.4 2.4 3.4 1.9.7-.3 1.3-.3 2 0 1 .5 2.2-.1 3.4-1.9 2-3 2.6-6.8 1-8.6-1.4-1.6-4-1.4-5.4.8z",
      "M12 8.4V5.6c0-1.2.8-2.2 2-2.4",
    ],
    push: ["M3 12h18", "M8.5 7.5L4 12l4.5 4.5", "M15.5 7.5L20 12l-4.5 4.5"],
    pull: [
      "M2.5 12h4.5",
      "M17 12h4.5",
      "M11 7.2L6.8 12l4.2 4.8",
      "M13 7.2L17.2 12 13 16.8",
    ],
    squat: ["M12 3v10.5", "M8 10l4 4 4-4", "M4 20.5h16"],
    hinge: ["M5.5 20.5V10", "M5.5 10L16 4.5", "M5.5 20.5h14"],
    lunge: ["M12 2.8v5.2", "M12 8l-5 6.2v6", "M12 8l5 6.2v6"],
    core: ["M3 13.5h18", "M6.5 13.5v6", "M17.5 13.5v6", "M3 13.5L8 9"],
    cardio: ["M2 12h4.2l2.6-6.5 4.4 13 2.6-6.5H22"],
    stretch: [
      "M12 3.4v17.2",
      "M8.6 6.8L12 3.4l3.4 3.4",
      "M8.6 17.2L12 20.6l3.4-3.4",
    ],
    stretch2: ["M5 19.6h14", "M5 19.6L11.2 8", "M11.2 8h6.6"],
    calf: ["M4 20.6h16", "M12 20.6V10.2", "M8.8 13.4L12 10.2l3.2 3.2"],
  };
  function FitIco({ n, s, c, w }) {
    const d = FIT_ICO[n] || FIT_ICO.info;
    return h(
      "svg",
      {
        width: s || 18,
        height: s || 18,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: c || "currentColor",
        strokeWidth: w || 1.9,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        style: { flexShrink: 0, display: "block" },
        "aria-hidden": "true",
      },
      d.map((p, i) =>
        h("path", {
          key: i,
          d: p,
          fill: n === "play" ? c || "currentColor" : "none",
        })
      )
    );
  }
  const FIT_MOVE = {
    push: [
      "pushup",
      "pushup_wide",
      "dbpress",
      "dbfly",
      "bench",
      "cablefly",
      "pikepush",
      "dbohp",
      "lateral",
      "ohp",
      "machshoulder",
      "diamond",
      "benchdip",
      "dbext",
      "skull",
      "pushdown",
    ],
    pull: [
      "bwrow",
      "superman",
      "dbrow",
      "pullup",
      "bbrow",
      "latpull",
      "bwcurl",
      "dbcurl",
      "hammer",
      "bbcurl",
      "cablecurl",
      "shrug",
      "bbshrug",
      "ytraise",
      "hang",
      "wristcurl",
    ],
    squat: [
      "squat",
      "goblet",
      "bbsquat",
      "legpress",
      "legext",
      "calfraise",
      "dbcalf",
      "machcalf",
      "wallsit",
      "dbsumo",
    ],
    hinge: [
      "bridge1",
      "dbrdl",
      "bbrdl",
      "legcurl",
      "glutebridge",
      "donkey",
      "dbthrust",
      "hipthrust",
    ],
    lunge: ["lunge", "dblunge"],
    core: [
      "crunch",
      "plank",
      "legraise",
      "bicycle",
      "cablecrunch",
      "birddog",
      "deadbug",
      "vsit",
      "mountain",
      "plankleg",
      "cobra",
      "handwalk",
    ],
    cardio: ["cardio", "rope", "march"],
  };
  const FIT_MOVE_BY_MUS = {
    chest: "push",
    triceps: "push",
    shoulders: "push",
    back: "pull",
    biceps: "pull",
    traps: "pull",
    forearms: "pull",
    quads: "squat",
    calves: "squat",
    hams: "hinge",
    glutes: "hinge",
    abs: "core",
  };
  function fitMove(id) {
    const k = String(id),
      e = FIT_EXB[k];
    if (/^wu_/.test(k)) return "sun";
    if (k === "cd_ham" || k === "cd_spine" || k === "cd_child")
      return "stretch2";
    if (/^cd_/.test(k)) return "stretch";
    if (k === "mountain") return "cardio";
    if (e && e[2] === "calves") return "calf";
    for (const mv in FIT_MOVE) if (FIT_MOVE[mv].indexOf(k) >= 0) return mv;
    return (e && FIT_MOVE_BY_MUS[e[2]]) || "core";
  }
  function FitExTile({ id, s: sz }) {
    const z = sz || 42;
    return h(
      "div",
      {
        style: {
          width: z,
          height: z,
          borderRadius: 12,
          background: "var(--card2)",
          border: "1px solid var(--line)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--accent)",
          flexShrink: 0,
        },
      },
      h(FitIco, { n: fitMove(id), s: Math.round(z * 0.52), w: 2 })
    );
  }
  function FitRing({ pct, size, color, track }) {
    const z = size || 46,
      r = (z - 7) / 2,
      C = 2 * Math.PI * r,
      p = clamp(pct || 0, 0, 100);
    return h(
      "svg",
      {
        width: z,
        height: z,
        viewBox: "0 0 " + z + " " + z,
        style: { flexShrink: 0, display: "block" },
      },
      h("circle", {
        cx: z / 2,
        cy: z / 2,
        r: r,
        fill: "none",
        stroke: track || "var(--card2)",
        strokeWidth: 5,
      }),
      h("circle", {
        cx: z / 2,
        cy: z / 2,
        r: r,
        fill: "none",
        stroke: color || "var(--accent)",
        strokeWidth: 5,
        strokeLinecap: "round",
        strokeDasharray: C,
        strokeDashoffset: C * (1 - p / 100),
        transform: "rotate(-90 " + z / 2 + " " + z / 2 + ")",
        style: { transition: "stroke-dashoffset .5s" },
      })
    );
  }

  function FitModule({ prof, go }) {
    const { get, set } = useData();
    const fit = get("fit", null);
    const [wiz, setWiz] = useState(false);
    const [tab, setTab] = useState("today");
    const [play, setPlay] = useState(null);
    useNavTo("fit", (sub) => {
      setPlay(null);
      setTab(sub || "today");
      window.scrollTo(0, 0);
    });
    const [mday, setMday] = useState(fitDayIdx());
    const [open, setOpen] = useState(null);
    const [aiTxt, setAiTxt] = useState("");
    const [aiBusy, setAiBusy] = useState(false);
    const [sheet, setSheet] = useState(null);
    const [dr, setDr] = useState(null);
    const [mf, setMf] = useState({ waist: "", chest: "", arm: "" });
    const [toast, toastNode] = useToast();
    const wEntries = ((get("weight", { entries: [] }) || {}).entries || [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));
    const lastW = wEntries.length ? wEntries[wEntries.length - 1].kg : null;
    const pf = fit && fit.pf,
      plan = fit && fit.plan;
    FIT_CHAR = (fit && fit.char) || "human";
    FIT_GENDER = (fit && fit.pf && fit.pf.gender) || "m";
    // ربط الميزان: تغيّر الوزن يعدّل الخطة
    useEffect(() => {
      if (!pf || !plan || !lastW) return;
      const a = fitAdapt(pf, plan, lastW);
      if (!a) return;
      const np = fitBuildPlan(
        Object.assign({}, pf, { weight: lastW }),
        a.cardio
      );
      np.start = plan.start;
      np.refKg = lastW;
      np.ver = (plan.ver || 1) + 1;
      set("fit", (d) =>
        Object.assign({}, d, {
          plan: np,
          adj: a.adj,
          adapt: a,
          pf: Object.assign({}, d.pf, { weight: lastW }),
        })
      );
    }, [lastW, !!plan]);
    useEffect(() => {
      if (pf) fitSchedule(pf);
    }, [pf && JSON.stringify(pf.days)]);
    const finish = (p) => {
      const np = fitBuildPlan(p, false);
      set("fit", {
        pf: p,
        plan: np,
        log: (fit && fit.log) || {},
        adj: 0,
        adapt: null,
      });
      if (!wEntries.length)
        set("weight", (d) =>
          Object.assign({}, d || {}, {
            entries: [
              ...((d && d.entries) || []),
              {
                id: uid8(),
                date: todayStr(),
                kg: p.weight,
                note: "من مدرّبي",
                photo: null,
              },
            ],
          })
        );
      if (!prof.heightCm)
        set("profile", (d) =>
          Object.assign({}, d || {}, { heightCm: p.height })
        );
      setWiz(false);
      setTab("today");
    };
    if (wiz || !fit || !pf || !plan)
      return h(FitWizard, {
        initial: pf ? Object.assign({}, pf, { unit: "kg" }) : null,
        defaultName: prof.name,
        onExit: () => {
          if (wiz) setWiz(false);
          else go("home");
        },
        onFinish: finish,
      });
    const onDays = pf.days
      .filter((x) => x.on)
      .map((x) => x.i)
      .sort((a, b) => a - b);
    const log = fit.log || {};
    const today = todayStr();
    const wk = fitWeekNo(plan);
    const ph = fitPhase(Math.min(wk, 12));
    const kgNow = lastW || pf.weight;
    const nut = fitNutrition(pf, kgNow, fit.adj || 0);
    const sIdx = (d) => {
      const k = onDays.indexOf(d);
      return k < 0 ? -1 : k % plan.sessions.length;
    };
    const todayS = sIdx(fitDayIdx());
    const doneToday = !!log[today];
    const nextTrain = (() => {
      for (let k = 1; k <= 7; k++) {
        const dt = new Date();
        dt.setDate(dt.getDate() + k);
        if (onDays.includes(fitDayIdx(dt))) return FIT_DAYS[fitDayIdx(dt)];
      }
      return "";
    })();
    const complete = (si, mins, rec) => {
      set("fit", (d) =>
        Object.assign({}, d, {
          hist: Object.assign(
            {},
            (d && d.hist) || {},
            Object.fromEntries(
              Object.entries(rec || {}).map(([k, v]) => [
                k,
                { kg: v.kg, reps: v.reps, at: today },
              ])
            )
          ),
          log: Object.assign({}, (d && d.log) || {}, {
            [today]: {
              s: si,
              name: plan.sessions[si].name,
              min: mins,
              n: plan.sessions[si].ex.length,
            },
          }),
        })
      );
      dailyTick(set, today, (x) => nzAr(x.t).includes("تمرين"));
      setPlay(null);
      toast("اتسجّل التمرين وتأشّر في الأهداف اليومية ✅");
    };
    const dates = Object.keys(log).sort();
    const total = dates.length;
    const streak = (() => {
      let n = 0;
      const dt = new Date();
      const key = (x) =>
        x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate());
      if (!log[key(dt)]) dt.setDate(dt.getDate() - 1);
      for (let g = 0; g < 400; g++) {
        if (key(dt) < plan.start) break;
        if (log[key(dt)]) n++;
        else if (onDays.includes(fitDayIdx(dt))) break;
        dt.setDate(dt.getDate() - 1);
      }
      return n;
    })();
    const last7 = [...Array(7)].map((_, k) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - (6 - k));
      const key =
        dt.getFullYear() +
        "-" +
        pad(dt.getMonth() + 1) +
        "-" +
        pad(dt.getDate());
      return {
        k: FIT_DAYS[fitDayIdx(dt)].slice(0, 3),
        on: !!log[key],
        plan: onDays.includes(fitDayIdx(dt)),
      };
    });
    const weekDone = last7.filter((x) => x.on).length;
    const minTot = dates.reduce((a, k) => a + (log[k].min || 0), 0);
    const card = (children, st) =>
      h(
        "div",
        {
          className: "card",
          style: Object.assign({ marginBottom: 12 }, st || {}),
        },
        children
      );
    const sec = (t, n) =>
      h(
        "div",
        { className: "fx-sec" },
        h("span", null, t),
        n != null
          ? h("span", { className: "fx-num", style: { opacity: 0.85 } }, n)
          : null,
        h("em", null)
      );
    const tile = (icon, color, value, label) =>
      h(
        "div",
        { className: "fx-tile" },
        h(
          "div",
          {
            style: { display: "flex", justifyContent: "center", color: color },
          },
          h(FitIco, { n: icon, s: 17 })
        ),
        h("b", null, value),
        h("span", null, label)
      );
    const exGroup = (id) =>
      /^wu_/.test(String(id))
        ? "warm"
        : /^cd_/.test(String(id))
        ? "cool"
        : id === "cardio" || id === "rope"
        ? "cardio"
        : "main";
    const GRP = {
      warm: "إحماء",
      main: "التمرين الأساسي",
      cardio: "كارديو",
      cool: "إطالة وتهدئة",
    };
    const DSHORT = ["سبت", "أحد", "اثن", "ثلا", "أرب", "خمي", "جمع"];
    const rng = (a, b) => h("span", { className: "fx-num" }, a + "–" + b);
    const dayOn = (i) => (pf.days.find((x) => x.i === i) || {}).on;
    const dayTime = (i) => {
      const d = pf.days.find((x) => x.i === i) || {};
      return d.on ? d.time || "" : "";
    };
    const dayTile = (i, done, planned, time, isToday) =>
      h(
        "div",
        { key: i, className: "fx-day" },
        h(
          "b",
          {
            className:
              (done ? "on" : "") + (planned && !done ? " planned" : ""),
            style: isToday ? { boxShadow: "0 0 0 2px var(--accent2)" } : null,
          },
          DSHORT[i] || ""
        ),
        h(
          "i",
          null,
          done
            ? h(
                "span",
                {
                  style: {
                    display: "flex",
                    justifyContent: "center",
                    color: "var(--ok)",
                  },
                },
                h(FitIco, { n: "check", s: 11 })
              )
            : planned
            ? time || "تمرين"
            : "راحة"
        )
      );
    const grouped = (list) => {
      const m = {};
      list.forEach((it, i) => {
        const g = exGroup(it.id);
        (m[g] = m[g] || []).push({ it, i });
      });
      return ["warm", "main", "cardio", "cool"]
        .filter((g) => m[g])
        .map((g) => ({ g, rows: m[g] }));
    };
    const exRow = (it, idx, sess) => {
      const e = fitEx(it.id) || FIT_CARDIO;
      const o = open === sess + "-" + idx;
      return h(
        "div",
        { key: sess + "-" + idx },
        h(
          "div",
          {
            className: "fx-row",
            onClick: () => setOpen(o ? null : sess + "-" + idx),
          },
          h(
            "div",
            { className: "fx-ix" },
            h("span", { className: "fx-num" }, idx + 1)
          ),
          h("div", { className: "fx-etile" }, h(FitPic, { id: it.id, sm: 44 })),
          h(
            "div",
            {
              style: {
                flex: 1,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 2,
              },
            },
            h("div", { className: "fx-name" }, e[1]),
            h(
              "div",
              { className: "fx-meta" },
              h("span", null, (FIT_MN[e[2]] || "كارديو") + " · "),
              h(
                "span",
                { className: "fx-num" },
                fitSets(it, idx, Math.min(wk, 12)) + " × " + it.reps
              )
            )
          ),
          h(
            "span",
            {
              style: {
                color: "var(--muted)",
                transition: "transform .2s",
                transform: o ? "rotate(-90deg)" : "none",
                width: 16,
                display: "flex",
                flexShrink: 0,
              },
            },
            h(FitIco, { n: "chevron", s: 16 })
          )
        ),
        o &&
          h(
            "div",
            {
              style: {
                background: "#0a1128",
                borderRadius: 14,
                padding: 10,
                margin: "2px 0 8px",
                color: "#fff",
              },
              onClick: (ev) => ev.stopPropagation(),
            },
            h(FitInfo, { id: it.id })
          )
      );
    };
    const weekStrip = () =>
      h(
        "div",
        { className: "fx-week" },
        FIT_DAYS.map((n, k) =>
          dayTile(
            k,
            !!log[weekDatesFor(0)[k]],
            dayOn(k),
            dayTime(k),
            k === fitDayIdx()
          )
        )
      );
    const weekDoneCal = weekDatesFor(0).filter((d) => !!log[d]).length;
    const noData = total === 0;
    const tabs = [
      ["today", "اليوم", "calendar"],
      ["plan", "الخطة", "list"],
      ["meals", "الأكل", "utensils"],
      ["walk", "المشي", "route"],
      ["prog", "تقدّمي", "chart"],
    ];
    let body;
    if (tab === "today") {
      const sess = todayS >= 0 ? plan.sessions[todayS] : null;
      const moves = sess ? sess.ex.length : 0;
      const mins = sess ? Math.round(sess.ex.length * 5.5) : 0;
      const showImg = (todayS >= 0 && !doneToday) || FIT_GENDER === "f";
      const heroImg = showImg
        ? todayS >= 0 && !doneToday
          ? FIT_GENDER === "f"
            ? "media/f/run.webp"
            : "media/sprint.webp"
          : "media/f/rest.webp"
        : null;
      body = h(
        "div",
        { className: "fade" },
        h(
          "div",
          { className: "fx-hero" },
          h(
            "div",
            { style: { display: "flex", alignItems: "flex-start", gap: 10 } },
            h(
              "div",
              { style: { flex: 1, minWidth: 0 } },
              h(
                "div",
                { className: "fx-hbadge" },
                h(FitIco, { n: "calendar", s: 12 }),
                h(
                  "span",
                  { className: "fx-num" },
                  "الأسبوع " + Math.min(wk, 12)
                ),
                h("span", null, " · " + ph[0])
              ),
              h(
                "div",
                { className: "fx-htitle" },
                doneToday
                  ? "خلّصت تمرين النهارده"
                  : sess
                  ? sess.name
                  : "يوم راحة"
              ),
              h(
                "div",
                {
                  style: {
                    fontSize: 12,
                    fontWeight: 700,
                    color: "rgba(255,255,255,.66)",
                    marginTop: 3,
                    lineHeight: 1.7,
                  },
                },
                doneToday
                  ? "اتسجّل " +
                      log[today].n +
                      " حركة في " +
                      log[today].min +
                      " دقيقة"
                  : sess
                  ? ph[1]
                  : "الراحة جزء من البناء · تمرينك الجاي " + nextTrain
              )
            ),
            heroImg
              ? h("img", { src: heroImg, alt: "", className: "fx-thumb" })
              : h(
                  "div",
                  {
                    style: {
                      width: 46,
                      height: 46,
                      borderRadius: 13,
                      background: "rgba(76,214,160,.18)",
                      border: "1px solid rgba(76,214,160,.45)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    },
                  },
                  h(FitIco, { n: "check", s: 24, c: "#7ff0c0" })
                )
          ),
          h(
            "div",
            { className: "fx-hmeta" },
            h(
              "span",
              { className: "fx-hpill" },
              h(FitIco, { n: "clock", s: 13 }),
              h("span", { className: "fx-num" }, "≈ " + mins + " دقيقة")
            ),
            h(
              "span",
              { className: "fx-hpill" },
              h(FitIco, { n: "dumbbell", s: 13 }),
              h("span", { className: "fx-num" }, moves + " حركة")
            )
          ),
          h(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 12,
              },
            },
            h(FitRing, {
              pct: (Math.min(wk, 12) / 12) * 100,
              size: 38,
              color: "#e8bf6a",
              track: "rgba(255,255,255,.16)",
            }),
            h(
              "div",
              { style: { flex: 1, minWidth: 0 } },
              h(
                "div",
                {
                  style: {
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: "rgba(255,255,255,.72)",
                  },
                },
                "تقدّم الدورة · " + ph[0]
              ),
              h(
                "div",
                {
                  style: {
                    height: 6,
                    borderRadius: 99,
                    background: "rgba(255,255,255,.15)",
                    marginTop: 5,
                    overflow: "hidden",
                  },
                },
                h("div", {
                  style: {
                    width: clamp((Math.min(wk, 12) / 12) * 100, 3, 100) + "%",
                    height: "100%",
                    borderRadius: 99,
                    background: "linear-gradient(90deg,#e8bf6a,#d9a441)",
                  },
                })
              )
            ),
            h(
              "div",
              {
                style: {
                  fontSize: 11,
                  fontWeight: 800,
                  color: "rgba(255,255,255,.8)",
                },
              },
              h("span", { className: "fx-num" }, Math.min(wk, 12) + "/12")
            )
          ),
          !doneToday &&
            h(
              "button",
              {
                className: "fx-cta",
                onClick: () =>
                  setPlay(
                    todayS >= 0
                      ? todayS
                      : Math.max(
                          0,
                          onDays.length
                            ? sIdx(
                                onDays.find((d) => d > fitDayIdx()) ?? onDays[0]
                              )
                            : 0
                        )
                  ),
              },
              h(FitIco, { n: "play", s: 16 }),
              todayS >= 0 ? "ابدأ التمرين" : "تمرّن النهارده كمان"
            )
        ),
        fit.adapt &&
          h(
            "div",
            {
              className: "card",
              style: {
                marginBottom: 12,
                borderColor: "var(--accent)",
                display: "flex",
                gap: 10,
              },
            },
            h(
              "span",
              { style: { color: "var(--accent)", marginTop: 1 } },
              h(FitIco, { n: "scale", s: 20 })
            ),
            h(
              "div",
              { style: { flex: 1, minWidth: 0 } },
              h(
                "div",
                { style: { fontWeight: 900, fontSize: 13 } },
                "الخطة اتعدّلت حسب وزنك"
              ),
              h(
                "div",
                {
                  style: {
                    fontSize: 12.5,
                    lineHeight: 1.8,
                    color: "var(--muted)",
                    marginTop: 2,
                  },
                },
                fit.adapt.note
              ),
              h(
                "div",
                {
                  style: { fontSize: 11, color: "var(--muted)", marginTop: 4 },
                },
                "سعراتك دلوقتي " + nut.kcal + " سعر/يوم"
              )
            )
          ),
        h(
          "div",
          { className: "fx-tiles", style: { marginBottom: noData ? 6 : 12 } },
          tile("flame", "#e08a3c", noData ? "—" : streak, "سلسلة الالتزام"),
          tile(
            "check",
            "var(--ok)",
            weekDoneCal + "/" + onDays.length,
            "الأسبوع ده"
          ),
          tile(
            "weight",
            "var(--accent2)",
            kgNow ? fmt(kgNow, 1) : "—",
            "وزنك (كجم)"
          )
        ),
        noData &&
          h(
            "div",
            {
              style: {
                display: "flex",
                gap: 7,
                alignItems: "flex-start",
                fontSize: 11.5,
                color: "var(--muted)",
                margin: "0 2px 12px",
                lineHeight: 1.7,
              },
            },
            h(
              "span",
              { style: { marginTop: 2 } },
              h(FitIco, { n: "info", s: 13 })
            ),
            "لسه مفيش تمارين متسجّلة — أول ما تخلّص تمرين هتظهر أرقامك وسلسلتك هنا."
          ),
        card(
          h(
            "div",
            null,
            h(
              "div",
              {
                style: {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 10,
                },
              },
              h(
                "div",
                { style: { fontWeight: 900, fontSize: 13.5 } },
                "أيام الأسبوع"
              ),
              h(
                "span",
                { className: "fx-chip" },
                h(FitIco, { n: "dumbbell", s: 11 }),
                h(
                  "span",
                  { className: "fx-num" },
                  weekDoneCal + "/" + onDays.length
                )
              )
            ),
            weekStrip()
          )
        ),
        todayS >= 0 &&
          !doneToday &&
          card(
            h(
              "div",
              null,
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 2,
                  },
                },
                h(
                  "div",
                  { style: { fontWeight: 900, fontSize: 14.5 } },
                  "تمارين النهارده"
                ),
                h(
                  "span",
                  { className: "fx-chip" },
                  h("span", { className: "fx-num" }, moves + " حركة")
                )
              ),
              grouped(plan.sessions[todayS].ex).map((gp) =>
                h(
                  "div",
                  { key: gp.g },
                  sec(GRP[gp.g], gp.rows.length),
                  gp.rows.map((r) => exRow(r.it, r.i, "t"))
                )
              )
            )
          )
      );
    } else if (tab === "plan") {
      body = h(
        "div",
        { className: "fade" },
        card(
          h(
            "div",
            null,
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: 12 } },
              h(
                "div",
                { style: { flex: 1, minWidth: 0 } },
                h(
                  "div",
                  {
                    style: {
                      fontSize: 11.5,
                      fontWeight: 800,
                      color: "var(--muted)",
                    },
                  },
                  "خطتك · 12 أسبوع"
                ),
                h(
                  "div",
                  { style: { fontSize: 17, fontWeight: 900, marginTop: 2 } },
                  "الأسبوع " + Math.min(wk, 12) + " · " + ph[0]
                ),
                h(
                  "div",
                  {
                    style: {
                      fontSize: 11.5,
                      color: "var(--muted)",
                      marginTop: 3,
                    },
                  },
                  h(
                    "span",
                    { className: "fx-num" },
                    onDays.length + " أيام في الأسبوع"
                  )
                )
              ),
              h(FitRing, {
                pct: (Math.min(wk, 12) / 12) * 100,
                size: 50,
                color: "var(--accent)",
              })
            ),
            h(
              "div",
              {
                style: {
                  fontSize: 12.5,
                  color: "var(--muted)",
                  lineHeight: 1.85,
                  margin: "10px 0",
                },
              },
              "أسبوع ",
              rng(1, 4),
              " تأسيس • ",
              rng(5, 8),
              " بناء (سيت زيادة في أول تمرينين) • ",
              rng(9, 12),
              " تكثيف.",
              wk > 12 ? " خلّصت الدورة، جدّد الخطة!" : ""
            ),
            weekStrip()
          )
        ),
        plan.note &&
          card(
            h(
              "div",
              { style: { display: "flex", gap: 10 } },
              h(
                "span",
                { style: { color: "var(--accent)", marginTop: 1 } },
                h(FitIco, { n: "target", s: 19 })
              ),
              h(
                "div",
                {
                  style: {
                    fontSize: 12.5,
                    lineHeight: 1.9,
                    color: "var(--muted)",
                  },
                },
                plan.note
              )
            )
          ),
        card(
          h(
            "div",
            null,
            h(
              "div",
              { style: { fontWeight: 900, fontSize: 13.5, marginBottom: 10 } },
              "شخصية التمرين"
            ),
            h(
              "div",
              {
                style: {
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr 1fr",
                  gap: 6,
                },
              },
              [
                ["human", "إنسان", "#e8c9a8"],
                ["dog", "كلب", "#ecc9a0"],
                ["cat", "قطة", "#f6c48a"],
                ["bear", "دب", "#cfa47a"],
              ].map(([k, nm, dot]) =>
                h(
                  "button",
                  {
                    key: k,
                    onClick: () =>
                      set("fit", (d) => Object.assign({}, d, { char: k })),
                    style: {
                      padding: "9px 4px",
                      borderRadius: 12,
                      border:
                        "1px solid " +
                        (FIT_CHAR === k ? "var(--accent)" : "var(--line)"),
                      background:
                        FIT_CHAR === k ? "var(--accent)" : "var(--card2)",
                      color:
                        FIT_CHAR === k ? "var(--accent-ink)" : "var(--muted)",
                      fontWeight: 800,
                      fontSize: 12,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 5,
                    },
                  },
                  h("span", {
                    style: {
                      width: 9,
                      height: 9,
                      borderRadius: 99,
                      background: dot,
                      flexShrink: 0,
                    },
                  }),
                  nm
                )
              )
            )
          )
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              margin: "2px 2px 8px",
            },
          },
          h("div", { style: { fontWeight: 900, fontSize: 14 } }, "خطة الأسبوع"),
          h(
            "span",
            { className: "fx-chip" },
            h("span", { className: "fx-num" }, plan.sessions.length + " تمرين")
          )
        ),
        plan.sessions.map((s, si) =>
          card(
            h(
              "div",
              null,
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    marginBottom: 2,
                  },
                },
                h(
                  "div",
                  { style: { minWidth: 0 } },
                  h(
                    "div",
                    { style: { fontWeight: 900, fontSize: 14.5 } },
                    "اليوم " + (si + 1) + " · " + s.name
                  ),
                  h(
                    "div",
                    {
                      style: {
                        fontSize: 11.5,
                        color: "var(--muted)",
                        marginTop: 2,
                      },
                    },
                    h(
                      "span",
                      { className: "fx-num" },
                      s.ex.length +
                        " حركة · ≈ " +
                        Math.round(s.ex.length * 5.5) +
                        " دقيقة"
                    )
                  )
                ),
                onDays[si] != null
                  ? h(
                      "span",
                      {
                        className: "fx-chip",
                        style: {
                          borderColor: "var(--accent)",
                          color: "var(--accent)",
                        },
                      },
                      h(FitIco, { n: "calendar", s: 11 }),
                      FIT_DAYS[onDays[si]] +
                        " " +
                        ((pf.days.find((x) => x.i === onDays[si]) || {}).time ||
                          "")
                    )
                  : null
              ),
              grouped(s.ex).map((gp) =>
                h(
                  "div",
                  { key: gp.g },
                  sec(GRP[gp.g], gp.rows.length),
                  gp.rows.map((r) => exRow(r.it, r.i, "p" + si))
                )
              )
            )
          )
        ),
        card(
          h(
            "div",
            { style: { display: "grid", gap: 8 } },
            h(
              "button",
              {
                className: "fx-btn",
                onClick: () => {
                  setDr(JSON.parse(JSON.stringify({ days: pf.days })));
                  setSheet("rem");
                },
              },
              h(FitIco, { n: "bell", s: 18 }),
              "مواعيد التذكير",
              h(
                "span",
                { className: "fx-chev" },
                h(FitIco, { n: "chevron", s: 16 })
              )
            ),
            h(
              "button",
              {
                className: "fx-btn",
                onClick: () => {
                  setDr({
                    equip: pf.equip || "none",
                    eqParts: pf.eqParts || [],
                    dbMax: pf.dbMax || 10,
                  });
                  setSheet("eq");
                },
              },
              h(FitIco, { n: "backpack", s: 18 }),
              "أدواتي (دمبل / حبل نط…)",
              h(
                "span",
                { className: "fx-chev" },
                h(FitIco, { n: "chevron", s: 16 })
              )
            ),
            h(
              "button",
              { className: "fx-btn", onClick: () => setWiz(true) },
              h(FitIco, { n: "pencil", s: 18 }),
              "عدّل إجاباتي وأعد بناء الخطة",
              h(
                "span",
                { className: "fx-chev" },
                h(FitIco, { n: "chevron", s: 16 })
              )
            ),
            h(
              "button",
              {
                className: "fx-btn",
                onClick: () => {
                  const np = fitBuildPlan(pf, plan.cardio);
                  np.refKg = plan.refKg;
                  set("fit", (d) => Object.assign({}, d, { plan: np }));
                  toast("اتجدّدت الخطة (أسبوع 1 من النهارده).");
                },
              },
              h(FitIco, { n: "refresh", s: 18 }),
              "جدّد الدورة من أسبوع ١",
              h(
                "span",
                { className: "fx-chev" },
                h(FitIco, { n: "chevron", s: 16 })
              )
            )
          )
        )
      );
    } else if (tab === "meals") {
      const mp = fitMealPlan(nut)[mday];
      const MICO = ["sun", "utensils", "apple", "moon"];
      body = h(
        "div",
        { className: "fade" },
        card(
          h(
            "div",
            null,
            h(
              "div",
              {
                style: {
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr 1fr",
                  gap: 4,
                },
              },
              [
                ["سعرات", nut.kcal, "var(--accent)", "bolt"],
                ["بروتين", nut.protein + "ج", "#3b82f6", "dumbbell"],
                ["كارب", nut.carb + "ج", "var(--accent2)", "spark"],
                ["دهون", nut.fat + "ج", "#e08a3c", "droplet"],
              ].map(([l, v, c, ic]) =>
                h(
                  "div",
                  {
                    key: l,
                    style: { textAlign: "center", padding: "4px 2px" },
                  },
                  h(
                    "div",
                    {
                      style: {
                        display: "flex",
                        justifyContent: "center",
                        color: c,
                      },
                    },
                    h(FitIco, { n: ic, s: 16 })
                  ),
                  h(
                    "div",
                    {
                      style: {
                        fontSize: 17,
                        fontWeight: 900,
                        marginTop: 3,
                        lineHeight: 1.2,
                      },
                    },
                    h("span", { className: "fx-num" }, v)
                  ),
                  h(
                    "div",
                    {
                      style: {
                        fontSize: 10.5,
                        color: "var(--muted)",
                        fontWeight: 700,
                        marginTop: 1,
                      },
                    },
                    l
                  )
                )
              )
            ),
            h(
              "div",
              {
                style: {
                  display: "flex",
                  gap: 8,
                  marginTop: 10,
                  paddingTop: 10,
                  borderTop: "1px solid var(--line)",
                },
              },
              h(
                "div",
                {
                  style: {
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: 11.5,
                    color: "var(--muted)",
                    fontWeight: 700,
                  },
                },
                h(
                  "span",
                  { style: { color: "#3b82f6" } },
                  h(FitIco, { n: "droplet", s: 15 })
                ),
                "مياه ",
                h(
                  "b",
                  { className: "fx-num", style: { color: "var(--text)" } },
                  nut.water + " لتر"
                )
              ),
              h(
                "div",
                {
                  style: {
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: 11.5,
                    color: "var(--muted)",
                    fontWeight: 700,
                  },
                },
                h(
                  "span",
                  { style: { color: "#e08a3c" } },
                  h(FitIco, { n: "flame", s: 15 })
                ),
                "حرق ",
                h(
                  "b",
                  { className: "fx-num", style: { color: "var(--text)" } },
                  nut.tdee
                )
              )
            ),
            h(
              "div",
              { style: { fontSize: 11, color: "var(--muted)", marginTop: 6 } },
              h(
                "span",
                { className: "fx-num" },
                "جسمك الأساسي " +
                  nut.bmr +
                  " سعر · مع نشاطك " +
                  nut.tdee +
                  " سعر"
              ),
              fit.adj
                ? h(
                    "span",
                    { style: { color: "var(--accent2)" } },
                    " · تعديل من الميزان " + (fit.adj > 0 ? "+" : "") + fit.adj
                  )
                : null
            )
          )
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              gap: 6,
              overflowX: "auto",
              margin: "0 -2px 12px",
              padding: "2px 2px 4px",
            },
          },
          FIT_DAYS.map((n, k) =>
            h(
              "button",
              {
                key: k,
                onClick: () => setMday(k),
                style: {
                  flexShrink: 0,
                  minWidth: 58,
                  padding: "8px 10px",
                  borderRadius: 12,
                  border:
                    "1px solid " +
                    (mday === k ? "var(--accent)" : "var(--line)"),
                  background: mday === k ? "var(--accent)" : "var(--card)",
                  color: mday === k ? "var(--accent-ink)" : "var(--muted)",
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: "pointer",
                },
              },
              n
            )
          )
        ),
        card(
          h(
            "div",
            null,
            h(
              "div",
              {
                style: {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 4,
                },
              },
              h(
                "div",
                { style: { fontWeight: 900, fontSize: 14 } },
                "خطة يوم " + FIT_DAYS[mday]
              ),
              h(
                "span",
                { className: "fx-chip" },
                h("span", { className: "fx-num" }, "≈ " + nut.kcal + " سعر")
              )
            ),
            mp.meals.map((m, k) =>
              h(
                "div",
                {
                  key: k,
                  className: "fx-row",
                  style: { cursor: "default", alignItems: "flex-start" },
                },
                h(
                  "div",
                  {
                    style: {
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      background: "var(--card2)",
                      border: "1px solid var(--line)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--accent)",
                      flexShrink: 0,
                    },
                  },
                  h(FitIco, { n: MICO[k] || "utensils", s: 16 })
                ),
                h(
                  "div",
                  { style: { flex: 1, minWidth: 0 } },
                  h(
                    "div",
                    {
                      style: {
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 6,
                      },
                    },
                    h("div", { className: "fx-name" }, m.t),
                    h(
                      "span",
                      {
                        className: "fx-num",
                        style: {
                          fontSize: 11.5,
                          color: "var(--muted)",
                          fontWeight: 800,
                        },
                      },
                      "≈ " + m.kcal + " سعر"
                    )
                  ),
                  h(
                    "div",
                    {
                      style: {
                        fontSize: 13,
                        marginTop: 3,
                        lineHeight: 1.75,
                        color: "var(--text)",
                      },
                    },
                    m.txt
                  ),
                  h(
                    "span",
                    { className: "fx-chip", style: { marginTop: 5 } },
                    "حجم الحصة ×",
                    h("span", { className: "fx-num" }, m.sc)
                  )
                )
              )
            )
          )
        ),
        h(
          "button",
          {
            className: "btn btn-primary",
            style: {
              width: "100%",
              marginBottom: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            },
            onClick: () => {
              if (
                !confirm(
                  "أنقل خطة الأسبوع ده لـ«تنظيم الوجبات»؟ (هتتكتب على فطار/غداء/عشاء الأسبوع ده)"
                )
              )
                return;
              const dts = weekDatesFor(0),
                mpA = fitMealPlan(nut);
              set("meals", (d) => {
                const x = d || {};
                const p2 = Object.assign({}, x.plan || {});
                dts.forEach((dt, i) => {
                  const m = mpA[i].meals;
                  const fm = (q) =>
                    q.txt + " (×" + q.sc + " ≈" + q.kcal + " سعر)";
                  p2[dt] = Object.assign({}, p2[dt] || {}, {
                    breakfast: fm(m[0]),
                    lunch: fm(m[1]),
                    dinner: fm(m[3]),
                    drinks: "مياه " + nut.water + " لتر",
                    notes:
                      "سناك: " +
                      fm(m[2]) +
                      " • إجمالي اليوم ≈ " +
                      nut.kcal +
                      " سعر",
                  });
                });
                return Object.assign({}, x, { plan: p2 });
              });
              toast("اتنقلت الخطة لتنظيم الوجبات ✅");
            },
          },
          h(FitIco, { n: "send", s: 17 }),
          "انقل خطة الأسبوع لتنظيم الوجبات"
        ),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: {
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            },
            disabled: aiBusy,
            onClick: async () => {
              setAiBusy(true);
              try {
                setAiTxt(
                  await askAI(
                    "اعمل لي خطة أكل ليوم واحد بالأكل المصري البسيط بحوالي " +
                      nut.kcal +
                      " سعر وبروتين " +
                      nut.protein +
                      " جم لشخص هدفه " +
                      {
                        build: "بناء عضل",
                        lose: "خسارة وزن",
                        fit: "محافظة على اللياقة",
                      }[pf.goal] +
                      "، وزنه " +
                      kgNow +
                      " كجم. " +
                      (pf.extra ? "ملاحظات: " + pf.extra + ". " : "") +
                      "اتكلم بالعامية المصرية وقسّم لفطار/غدا/سناك/عشا بأرقام تقريبية، ومتدّيش أدوية. في الآخر جملة إن استشارة أخصائي تغذية أهم."
                  )
                );
              } catch (e) {
                toast(e.message);
              }
              setAiBusy(false);
            },
          },
          h(FitIco, { n: "spark", s: 17 }),
          aiBusy ? "بفكّر…" : "اطلب خطة أكل بالذكاء الاصطناعي"
        ),
        aiTxt &&
          card(
            h(
              "div",
              {
                style: {
                  whiteSpace: "pre-wrap",
                  fontSize: 13.5,
                  lineHeight: 1.9,
                },
              },
              aiTxt
            ),
            { marginTop: 12 }
          )
      );
    } else if (tab === "walk") {
      body = h(StepsTab, { kg: kgNow, height: pf.height });
    } else {
      const dW =
        lastW && wEntries.length > 1
          ? Math.round((lastW - wEntries[0].kg) * 10) / 10
          : 0;
      const bmi = fitBmi(kgNow, pf.height);
      const bi = fitBmiInfo(bmi);
      (body = h(
        "div",
        { className: "fade" },
        card(
          h(
            "div",
            null,
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: 12 } },
              h(
                "div",
                { style: { flex: 1, minWidth: 0 } },
                h(
                  "div",
                  {
                    style: {
                      fontSize: 11.5,
                      fontWeight: 800,
                      color: "var(--muted)",
                    },
                  },
                  "وزنك الحالي"
                ),
                h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      alignItems: "baseline",
                      gap: 5,
                      marginTop: 1,
                    },
                  },
                  h(
                    "span",
                    {
                      style: { fontSize: 30, fontWeight: 900, lineHeight: 1.1 },
                    },
                    h("span", { className: "fx-num" }, fmt(kgNow, 1))
                  ),
                  h(
                    "span",
                    {
                      style: {
                        fontSize: 12.5,
                        fontWeight: 800,
                        color: "var(--muted)",
                      },
                    },
                    "كجم"
                  )
                ),
                dW
                  ? h(
                      "span",
                      {
                        className: "fx-chip",
                        style: {
                          marginTop: 6,
                          color: dW < 0 ? "var(--ok)" : "var(--warn)",
                          borderColor: "currentColor",
                        },
                      },
                      h(
                        "span",
                        { className: "fx-num" },
                        (dW > 0 ? "+" : "") + dW + " كجم"
                      ),
                      " من أول قياس"
                    )
                  : null
              ),
              h(
                "div",
                { style: { textAlign: "center", flexShrink: 0 } },
                h(FitRing, {
                  pct: bmi ? clamp(((bmi - 15) / 25) * 100, 4, 100) : 0,
                  size: 58,
                  color: bi[1],
                }),
                h(
                  "div",
                  {
                    style: {
                      fontSize: 10.5,
                      fontWeight: 800,
                      color: "var(--muted)",
                      marginTop: 4,
                    },
                  },
                  "BMI ",
                  h("span", { className: "fx-num" }, bmi ? fmt(bmi, 1) : "—"),
                  " · " + bi[0]
                )
              )
            ),
            h(
              "div",
              { style: { display: "flex", gap: 8, marginTop: 12 } },
              tile("dumbbell", "var(--accent)", total, "تمارين خلّصتها"),
              tile("clock", "var(--accent2)", minTot, "دقايق تمرين")
            ),
            h(
              "button",
              {
                className: "fx-btn",
                style: { marginTop: 10, background: "var(--card2)" },
                onClick: () => go("weight"),
              },
              h(FitIco, { n: "scale", s: 18 }),
              "سجّل وزن دلوقتي",
              h(
                "span",
                { className: "fx-chev" },
                h(FitIco, { n: "chevron", s: 16 })
              )
            ),
            h(
              "div",
              {
                style: {
                  fontSize: 11,
                  color: "var(--muted)",
                  lineHeight: 1.8,
                  marginTop: 8,
                },
              },
              "لما تسجّل وزنك الجديد في «وزني وتخسيسي» الخطة وسعراتك بيتعدّلوا تلقائي (لو الفرق ١٫٥ كجم أو أكتر)."
            )
          )
        ),
        card(
          h(
            "div",
            null,
            h(
              "div",
              {
                style: {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 8,
                },
              },
              h(
                "div",
                { style: { fontWeight: 900, fontSize: 13.5 } },
                "قياسات الجسم (سم)"
              ),
              h(FitIco, { n: "ruler", s: 17, c: "var(--muted)" })
            ),
            h(
              "div",
              { style: { display: "flex", gap: 8 } },
              [
                ["waist", "الوسط"],
                ["chest", "الصدر"],
                ["arm", "الدراع"],
              ].map(([k, t]) =>
                h(
                  "div",
                  { key: k, style: { flex: 1, minWidth: 0 } },
                  h(
                    "div",
                    {
                      style: {
                        fontSize: 10.5,
                        color: "var(--muted)",
                        fontWeight: 700,
                        marginBottom: 4,
                      },
                    },
                    t
                  ),
                  h("input", {
                    type: "number",
                    inputMode: "decimal",
                    placeholder: "—",
                    value: mf[k],
                    onChange: (e) =>
                      setMf(Object.assign({}, mf, { [k]: e.target.value })),
                    style: {
                      padding: "9px 8px",
                      borderRadius: 10,
                      textAlign: "center",
                      fontSize: 14,
                    },
                  })
                )
              )
            ),
            h(
              "button",
              {
                className: "btn btn-primary",
                style: { width: "100%", marginTop: 8 },
                onClick: () => {
                  const e = { date: today };
                  ["waist", "chest", "arm"].forEach((k) => {
                    const v = num(mf[k]);
                    if (v > 0) e[k] = v;
                  });
                  if (Object.keys(e).length < 2)
                    return toast("اكتب قياس واحد على الأقل.");
                  set("fit", (d) =>
                    Object.assign({}, d, {
                      meas: ((d && d.meas) || [])
                        .filter((x) => x.date !== today)
                        .concat(e),
                    })
                  );
                  setMf({ waist: "", chest: "", arm: "" });
                  toast("اتسجّل ✓");
                },
              },
              "سجّل القياس"
            ),
            [
              ["waist", "الوسط", "#f59e0b"],
              ["chest", "الصدر", "#3b82f6"],
              ["arm", "الدراع", "#22c55e"],
            ].map(([k, t, c]) => {
              const ser = (fit.meas || [])
                .filter((x) => x[k] > 0)
                .map((x) => x[k]);
              if (!ser.length) return null;
              const mn = Math.min.apply(null, ser) - 1,
                mx = Math.max.apply(null, ser) + 1;
              const pts = ser.map((v, q) => [
                ser.length > 1 ? 10 + (q * 280) / (ser.length - 1) : 150,
                50 - ((v - mn) / (mx - mn)) * 40,
              ]);
              const dl = Math.round((ser[ser.length - 1] - ser[0]) * 10) / 10;
              return h(
                "div",
                { key: k, style: { marginTop: 14 } },
                h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: 12.5,
                    },
                  },
                  h("b", null, t),
                  h(
                    "span",
                    { style: { color: "var(--muted)", fontWeight: 800 } },
                    h(
                      "span",
                      { className: "fx-num" },
                      ser[ser.length - 1] + " سم"
                    ),
                    ser.length > 1
                      ? h(
                          "span",
                          {
                            className: "fx-num",
                            style: {
                              color: dl > 0 ? "var(--warn)" : "var(--ok)",
                              background:
                                dl > 0
                                  ? "rgba(178,122,20,.16)"
                                  : "rgba(35,150,106,.16)",
                              padding: "1px 7px",
                              borderRadius: 99,
                              marginInlineStart: 7,
                              fontSize: 11,
                            },
                          },
                          (dl > 0 ? "+" : "") + dl + " سم"
                        )
                      : null
                  )
                ),
                h(
                  "svg",
                  {
                    viewBox: "0 0 300 60",
                    width: "100%",
                    height: 52,
                    style: { marginTop: 2 },
                  },
                  h("polyline", {
                    points: pts.map((p) => p.join(",")).join(" "),
                    fill: "none",
                    stroke: c,
                    strokeWidth: 3,
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                  }),
                  pts.map((p, q) =>
                    h("circle", { key: q, cx: p[0], cy: p[1], r: 3.5, fill: c })
                  )
                )
              );
            })
          )
        )
      )),
        card(
          h(
            "div",
            null,
            h(
              "div",
              { style: { fontWeight: 900, fontSize: 13.5, marginBottom: 2 } },
              "آخر أوزانك"
            ),
            Object.keys(fit.hist || {}).length
              ? Object.entries(fit.hist)
                  .slice(-8)
                  .reverse()
                  .map(([k, v]) =>
                    h(
                      "div",
                      {
                        key: k,
                        className: "fx-row",
                        style: { cursor: "default" },
                      },
                      h(
                        "div",
                        { className: "fx-ix" },
                        h(FitIco, { n: "dumbbell", s: 12 })
                      ),
                      h(
                        "div",
                        {
                          style: {
                            flex: 1,
                            minWidth: 0,
                            fontSize: 13,
                            fontWeight: 700,
                          },
                        },
                        (FIT_EXB[k] || [])[1] || k
                      ),
                      h(
                        "span",
                        {
                          className: "fx-num",
                          style: {
                            fontSize: 12,
                            color: "var(--muted)",
                            fontWeight: 800,
                          },
                        },
                        (v.kg ? v.kg + " كجم × " : "") +
                          (v.reps || []).join("/")
                      )
                    )
                  )
              : h(Empty, {
                  icon: "📈",
                  text: "هتتسجّل أوزانك وتكراراتك أول ما تخلّص تمرين.",
                })
          )
        ),
        card(
          h(
            "div",
            null,
            h(
              "div",
              { style: { fontWeight: 900, fontSize: 13.5, marginBottom: 2 } },
              "آخر التمارين"
            ),
            dates.length
              ? dates
                  .slice(-8)
                  .reverse()
                  .map((k) =>
                    h(
                      "div",
                      {
                        key: k,
                        className: "fx-row",
                        style: { cursor: "default" },
                      },
                      h(
                        "div",
                        { className: "fx-ix" },
                        h(FitIco, { n: "check", s: 12 })
                      ),
                      h(
                        "div",
                        {
                          style: {
                            flex: 1,
                            minWidth: 0,
                            fontSize: 12.5,
                            fontWeight: 700,
                          },
                        },
                        h("span", { className: "fx-num" }, k),
                        " · " + log[k].name
                      ),
                      h(
                        "span",
                        {
                          className: "fx-num",
                          style: {
                            fontSize: 12,
                            color: "var(--muted)",
                            fontWeight: 800,
                          },
                        },
                        log[k].min + " د"
                      )
                    )
                  )
              : h(Empty, {
                  icon: "🏋️",
                  text: "لسه مفيش تمارين متسجّلة — ابدأ أول تمرين!",
                })
          )
        );
    }
    return h(
      "div",
      null,
      h(
        "div",
        { className: "fx-tabs" },
        tabs.map(([k, t, ic]) =>
          h(
            "button",
            {
              key: k,
              className: "fx-tab" + (tab === k ? " on" : ""),
              onClick: () => setTab(k),
              "aria-label": t,
            },
            h(FitIco, { n: ic, s: 17 }),
            h("span", null, t)
          )
        )
      ),
      body,
      toastNode,
      sheet === "rem" &&
        dr &&
        h(
          Sheet,
          { title: "⏰ مواعيد التذكير", onClose: () => setSheet(null) },
          h(
            "div",
            {
              style: {
                fontSize: 12,
                color: "var(--muted)",
                marginBottom: 8,
                lineHeight: 1.8,
              },
            },
            "فعّل الأيام واختار الميعاد اللي يناسبك، وتقدر تضيف أكتر من تذكير في اليوم."
          ),
          dr.days.map((x, k) =>
            h(
              "div",
              {
                key: k,
                style: {
                  padding: "8px 0",
                  borderTop: k ? "1px solid var(--line)" : "none",
                },
              },
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: 8 } },
                h("input", {
                  type: "checkbox",
                  checked: x.on,
                  onChange: () =>
                    setDr((d) => ({
                      days: d.days.map((y, j) =>
                        j === k ? Object.assign({}, y, { on: !y.on }) : y
                      ),
                    })),
                }),
                h("span", { style: { flex: 1, fontWeight: 800 } }, FIT_DAYS[k]),
                h("input", {
                  type: "time",
                  value: x.time,
                  disabled: !x.on,
                  onChange: (e) =>
                    setDr((d) => ({
                      days: d.days.map((y, j) =>
                        j === k
                          ? Object.assign({}, y, {
                              time: e.target.value || "18:00",
                            })
                          : y
                      ),
                    })),
                  style: {
                    padding: 6,
                    borderRadius: 8,
                    border: "1px solid var(--line)",
                    background: "var(--card2)",
                    color: "var(--text)",
                  },
                }),
                h(
                  "button",
                  {
                    className: "chip",
                    disabled: !x.on,
                    onClick: () =>
                      setDr((d) => ({
                        days: d.days.map((y, j) =>
                          j === k
                            ? Object.assign({}, y, {
                                times: (y.times || [])
                                  .concat("08:00")
                                  .slice(0, 3),
                              })
                            : y
                        ),
                      })),
                  },
                  "+"
                )
              ),
              (x.times || []).map((tm, q) =>
                h(
                  "div",
                  {
                    key: q,
                    style: {
                      display: "flex",
                      gap: 8,
                      justifyContent: "flex-end",
                      marginTop: 6,
                    },
                  },
                  h("input", {
                    type: "time",
                    value: tm,
                    onChange: (e) =>
                      setDr((d) => ({
                        days: d.days.map((y, j) =>
                          j === k
                            ? Object.assign({}, y, {
                                times: y.times.map((z, w) =>
                                  w === q ? e.target.value || z : z
                                ),
                              })
                            : y
                        ),
                      })),
                    style: {
                      padding: 6,
                      borderRadius: 8,
                      border: "1px solid var(--line)",
                      background: "var(--card2)",
                      color: "var(--text)",
                    },
                  }),
                  h(
                    "button",
                    {
                      className: "chip",
                      onClick: () =>
                        setDr((d) => ({
                          days: d.days.map((y, j) =>
                            j === k
                              ? Object.assign({}, y, {
                                  times: y.times.filter((z, w) => w !== q),
                                })
                              : y
                          ),
                        })),
                    },
                    "✕"
                  )
                )
              )
            )
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%", marginTop: 12 },
              onClick: () => {
                const on = dr.days.filter((x) => x.on);
                if (!on.length) return toast("اختار يوم واحد على الأقل.");
                const pf2 = Object.assign({}, pf, {
                  days: dr.days,
                  perWeek: on.length,
                });
                if (on.length !== onDays.length) {
                  const np = fitBuildPlan(pf2, plan.cardio);
                  np.start = plan.start;
                  np.refKg = plan.refKg;
                  set("fit", (d) =>
                    Object.assign({}, d, { pf: pf2, plan: np })
                  );
                } else set("fit", (d) => Object.assign({}, d, { pf: pf2 }));
                setSheet(null);
                toast("اتحفظت المواعيد ✓");
              },
            },
            "حفظ"
          )
        ),
      sheet === "eq" &&
        dr &&
        h(
          Sheet,
          { title: "🎒 أدواتي", onClose: () => setSheet(null) },
          h(
            "div",
            { style: { display: "grid", gap: 8 } },
            Object.entries(FIT_EQ).map(([k, v]) =>
              h(
                "button",
                {
                  key: k,
                  className: "chip" + (dr.equip === k ? " on" : ""),
                  style: { textAlign: "right", padding: 12 },
                  onClick: () =>
                    setDr((d) => Object.assign({}, d, { equip: k })),
                },
                v.i + " " + v.t
              )
            )
          ),
          dr.equip === "custom" &&
            h(
              "div",
              {
                style: {
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  marginTop: 10,
                },
              },
              FIT_EQ_PARTS.map(([k, t]) =>
                h(
                  "button",
                  {
                    key: k,
                    className: "chip" + (dr.eqParts.includes(k) ? " on" : ""),
                    onClick: () =>
                      setDr((d) =>
                        Object.assign({}, d, {
                          eqParts: d.eqParts.includes(k)
                            ? d.eqParts.filter((x) => x !== k)
                            : d.eqParts.concat(k),
                        })
                      ),
                  },
                  t
                )
              )
            ),
          h(
            "div",
            { style: { marginTop: 12 } },
            h(
              Field,
              { label: "أتقل دمبل معاك (كجم)" },
              h("input", {
                type: "number",
                value: dr.dbMax,
                onChange: (e) =>
                  setDr((d) =>
                    Object.assign({}, d, {
                      dbMax: parseFloat(e.target.value) || 10,
                    })
                  ),
                style: { width: "100%" },
              })
            )
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%", marginTop: 8 },
              onClick: () => {
                const pf2 = Object.assign({}, pf, {
                  equip: dr.equip,
                  eqParts: dr.eqParts,
                  dbMax: dr.dbMax,
                });
                const np = fitBuildPlan(pf2, plan.cardio);
                np.start = plan.start;
                np.refKg = plan.refKg;
                set("fit", (d) => Object.assign({}, d, { pf: pf2, plan: np }));
                setSheet(null);
                toast("اتحدّثت الخطة على قد أدواتك ✓");
              },
            },
            "حفظ وأعد بناء الخطة"
          )
        ),
      play != null &&
        h(FitPlayer, {
          sess: plan.sessions[play],
          week: Math.min(wk, 12),
          pf,
          onClose: () => setPlay(null),
          hist: fit.hist || {},
          onDone: (m, rec) => complete(play, m, rec),
        })
    );
  }

  function MealsModule() {
    const { get, set } = useData();
    const doc = get("meals", { plan: {}, cal: {}, aiPlan: "" });
    const plan = doc.plan || {},
      cal = doc.cal || {};
    const [off, setOff] = useState(0);
    const [loading, setLoading] = useState({});
    const [planBusy, setPlanBusy] = useState(false);
    const [toast, toastNode] = useToast();
    const dates = weekDatesFor(off);
    const weights = ((get("weight", { entries: [] }) || {}).entries || [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));
    const prof = get("profile", {});
    const setCell = (date, k, v) =>
      set("meals", (d) => {
        const x = d || {};
        return {
          ...x,
          plan: {
            ...(x.plan || {}),
            [date]: { ...((x.plan || {})[date] || {}), [k]: v },
          },
        };
      });
    const calc = async (date) => {
      const d = plan[date] || {};
      const parts = MEAL_COLS.filter(
        ([k]) => k !== "notes" && (d[k] || "").trim()
      ).map(([k, l]) => l + ": " + d[k]);
      if (!parts.length) return toast("اكتب وجبة واحدة على الأقل.");
      setLoading((l) => ({ ...l, [date]: true }));
      try {
        const t = await askAI(
          "أنت خبير تغذية بترد بالعامية المصرية. دي وجبات يوم واحد، احسب تقريبًا السعرات لكل وجبة، وبعدين اكتب في آخر سطر بالشكل ده بالظبط: الإجمالي: 1850 (رقم فقط). خلّي الرد مختصر وبدون نصايح طبية.\n" +
            parts.join("\n")
        );
        const m = t.match(/الإجمالي:\s*([\d,٠-٩]+)/);
        const total = m ? String(num(m[1].replace(/,/g, "")) || "") : "";
        set("meals", (d0) => {
          const x = d0 || {};
          return {
            ...x,
            cal: {
              ...(x.cal || {}),
              [date]: { text: t || "معرفتش أحسب، جرّب تاني.", total },
            },
          };
        });
      } catch (e) {
        toast(e.message);
      }
      setLoading((l) => ({ ...l, [date]: false }));
    };
    const monthNow = todayStr().slice(0, 7);
    const monthDays = Object.keys(cal).filter(
      (d) => d.startsWith(monthNow) && cal[d] && cal[d].total
    );
    const monthTotal = monthDays.reduce((s, d) => s + (+cal[d].total || 0), 0);
    const monthAvg = monthDays.length
      ? Math.round(monthTotal / monthDays.length)
      : 0;
    const weekTotal = dates.reduce(
      (s, d) => s + +((cal[d] && cal[d].total) || 0),
      0
    );
    const genPlan = async () => {
      setPlanBusy(true);
      try {
        const last = weights[weights.length - 1];
        const wl = last
          ? "وزني الحالي " +
            last.kg +
            " كجم" +
            (prof.goalKg ? " وهدفي " + prof.goalKg + " كجم" : "")
          : "";
        const t = await askAI(
          "أنت أخصائي تغذية مصري. اعمل خطة أكل أسبوعية (فطار وغداء وعشاء) بمنتجات مصرية متوفرة وميزانية معقولة. " +
            wl +
            (monthDays.length
              ? " متوسط سعراتي الفعلي حوالي " + monthAvg + " في اليوم."
              : "") +
            " اكتبها بالعامية المصرية مقسّمة بالأيام، مختصرة، وفي آخرها جملة إن ده إرشاد عام مش بديل لأخصائي تغذية."
        );
        set("meals", (d) => ({ ...(d || {}), aiPlan: t }));
      } catch (e) {
        toast(e.message);
      }
      setPlanBusy(false);
    };
    const [open, setOpen] = useState("");
    const fold = (id, title, body) =>
      h(
        "div",
        { className: "card", style: { marginBottom: 12 } },
        h(
          "button",
          {
            onClick: () => setOpen(open === id ? "" : id),
            style: {
              width: "100%",
              background: "none",
              border: "none",
              display: "flex",
              justifyContent: "space-between",
              fontWeight: 900,
              fontSize: 14,
              cursor: "pointer",
              padding: 0,
            },
          },
          h("span", null, title),
          h("span", null, open === id ? "▴" : "▾")
        ),
        open === id && h("div", { style: { marginTop: 10 } }, body)
      );
    return h(
      "div",
      { className: "fade" },
      h(
        "div",
        {
          style: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
            gap: 6,
          },
        },
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { padding: "8px 10px", fontSize: 12 },
            onClick: () => setOff((o) => o - 1),
          },
          "‹ السابق"
        ),
        h(
          "span",
          {
            style: {
              fontSize: 12,
              fontWeight: 800,
              color: "var(--muted)",
              textAlign: "center",
            },
          },
          off === 0 ? "📍 الأسبوع الحالي" : dates[0] + " ← " + dates[6]
        ),
        h(
          "button",
          {
            className: "btn btn-ghost",
            style: { padding: "8px 10px", fontSize: 12 },
            disabled: off >= 0,
            onClick: () => setOff((o) => Math.min(0, o + 1)),
          },
          "التالي ›"
        )
      ),
      MEAL_DAYS.map((day, i) => {
        const date = dates[i],
          d = plan[date] || {},
          c = cal[date] || {};
        return h(
          "div",
          { key: date, className: "card", style: { marginBottom: 10 } },
          h(
            "div",
            {
              style: {
                fontWeight: 900,
                fontSize: 13,
                color: "var(--accent)",
                marginBottom: 8,
              },
            },
            "📅 " + day + " · " + date
          ),
          MEAL_COLS.map(([k, l]) =>
            h(
              "div",
              { key: k, style: { marginBottom: 7 } },
              h(
                "div",
                {
                  style: {
                    fontSize: 11,
                    color: "var(--muted)",
                    marginBottom: 3,
                  },
                },
                l
              ),
              h("input", {
                value: d[k] || "",
                placeholder: "اكتب هنا…",
                maxLength: 200,
                onChange: (e) => setCell(date, k, e.target.value),
                style: { fontSize: 13, padding: "9px 11px" },
              })
            )
          ),
          h(
            "button",
            {
              className: "btn btn-ghost",
              style: { width: "100%", marginTop: 4, fontSize: 13 },
              disabled: loading[date],
              onClick: () => calc(date),
            },
            loading[date] ? "بيحسب…" : "🔥 احسب السعرات بالذكاء الاصطناعي"
          ),
          c.text &&
            h(
              "div",
              {
                style: {
                  marginTop: 8,
                  background: "var(--card2)",
                  borderRadius: 12,
                  padding: "9px 11px",
                  fontSize: 12,
                  lineHeight: 1.9,
                  whiteSpace: "pre-wrap",
                },
              },
              c.text
            ),
          c.total &&
            h(
              "div",
              {
                style: {
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: 8,
                  fontSize: 13,
                  fontWeight: 900,
                },
              },
              h(
                "span",
                { style: { color: "var(--muted)", fontWeight: 700 } },
                "إجمالي اليوم"
              ),
              h(
                "span",
                { style: { color: "var(--warn)" } },
                fmt(c.total, 0) + " سعر"
              )
            )
        );
      }),
      weekTotal > 0 &&
        h(
          "div",
          {
            className: "card",
            style: {
              textAlign: "center",
              marginBottom: 12,
              borderColor: "var(--ok)",
            },
          },
          h(
            "div",
            { style: { fontSize: 11, color: "var(--muted)" } },
            "إجمالي سعرات الأسبوع (الأيام المحسوبة)"
          ),
          h(
            "div",
            { style: { fontSize: 24, fontWeight: 900, color: "var(--ok)" } },
            fmt(weekTotal, 0)
          )
        ),
      fold(
        "month",
        "📊 ملخص الشهر",
        monthDays.length === 0
          ? h(
              "div",
              { style: { color: "var(--muted)", fontSize: 12 } },
              "لسه مفيش أيام محسوبة السعرات في الشهر ده."
            )
          : h(
              "div",
              { style: { fontSize: 13, lineHeight: 2.2 } },
              h(
                "div",
                null,
                "الأيام المحسوبة: ",
                h("b", null, monthDays.length)
              ),
              h(
                "div",
                null,
                "إجمالي الشهر: ",
                h("b", null, fmt(monthTotal, 0))
              ),
              h("div", null, "متوسط اليوم: ", h("b", null, fmt(monthAvg, 0)))
            )
      ),
      weights.length > 0 &&
        fold(
          "link",
          "🔗 الأكل مع وزنك",
          weights
            .slice(-10)
            .reverse()
            .map((w) =>
              h(
                "div",
                {
                  key: w.id,
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 0",
                    borderTop: "1px solid var(--line)",
                    fontSize: 12,
                  },
                },
                h("span", { style: { color: "var(--muted)" } }, w.date),
                h("b", null, fmt(w.kg, 1) + " كجم"),
                h(
                  "span",
                  {
                    style: {
                      color: cal[w.date] ? "var(--warn)" : "var(--muted)",
                    },
                  },
                  cal[w.date] && cal[w.date].total
                    ? fmt(cal[w.date].total, 0) + " سعر"
                    : "—"
                )
              )
            )
        ),
      fold(
        "plan",
        "🥗 اعملّي خطة أكل",
        h(
          "div",
          null,
          h(
            "div",
            {
              style: {
                fontSize: 12,
                color: "var(--muted)",
                marginBottom: 10,
                lineHeight: 1.8,
              },
            },
            "خطة أسبوعية بمنتجات مصرية، على أساس وزنك وهدفك (لو مسجّلهم)."
          ),
          h(
            "button",
            {
              className: "btn btn-primary",
              style: { width: "100%" },
              disabled: planBusy,
              onClick: genPlan,
            },
            planBusy ? "بيجهّز…" : doc.aiPlan ? "حدّث الخطة" : "اعملّي الخطة"
          ),
          doc.aiPlan &&
            h(
              "div",
              {
                style: {
                  marginTop: 10,
                  fontSize: 13,
                  lineHeight: 2,
                  whiteSpace: "pre-wrap",
                },
              },
              doc.aiPlan
            )
        )
      ),
      toastNode
    );
  }

  // ══════════════════════════════════════════════════════════════
  // الأذكار والمصحف (ملف athkar.js)
  // ══════════════════════════════════════════════════════════════
  const HOME_MOTIVATION = [
    "خطوة صغيرة النهارده، فرق كبير بعد شهر.",
    "ربنا يعينك على يومك ويبارك في وقتك.",
    "لسه قدامك وقت تنظّم بيه يومك كله.",
    "كل يوم تحاول فيه، إنجاز يتحسبلك.",
    "ابدأ بسم الله، والباقي هييجي بإذن الله.",
    "الاستمرار أهم من الكمال.",
    "يومك الجاي أحسن من اللي فات بإذن الله.",
    "توكل على الله وامشي في طريقك بثقة.",
    "شوية شوية، والحمل التقيل بيخف بإذن الله.",
    "اللي بيبدأ بنية صافية، ربنا بيفتحله الأبواب.",
    "قرش النهارده بيبني أمان بكرة.",
    "نظّم فلوسك النهارده، وارتاح بالك بكرة.",
    "التعب اللي بتتعبه دلوقتي، هتشوف تمرته قريب.",
    "ماتستهونش بخطوة، كل الطرق الطويلة بتبدأ بخطوة.",
    "استعن بالله ولا تعجز، وكمّل يومك بهمّة.",
    "اللي يحافظ على القليل، ربنا يبارك له في الكتير.",
    "ركّز في اللي في إيدك النهارده، وسيب الباقي على الله.",
    "كل حاجة بتتظبط لما نصبر ونكمّل.",
    "يوم جديد، فرصة جديدة، وبداية أحسن بإذن الله.",
    "الالتزام الصغير كل يوم أقوى من الحماس المؤقت.",
    "اشكر ربنا على اللي عندك، وابني عليه خطوة خطوة.",
    "ربنا ما بيضيّع تعب حد، كمّل وانت مطمّن.",
    "رتّب أولوياتك، والبركة هتيجي في وقتك وفلوسك.",
    "كل ما تحاسب نفسك، بتبقى أقرب لهدفك.",
  ];
  // ── إشعار تحديث نسخة الأندرويد (بيظهر في تطبيق الموبايل بس) ──
  function UpdateBanner({ go }) {
    const [u, setU] = useState(null);
    useEffect(() => {
      let off = false;
      (async () => {
        try {
          const C = window.Capacitor;
          if (!(C && C.isNativePlatform && C.isNativePlatform())) return;
          const P = C.Plugins && C.Plugins.WidgetPin;
          try {
            if (P && P.pin && !lsGet("allinone:widgetAsked", 0)) {
              lsSet("allinone:widgetAsked", 1);
              P.pin().catch(() => {});
            }
          } catch (e) {}
          const r = await fetch(
            "https://api.github.com/repos/" + APK_REPO + "/releases/latest",
            { headers: { Accept: "application/vnd.github+json" } }
          );
          if (!r.ok) return;
          const j = await r.json();
          const m = /(\d+)\s*$/.exec(String(j.tag_name || ""));
          const latest = m ? Number(m[1]) : 0;
          if (!latest) return;
          let cur = 0;
          if (P) {
            const inf = await P.info();
            cur = Number(inf && inf.code) || 0;
          }
          // نسخة قديمة جدًا (من غير رقم إصدار) أو أقدم من آخر إصدار → فيه تحديث
          if (cur >= latest) return;
          if (lsGet("allinone:updDismiss", 0) === latest) return;
          const a =
            (j.assets || []).find((x) => /\.apk$/i.test(x.name || "")) ||
            (j.assets || [])[0];
          if (!off)
            setU({ latest, url: (a && a.browser_download_url) || j.html_url });
        } catch (e) {}
      })();
      return () => {
        off = true;
      };
    }, []);
    if (!u) return null;
    return h(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          gap: 8,
          margin: "0 0 14px",
          padding: "10px 12px",
          borderRadius: 16,
          background: "linear-gradient(135deg,#1c7a7a,#d9a441)",
          color: "#fff",
        },
      },
      h(
        "div",
        {
          role: "button",
          onClick: () => {
            window.__openApk = true;
            window.dispatchEvent(new Event("allinone:open-apk"));
            go("settings");
          },
          style: {
            flex: 1,
            color: "#fff",
            cursor: "pointer",
            fontWeight: 800,
            fontSize: 13,
            lineHeight: 1.6,
          },
        },
        "✨ فيه تحديث جديد — دوس هنا لتحميله وتثبيته"
      ),
      h(
        "button",
        {
          "aria-label": "إخفاء",
          onClick: () => {
            lsSet("allinone:updDismiss", u.latest);
            setU(null);
          },
          style: {
            background: "rgba(255,255,255,.2)",
            border: "none",
            color: "#fff",
            borderRadius: 10,
            width: 28,
            height: 28,
            cursor: "pointer",
            fontSize: 14,
          },
        },
        "✕"
      )
    );
  }
  function HomeMotivation() {
    const pick = (avoid) => {
      let i = Math.floor(Math.random() * HOME_MOTIVATION.length);
      if (i === avoid) i = (i + 1) % HOME_MOTIVATION.length;
      lsSet("allinone:home_motiv", i);
      return i;
    };
    const [idx, setIdx] = useState(() =>
      pick(lsGet("allinone:home_motiv", -1))
    );
    return h(
      "div",
      {
        onClick: () => setIdx(pick),
        style: {
          fontSize: 13,
          color: "var(--muted)",
          margin: "0 2px 16px",
          lineHeight: 1.7,
          cursor: "pointer",
          userSelect: "none",
        },
      },
      HOME_MOTIVATION[idx]
    );
  }
  function AthkarModule({ user }) {
    const { get, set } = useData();
    const MA = window.AllInOneAthkar;
    const ready = useRef(false);
    if (MA && !ready.current) {
      ready.current = true;
      MA.init(
        user.id,
        {
          all: () => get("athkar_prefs", {}),
          set: (k, v) => set("athkar_prefs", (d) => ({ ...(d || {}), [k]: v })),
        },
        { sb }
      );
    }
    if (!MA)
      return h(Empty, {
        icon: "📿",
        text: "تعذّر تحميل قسم الأذكار. اتأكد من النت وحدّث الصفحة.",
      });
    return h(
      "div",
      {
        className: "fade",
        style: {
          color: "var(--text)",
          padding: "0 0 14px",
          minHeight: "60vh",
          direction: "rtl",
        },
      },
      h(MA.Screen, {})
    );
  }

  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);
  ReactDOM.createRoot(document.getElementById("root")).render(h(App, {}));
  window.__ready = true;
}
