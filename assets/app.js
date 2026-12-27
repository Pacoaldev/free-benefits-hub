/* Free Benefits Hub — renderizador de data/benefits.json
   Sin dependencias. Todo el texto visible en español. */

(function () {
  "use strict";

  var DATA_URL = "data/benefits.json";
  var DAY = 86400000;

  var RANK_ORDER = { S: 0, A: 1, B: 2, C: 3, unverified: 4 };
  var SECTIONS = [
    { key: "today", title: "Today", note: "Revisado en el último escaneo." },
    { key: "stier", title: "S-Tier Highlights", note: "Máximo valor real, ya descontados los requisitos." },
    { key: "expiring", title: "Expiring Soon", note: "Caduca o se renueva en los próximos días." },
    { key: "permanent", title: "Permanently Free", note: "Free tier permanente, sin fecha de fin." },
    { key: "redeemed", title: "Already Redeemed", note: "Ya canjeado por ti." },
    { key: "collection", title: "My Collection", note: "Guardado en tu colección." },
    { key: "archived", title: "Archived", note: "Caducado o retirado. El historial se conserva." }
  ];

  function el(tag, attrs, kids) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] === null || attrs[k] === undefined) return;
        if (k === "text") node.textContent = attrs[k];
        else if (k === "className") node.className = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    (kids || []).forEach(function (kid) {
      if (kid) node.appendChild(typeof kid === "string" ? document.createTextNode(kid) : kid);
    });
    return node;
  }

  function parseDate(iso) {
    if (!iso) return null;
    var d = new Date(iso);
    return isNaN(d.getTime()) ? null : d;
  }

  function daysUntil(iso) {
    var d = parseDate(iso);
    if (!d) return null;
    return Math.ceil((d.getTime() - Date.now()) / DAY);
  }

  function countdownLabel(days) {
    if (days === null) return "";
    if (days < 0) return "caducado hace " + Math.abs(days) + (Math.abs(days) === 1 ? " día" : " días");
    if (days === 0) return "caduca hoy";
    if (days === 1) return "caduca mañana (1 día)";
    return "caduca en " + days + " días";
  }

  function cardState(b) {
    var f = b.flags || {};
    var r = b.requirements || {};
    if (f.creditCard === true || r.card === true || r.card === "required" || r.card === "yes") return "yes";
    if (r.card === "no" && f.creditCard !== true) return "no";
    return "unverified";
  }

  function isStudentVerified(b) {
    var f = b.flags || {};
    var r = b.requirements || {};
    if (f.studentVerification === true) return true;
    var text = [r.identity, r.verification, f.identity].filter(Boolean).join(" ").toLowerCase();
    return /sheerid|estudiante|student|educac|school|universi|isic/.test(text);
  }

  function flagsOf(b) {
    var f = b.flags || {};
    var r = b.requirements || {};
    return {
      creditCard: cardState(b) === "yes",
      cardState: cardState(b),
      autoRenewal: f.autoRenewal === true || !!(b.autoRenewal && b.autoRenewal.risk),
      identity: f.identity === true || !!(r.identity && r.identity !== "none" && r.identity !== false),
      region: f.region === true || !!(r.region && r.region !== "global" && r.region !== "ES" && r.region !== "none"),
      newUserOnly: f.newUserOnly === true || r.newUserOnly === true
    };
  }

  function isUrgent(b) {
    var d = daysUntil(b.deadline);
    if (d !== null && d >= 0 && d <= 2) return true;
    var rd = daysUntil(b.autoRenewal && b.autoRenewal.date);
    if (rd !== null && rd >= 0 && rd <= 2 && b.autoRenewal.risk) return true;
    return false;
  }

  function sortCards(list) {
    return list.slice().sort(function (a, b) {
      var ra = RANK_ORDER[a.rank] === undefined ? 9 : RANK_ORDER[a.rank];
      var rb = RANK_ORDER[b.rank] === undefined ? 9 : RANK_ORDER[b.rank];
      if (ra !== rb) return ra - rb;
      var da = daysUntil(a.deadline);
      var db = daysUntil(b.deadline);
      if (da !== null && db !== null) return da - db;
      if (da !== null) return -1;
      if (db !== null) return 1;
      return String(a.name).localeCompare(String(b.name));
    });
  }

  function cardFor(b) {
    var flags = flagsOf(b);
    var rank = b.rank || "unverified";
    var valueText = b.value && b.value.verified === true && b.value.display
      ? b.value.display
      : "unverified";

    var head = el("div", { className: "card-top" }, [
      el("div", null, [
        el("h3", { text: b.name || b.plan || b.id }),
        el("div", { className: "issuer", text: [b.issuer, b.plan].filter(Boolean).join(" · ") })
      ]),
      el("span", { className: "rank rank-" + rank, text: rank === "unverified" ? "UNVERIFIED" : rank })
    ]);

    var value = el("div", {
      className: "value" + (valueText === "unverified" ? " unverified" : ""),
      text: valueText === "unverified" ? "Valor: unverified" : "Valor: " + valueText
    });

    var days = daysUntil(b.deadline);
    var deadlineText;
    if (days === null && b.validity) {
      deadlineText = "Vigencia limitada: " + b.validity;
    } else if (days === null) {
      deadlineText = "Sin caducidad (free tier permanente)";
    } else {
      deadlineText = "Caduca el " + b.deadline.slice(0, 10) + " · " + countdownLabel(days);
    }
    var deadlineClass = "deadline" + (days === null ? " none" : (days <= 2 ? " soon" : ""));

    var chips = el("div", { className: "chips" });
    var cardChipClass = flags.cardState === "yes" ? "card-req" : (flags.cardState === "no" ? "no-card" : "warn");
    var cardChipText = flags.cardState === "yes" ? "Requiere tarjeta" : (flags.cardState === "no" ? "Sin tarjeta" : "Tarjeta: unverified");
    chips.appendChild(el("span", { className: "chip " + cardChipClass, text: cardChipText }));
    if (flags.autoRenewal) chips.appendChild(el("span", { className: "chip warn", text: b.autoRenewal && b.autoRenewal.risk ? "Riesgo de cargo" : "Auto-renovación" }));
    if (flags.identity) chips.appendChild(el("span", { className: "chip warn", text: "Identidad" }));
    if (flags.region) chips.appendChild(el("span", { className: "chip info", text: "Región: " + ((b.requirements || {}).region || "restringida") }));
    if (flags.newUserOnly) chips.appendChild(el("span", { className: "chip info", text: "Solo nuevos" }));
    if (isStudentVerified(b)) chips.appendChild(el("span", { className: "chip info", text: "Estudiante / SheerID" }));
    if (b.status === "archived") chips.appendChild(el("span", { className: "chip", text: "Archivado" }));

    var req = b.requirements || {};
    var reqs = el("ul", { className: "reqs" }, [
      el("li", null, [el("b", { text: "País: " }), req.country || "unverified"]),
      el("li", null, [el("b", { text: "Tarjeta: " }), flags.cardState === "yes" ? "sí (descartar)" : flags.cardState]),
      el("li", null, [el("b", { text: "Identidad: " }), req.identity || "no"]),
      el("li", null, [el("b", { text: "Región: " }), req.region || "global"]),
      el("li", null, [el("b", { text: "Solo nuevos: " }), flags.newUserOnly ? "sí" : "no"])
    ]);

    var foot = el("div", { className: "card-foot" }, [
      el("span", { text: "Última comprobación: " + (b.lastChecked || "unverified") }),
      el("a", { href: b.officialUrl || "#", target: "_blank", rel: "noopener noreferrer", text: "Fuente oficial ↗" })
    ]);

    var kids = [head, value, el("div", { className: deadlineClass, text: deadlineText }), chips, reqs, foot];

    if (b.evidence && b.evidence.length) {
      var quoteBox = el("div", null);
      b.evidence.forEach(function (ev) {
        quoteBox.appendChild(el("blockquote", { text: "“" + ev.quote + "” — " + ev.url }));
      });
      kids.push(el("details", { className: "evidence" }, [el("summary", { text: "Evidencia verificada" }), quoteBox]));
    }

    var classes = "card";
    if (rank === "unverified") classes += " unverified";
    if (isUrgent(b)) classes += " urgent";
    if (b.status === "archived") classes += " archived";
    return el("article", { className: classes, id: "card-" + b.id }, kids);
  }

  function isRedeemed(b) { return b.status === "redeemed" || b.redeemed === true; }
  function isCollected(b) { return b.status === "collected" || b.collected === true; }

  function sectionList(key, all, meta) {
    var scanDay = (meta.lastScan || "").slice(0, 10);
    return all.filter(function (b) {
      var d = daysUntil(b.deadline);
      var active = b.status !== "archived" && !isRedeemed(b) && !isCollected(b);
      switch (key) {
        case "today": return active && (String(b.lastChecked || "").slice(0, 10) === scanDay || String(b.firstSeen || "").slice(0, 10) === scanDay);
        case "stier": return active && b.rank === "S";
        case "expiring": return active && ((d !== null && d >= 0 && d <= 30) || isUrgent(b));
        case "permanent": return active && !b.deadline && !b.validity;
        case "redeemed": return isRedeemed(b);
        case "collection": return isCollected(b);
        case "archived": return b.status === "archived";
      }
      return false;
    });
  }

  function buildAlerts(all, meta) {
    var out = [];
    var scanDay = (meta.lastScan || "").slice(0, 10);
    all.forEach(function (b) {
      if (b.status === "archived" || isRedeemed(b) || isCollected(b)) return;
      if (b.rank === "S" && (String(b.firstSeen || "").slice(0, 10) === scanDay)) {
        out.push(el("div", null, [el("strong", { text: "S-tier nuevo: " }), b.name + " — " + (b.officialUrl || "")]));
      }
    });
    all.forEach(function (b) {
      var d = daysUntil(b.deadline);
      if (b.status !== "archived" && !isRedeemed(b) && !isCollected(b) && d !== null && d >= 0 && d <= 2) {
        out.push(el("div", null, [el("strong", { text: "Caduca en <48h: " }), b.name + " — " + countdownLabel(d)]));
      }
      var rd = daysUntil(b.autoRenewal && b.autoRenewal.date);
      if (b.status !== "archived" && !isRedeemed(b) && !isCollected(b) && rd !== null && rd >= 0 && rd <= 2 && b.autoRenewal && b.autoRenewal.risk) {
        out.push(el("div", null, [el("strong", { text: "Riesgo de cargo en <48h: " }), b.name + " — renueva el " + b.autoRenewal.date.slice(0, 10)]));
      }
      if (b.status !== "archived" && !isRedeemed(b) && !isCollected(b) && b.autoRenewal && b.autoRenewal.risk) {
        out.push(el("div", null, [el("strong", { text: "Riesgo de cargo: " }), b.name + " — " + (b.autoRenewal.note || "revisa la renovación automática")]));
      }
    });
    return out.slice(0, 5);
  }

  function render(data) {
    var all = (data.benefits || []).slice();
    var meta = data.meta || {};
    var app = document.getElementById("app");
    var tabs = document.getElementById("tabs");
    var banner = document.getElementById("alert-banner");
    var profileBox = document.getElementById("profile");
    var footer = document.getElementById("footer-meta");

    app.textContent = "";
    tabs.textContent = "";

    var p = meta.profile || {};
    profileBox.textContent = "";
    [
      "País: " + (p.country || "ES"),
      "Sin tarjeta de crédito",
      "Acepta estudiante / SheerID",
      "Sin canjes todavía",
      "Escaneo: " + (meta.lastScan || "unverified")
    ].forEach(function (t) { profileBox.appendChild(el("span", { text: t })); });

    var alerts = buildAlerts(all, meta);
    if (alerts.length) {
      banner.hidden = false;
      banner.textContent = "";
      banner.appendChild(el("strong", { text: "Avisos (" + alerts.length + "/5)" }));
      alerts.forEach(function (a) { banner.appendChild(a); });
    } else {
      banner.hidden = true;
      banner.textContent = "";
    }

    var state = { section: "all" };
    var tabDefs = [{ key: "all", title: "Todas" }].concat(SECTIONS);

    function counts() {
      var c = { all: all.filter(function (b) { return b.status !== "archived"; }).length };
      SECTIONS.forEach(function (s) { c[s.key] = sectionList(s.key, all, meta).length; });
      return c;
    }

    function paint() {
      tabs.textContent = "";
      var c = counts();
      tabDefs.forEach(function (t) {
        var btn = el("button", { type: "button", className: state.section === t.key ? "active" : "" }, [
          t.title + " ", el("span", { className: "count", text: "(" + (c[t.key] || 0) + ")" })
        ]);
        btn.addEventListener("click", function () { state.section = t.key; paint(); });
        tabs.appendChild(btn);
      });

      app.textContent = "";
      SECTIONS.forEach(function (s) {
        if (state.section !== "all" && state.section !== s.key) return;
        var list = sortCards(sectionList(s.key, all, meta));
        var sec = el("section", { className: "section", id: "sec-" + s.key });
        sec.appendChild(el("div", { className: "section-head" }, [
          el("h2", { text: s.title }),
          el("span", { className: "n", text: list.length + (list.length === 1 ? " beneficio" : " beneficios") })
        ]));
        sec.appendChild(el("p", { className: "section-note", text: s.note }));
        if (list.length) {
          var cards = el("div", { className: "cards" });
          list.forEach(function (b) { cards.appendChild(cardFor(b)); });
          sec.appendChild(cards);
        } else {
          var emptyText = {
            today: "Sin novedades en este escaneo.",
            stier: "Todavía no hay beneficios S-tier confirmados.",
            expiring: "Nada caduca en los próximos 30 días.",
            permanent: "Sin free tiers permanentes confirmados todavía.",
            redeemed: "Aún no has canjeado nada.",
            collection: "Tu colección está vacía.",
            archived: "Nada archivado todavía."
          }[s.key] || "Vacío.";
          sec.appendChild(el("p", { className: "empty", text: emptyText }));
        }
        app.appendChild(sec);
      });
    }

    paint();

    footer.textContent = "Último escaneo: " + (meta.lastScan || "unverified") +
      " · Beneficios registrados: " + all.length +
      " · Informe: " + (meta.lastReport || "reports/");
  }

  fetch(DATA_URL, { cache: "no-store" })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(render)
    .catch(function (err) {
      var app = document.getElementById("app");
      app.textContent = "";
      app.appendChild(el("p", { className: "empty", text: "No se pudo cargar data/benefits.json (" + err.message + ")." }));
      document.getElementById("footer-meta").textContent = "Error de carga: " + err.message;
    });
})();
