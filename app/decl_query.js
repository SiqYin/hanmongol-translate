/* decl_query.js — 蒙語變格／變位表與反查索引按需加載層（兼容 file:// 與 http） */
(function () {
  "use strict";

  var loaded = { decl: false, idx: false, ex: false };
  var loading = { decl: false, idx: false, ex: false };
  var waiters = { decl: [], idx: [], ex: [] };

  function loadScript(file, key, cb) {
    if (loaded[key]) return cb(true);
    if (loading[key]) {
      waiters[key].push(cb);
      return;
    }
    loading[key] = true;
    waiters[key] = [cb];

    var s = document.createElement("script");
    s.src = file;
    s.async = true;
    s.onload = function () {
      loaded[key] = true;
      loading[key] = false;
      var q = waiters[key] || [];
      waiters[key] = [];
      q.forEach(function (f) { try { f(true); } catch (e) {} });
    };
    s.onerror = function () {
      loading[key] = false;
      var q = waiters[key] || [];
      waiters[key] = [];
      q.forEach(function (f) { try { f(false); } catch (e) {} });
    };
    document.head.appendChild(s);
  }

  function ensure(cb) {
    var needDecl = !loaded.decl && !window.MNDECL;
    var needIdx = !loaded.idx && !window.FORMIDX;
    if (!needDecl && !needIdx) return cb(true);
    var left = (needDecl ? 1 : 0) + (needIdx ? 1 : 0);
    function done() {
      if (--left === 0) cb(!!(window.MNDECL || window.FORMIDX));
    }
    if (needDecl) loadScript("decl.js", "decl", done);
    if (needIdx) loadScript("form_index.js", "idx", done);
  }

  function ensureExamples(cb) {
    if (loaded.ex || window.MNEX) { loaded.ex = true; return cb(true); }
    loadScript("mnex.js", "ex", cb);
  }

  function lookupForm(word) {
    var k = String(word || "").toLowerCase().trim();
    if (!k) return [];
    var idx = window.FORMIDX || {};
    var hits = idx[k] ? idx[k].slice() : [];
    if (!hits.length && window.MNMorph) {
      hits = window.MNMorph.analyze(k, function (lem) {
        return !!(window.MN2ZH && window.MN2ZH[lem]) || !!(window.MNDETAIL && window.MNDETAIL[lem]);
      });
    }
    return hits;
  }

  function getTable(lemma) {
    var k = String(lemma || "").toLowerCase().trim();
    if (!k) return null;
    if (window.MNDECL && window.MNDECL[k]) return window.MNDECL[k];
    if (window.MNMorph) {
      var d = window.MNMorph.declineNoun(k);
      if (d) return ["n", [d.nom, d.gen, d.dat, d.acc, d.abl, d.ins, d.com, d.pl]];
    }
    return null;
  }

  function examplesOf(word) {
    if (!window.MNEX) return null;
    var k = String(word || "").toLowerCase().trim();
    return window.MNEX[k] || null;
  }

  window.DeclQuery = {
    ensure: ensure,
    lookup: lookupForm,
    table: getTable,
    ready: function () { return !!(window.MNDECL && window.FORMIDX); }
  };

  window.MnExamples = {
    ensure: ensureExamples,
    of: examplesOf,
    ready: function () { return !!window.MNEX; }
  };
})();
