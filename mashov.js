/* שליחה ישירה למשוב – נטען מהסימנייה "📤 שליחה למשוב" כשנמצאים באתר משוב (web.mashov.info).
   קורא את מה שאפליקציית הציונים העתיקה (נוכחות שיעורים + ציוני מבחנים), ממלא את משוב דרך ה-API שלו
   (באותה התחברות שכבר פתוחה בדפדפן), ומחזיר הודעת אישור שמדביקים/קולטים באפליקציה. */
(function () {
  if (location.host !== 'web.mashov.info') { alert('הסימנייה עובדת רק בתוך אתר משוב (web.mashov.info), אחרי התחברות.'); return; }
  if (window.__peSendOpen) return;
  window.__peSendOpen = true;

  var TOPIC_CODE = 792; // אתלטיקה
  var DELIVERY = 1; // פיזי
  var TEST_TYPE = 25; // מבחן
  var TEST_RATE = 4;

  // ---------- פאנל ----------
  var box = document.createElement('div');
  box.setAttribute('dir', 'rtl');
  box.style.cssText = 'position:fixed;z-index:2147483647;top:70px;left:20px;width:460px;max-height:80vh;overflow:auto;background:#fff;color:#15172b;' +
    'border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.3);font:15px/1.45 Arial,sans-serif;padding:16px 18px;border:2px solid #3f6ad8';
  box.innerHTML = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="font-size:18px;flex:1">📤 שליחה למשוב מאפליקציית הציונים</b>' +
    '<button data-x style="border:0;background:#eee;border-radius:8px;padding:4px 10px;cursor:pointer">✕</button></div>' +
    '<div data-step1><div style="color:#555;margin-bottom:6px">הנתונים שהאפליקציה העתיקה מודבקים כאן אוטומטית. אם השדה ריק – לוחצים בו ו-Ctrl+V.</div>' +
    '<textarea data-in style="width:100%;height:70px;box-sizing:border-box;font:12px monospace;direction:ltr"></textarea>' +
    '<div data-sum style="margin:8px 0;color:#333"></div>' +
    '<button data-go style="width:100%;padding:10px;border:0;border-radius:10px;background:#3f6ad8;color:#fff;font-size:16px;font-weight:700;cursor:pointer" disabled>שליחה למשוב</button></div>' +
    '<div style="margin-top:8px;text-align:center"><button data-hc style="border:0;background:none;color:#3f6ad8;text-decoration:underline;cursor:pointer;font-size:13px">📋 העתקת כיתות האם של התלמידים (לאפליקציה)</button></div>' +
    '<div style="margin-top:4px;text-align:center"><button data-just style="border:0;background:none;color:#3f6ad8;text-decoration:underline;cursor:pointer;font-size:13px">📋 העתקת הצדקות החיסורים (לאפליקציה)</button></div>' +
    '<div data-log style="margin-top:10px;font-size:13px;white-space:pre-wrap"></div>' +
    '<div data-done style="display:none;margin-top:10px"><button data-copy style="width:100%;padding:10px;border:0;border-radius:10px;background:#1f9d55;color:#fff;font-size:16px;font-weight:700;cursor:pointer">📋 העתקת האישור לאפליקציה</button>' +
    '<div style="color:#555;margin-top:6px">אחרי ההעתקה: חוזרים לאפליקציה ולוחצים "📥 קליטת אישור".</div></div>';
  document.body.appendChild(box);
  var $ = function (s) { return box.querySelector(s); };
  var log = function (t, color) { var d = document.createElement('div'); d.textContent = t; if (color) d.style.color = color; $('[data-log]').appendChild(d); box.scrollTop = box.scrollHeight; };
  $('[data-x]').onclick = function () { box.remove(); window.__peSendOpen = false; };

  var payload = null, receipt = '';
  function parseIn() {
    payload = null;
    var t = $('[data-in]').value.trim();
    try { var p = JSON.parse(t); if (p && p.app === 'pe-grades' && p.kind === 'mashov-send') payload = p; } catch (e) {}
    if (!payload) { $('[data-sum]').textContent = t ? 'זה לא נראה כמו נתונים מהאפליקציה. לוחצים שוב "שליחה ישירה למשוב" באפליקציה ומדביקים כאן.' : ''; $('[data-go]').disabled = true; return; }
    var nL = {}; payload.lessons.forEach(function (l) { nL[l.id] = 1; });
    var nR = 0; payload.tests.forEach(function (t) { nR += t.rows.length; });
    $('[data-sum]').textContent = 'מוכן לשליחה: ' + Object.keys(nL).length + ' שיעורים, ' + payload.tests.length + ' מבחנים (' + nR + ' ציונים).';
    $('[data-go]').disabled = false;
  }
  $('[data-in]').addEventListener('input', parseIn);
  if (navigator.clipboard && navigator.clipboard.readText) {
    navigator.clipboard.readText().then(function (t) { if (t && !$('[data-in]').value) { $('[data-in]').value = t; parseIn(); } }, function () {});
  }

  // ---------- API ----------
  function hdr() { return { 'X-Csrf-Token': localStorage.getItem('X-Csrf-Token') || '', 'Content-Type': 'application/json' }; }
  function api(method, path, body) {
    if (window.__peDry && method !== 'GET') { (window.__peDryLog = window.__peDryLog || []).push({ m: method, p: path, b: body }); return Promise.resolve(path.indexOf('gradingEvents') > 0 && /gradingEvents$/.test(path) ? null : {}); }
    return fetch('/api/' + path, { method: method, credentials: 'include', headers: hdr(), body: body ? JSON.stringify(body) : undefined }).then(function (r) {
      if (r.status === 401) throw new Error('ההתחברות למשוב פגה – צריך להתחבר מחדש');
      if (!r.ok) return r.text().then(function (t) { throw new Error('משוב החזיר שגיאה ' + r.status + (t ? ': ' + t.slice(0, 160) : '')); });
      return r.text().then(function (t) { try { return t ? JSON.parse(t) : null; } catch (e) { return t; } });
    });
  }
  var get = function (p) { return api('GET', p); };

  // ---------- התאמת שמות ----------
  function norm(s) { return String(s || '').replace(/["'״׳`\-–.,()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function words(s) { return norm(s).split(' ').filter(Boolean); }
  function mName(st) { return norm((st.familyName || '') + ' ' + (st.privateName || '')); }
  function matchStudent(name, list) {
    var n = norm(name), w = words(name);
    var ex = list.filter(function (s) { return mName(s) === n; }); if (ex.length === 1) return ex[0];
    var sub = list.filter(function (s) { var mw = words(mName(s)); return w.every(function (x) { return mw.indexOf(x) >= 0; }); }); if (sub.length === 1) return sub[0];
    var sup = list.filter(function (s) { var mw = words(mName(s)); return mw.length && mw.every(function (x) { return w.indexOf(x) >= 0; }); }); if (sup.length === 1) return sup[0];
    // שם משפחה + אות ראשונה של השם הפרטי (שמות חיבה, למשל מישה/מיכאל)
    var fam = list.filter(function (s) { return norm(s.familyName) === w[0] && norm(s.privateName).charAt(0) === (w[1] || '').charAt(0); }); if (fam.length === 1) return fam[0];
    return null;
  }

  // ---------- כיתות אם: לכל קבוצת חנ"ג – שם התלמיד והכיתה שלו ----------
  $('[data-hc]').onclick = function () {
    var b = $('[data-hc]'); b.disabled = true; b.textContent = 'אוסף…';
    var meP = get('user/details').then(function (u) { return u.userId; }, function () { var c = localStorage.getItem('__peMe'); if (c) return c; var m = location.pathname.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/); if (m) return m[0]; throw new Error('לא זוהה משתמש'); });
    meP.then(function (me) { return get('teachers/' + me + '/groups'); }).then(function (gs) {
      gs = gs.filter(function (g) { return /חינוך גופני/.test(g.groupName || ''); });
      var out = {};
      return Promise.all(gs.map(function (g) { return get('groups/' + g.groupId + '/students').then(function (sts) {
        out[String(g.groupName).replace(/^חינוך גופני\s*/, '').trim()] = sts.map(function (s) { return [(s.familyName || '') + ' ' + (s.privateName || ''), (s.classCode || '') + (s.classNum || '')]; });
      }); })).then(function () {
        var txt = JSON.stringify({ app: 'pe-grades', kind: 'mashov-classes', groups: out });
        return navigator.clipboard.writeText(txt).then(function () { b.textContent = '✓ הועתק – באפליקציה: הגדרות ← "כיתות אם מהמשוב"'; }, function () { prompt('העתיקו (Ctrl+C):', txt); b.textContent = 'הועתק'; });
      });
    }).catch(function (e) { b.disabled = false; b.textContent = 'שגיאה: ' + e.message; });
  };

  // ---------- הצדקות: חיסורים/איחורים שהמחנכות הצדיקו (justified > 0) ----------
  $('[data-just]').onclick = function () {
    var b = $('[data-just]'); b.disabled = true; b.textContent = 'אוסף…';
    var meP = get('user/details').then(function (u) { return u.userId; }, function () { var c = localStorage.getItem('__peMe'); if (c) return c; var m = location.pathname.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/); if (m) return m[0]; throw new Error('לא זוהה משתמש'); });
    meP.then(function (me) { return get('teachers/' + me + '/groups'); }).then(function (gs) {
      gs = gs.filter(function (g) { return /חינוך גופני/.test(g.groupName || ''); });
      var out = {}, n = 0;
      return Promise.all(gs.map(function (g) { return get('groups/' + g.groupId + '/behave').then(function (evs) {
        out[String(g.groupName).replace(/^חינוך גופני\s*/, '').trim()] = (evs || []).filter(function (e) { return e.achvaEvent && (e.achvaEvent.eventCode === 7 || e.achvaEvent.eventCode === 4) && e.achvaEvent.justified > 0 && e.lessonLog; })
          .map(function (e) { n++; return [(e.student.familyName || '') + ' ' + (e.student.privateName || ''), String(e.lessonLog.lessonDate).slice(0, 10), e.lessonLog.lesson, e.achvaEvent.eventCode === 7 ? 'a' : 'lt']; });
      }); })).then(function () {
        var txt = JSON.stringify({ app: 'pe-grades', kind: 'mashov-justified', groups: out });
        return navigator.clipboard.writeText(txt).then(function () { b.textContent = '✓ הועתקו ' + n + ' הצדקות – באפליקציה: הגדרות ← "הצדקות חיסורים מהמשוב"'; }, function () { prompt('העתיקו (Ctrl+C):', txt); b.textContent = 'הועתק'; });
      });
    }).catch(function (e) { b.disabled = false; b.textContent = 'שגיאה: ' + e.message; });
  };

  // ---------- שליחה ----------
  $('[data-go]').onclick = function () {
    if (!payload) return;
    $('[data-go]').disabled = true; $('[data-in]').disabled = true;
    run().catch(function (e) { log('⛔ ' + e.message, '#c0392b'); $('[data-go]').disabled = false; $('[data-in]').disabled = false; });
  };

  function run() {
    var me, groups = {}, achvas = {}, history = {};
    var out = [], lessonRes = {}, testsOk = true;
    log('מתחבר למשוב…');
    return get('user/details').then(function (u) { try { localStorage.setItem('__peMe', u.userId); } catch (e) {} return u; }, function (e) {
      var c = localStorage.getItem('__peMe'); if (c) return { userId: c };
      var m = location.pathname.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/); if (m) return { userId: m[0] };
      throw new Error('לא הצלחתי לזהות את המשתמש. פתחו במשוב "הזנת נתוני שיעור" ולחצו שוב על הסימנייה.');
    }).then(function (u) {
      me = u.userId;
      return Promise.all([get('teachers/' + me + '/groups'), get('teachers/' + me + '/achvas'), get('teachers/' + me + '/lessons/history')]);
    }).then(function (r) {
      r[0].forEach(function (g) { var nm = String(g.groupName || '').replace(/^חינוך גופני\s*/, '').trim(); groups[nm] = g.groupId; });
      r[1].forEach(function (a) { achvas[a.name] = a; });
      r[2].forEach(function (h) { var L = h.lessonLog; if (L) history[L.groupId + '|' + String(L.lessonDate).slice(0, 10) + '|' + L.lesson] = 1; });
      // ---- נוכחות ----
      var seq = Promise.resolve();
      payload.lessons.forEach(function (l) {
        seq = seq.then(function () { return sendLesson(l); });
      });
      return seq;
    }).then(function () {
      var seq = Promise.resolve();
      payload.tests.forEach(function (t) { seq = seq.then(function () { return sendTest(t); }); });
      return seq;
    }).then(finish);

    function res(id, part) {
      var r = lessonRes[id] = lessonRes[id] || { ok: true, miss: [], why: [] };
      if (part.miss) r.miss = r.miss.concat(part.miss);
      if (part.fail) { r.ok = false; r.why.push(part.fail); }
    }
    function sendLesson(l) {
      var gid = groups[l.group], tag = l.date.split('-').reverse().join('/') + ' שיעור ' + l.lesson + ' · ' + l.group;
      if (!gid) { log('✗ ' + tag + ': הקבוצה לא נמצאה במשוב', '#c0392b'); res(l.id, { fail: 'הקבוצה ' + l.group + ' לא נמצאה' }); return; }
      if (!l.lesson) { log('✗ ' + tag + ': אין מספר שיעור', '#c0392b'); res(l.id, { fail: 'אין מספר שיעור' }); return; }
      if (l.cancelled) { log('↷ ' + tag + ': שיעור שלא התקיים – לא הוזן (להזין ידנית)', '#b7791f'); res(l.id, { fail: 'שיעור שלא התקיים' }); return; }
      if (history[gid + '|' + l.date + '|' + l.lesson]) { log('✓ ' + tag + ': כבר קיים במשוב'); res(l.id, {}); return; }
      return get('groups/' + gid + '/students?date=' + l.date + 'T00:00:00Z').then(function (sts) {
        var evs = [], miss = [];
        l.marks.forEach(function (m) {
          var st = matchStudent(m.n, sts);
          if (!st) { miss.push(m.n); return; }
          m.ev.forEach(function (en) {
            var a = achvas[en]; if (!a) return;
            evs.push({ classCode: st.classCode, classNum: st.classNum, eventCode: a.code, eventName: a.name, justifiable: !!a.justifiable, justified: -1, reporterGuid: me, studentGuid: st.studentGuid, studentName: mName(st) });
          });
        });
        var body = { lessonLog: { groupId: gid, homeWork: null, lesson: l.lesson, lessonDate: l.date + 'T00:00:00Z', lessonMethods: null, lessontype: 1, reporterGuid: me, tookPlace: true, lessonDeliveryMethod: DELIVERY, lessonTopicCode: TOPIC_CODE }, achvaEvents: evs, achvaRemarks: [] };
        return api('PUT', 'lessons', body).then(function () {
          history[gid + '|' + l.date + '|' + l.lesson] = 1;
          log('✓ ' + tag + (evs.length ? ' · ' + evs.length + ' אירועים' : ' · ללא אירועים') + (miss.length ? ' · לא נמצאו: ' + miss.join(', ') : ''), miss.length ? '#b7791f' : '#1f7a46');
          res(l.id, { miss: miss });
        }, function (e) { log('✗ ' + tag + ': ' + e.message, '#c0392b'); res(l.id, { fail: e.message.slice(0, 60) }); });
      });
    }
    function sendTest(t) {
      var gid = groups[t.group], tag = t.name + ' · ' + t.group;
      if (!gid) { log('✗ ' + tag + ': הקבוצה לא נמצאה במשוב', '#c0392b'); testsOk = false; return; }
      var evId;
      // אותו מבחן בשמות שונים: "ריצת 60 מ'" = "ריצת 60 מטר", "ריצת 10X4" = "10x4", "ריצת 1000" = "ריצת 1000 מטר"
      var evKey = function (nm) { return norm(nm).toLowerCase().split(' ').filter(function (w) { return w && w !== 'ריצת' && w !== 'ריצה' && w !== 'מטר' && w !== 'מ' && w !== 'מ׳'; }).join(''); };
      var findEv = function () { return get('groups/' + gid + '/gradingEvents').then(function (evs) {
        var ex = evs.filter(function (e) { return norm(e.gradingEventName) === norm(t.name); });
        var m = ex.length ? ex : evs.filter(function (e) { return e.gradeTypeId === TEST_TYPE && evKey(e.gradingEventName) === evKey(t.name); });
        return m.sort(function (a, b) { return b.id - a.id; })[0]; }); };
      return findEv().then(function (ev) {
        if (ev) { if (norm(ev.gradingEventName) !== norm(t.name)) log('↔ ' + tag + ' = "' + ev.gradingEventName + '" במשוב'); return ev; }
        var d = t.date + 'T00:00:00';
        return api('PUT', 'groups/' + gid + '/gradingEvents', { eDate: d, gradingEventComponents: [], groupId: gid, rate: TEST_RATE, showRateInStudents: false, showComponentsInStudents: false, isDraft: false, creatorId: me, name: t.name, visibleFrom: d, gradeType: TEST_TYPE, gradingEventSkills: [] })
          .then(findEv).then(function (e2) { if (!e2) throw new Error('האירוע לא נוצר'); log('＋ נוצר אירוע ציון: ' + tag); return e2; });
      }).then(function (ev) {
        evId = ev.id;
        return Promise.all([get('groups/' + gid + '/students'), get('groups/' + gid + '/gradingEvents/' + evId + '/grades')]);
      }).then(function (r) {
        var sts = r[0], cur = {}, miss = [], byGuid = {};
        (r[1] || []).forEach(function (g) { cur[g.studentGuid] = g; });
        t.rows.forEach(function (row) {
          var st = matchStudent(row.n, sts); if (!st) { miss.push(row.n); return; }
          byGuid[st.studentGuid] = row;
        });
        var grades = [];
        sts.forEach(function (st) {
          var c = cur[st.studentGuid], row = byGuid[st.studentGuid];
          if (!c && !row) return;
          var o = { studentGuid: st.studentGuid, studentId: st.studentId, familyName: st.familyName, privateName: st.privateName, classCode: st.classCode, classNum: st.classNum, gender: st.gender, birthDate: st.birthDate, hebrewBirthDate: st.hebrewBirthDate,
            studentName: (st.familyName + ' ' + st.privateName).trim(), hasComponents: false, isInvalid_grade: false, isInvalid_textualGrade: false, isInvalid_gradecomment: false };
          if (c && c.grade !== undefined && c.grade !== null) o.grade = c.grade;
          if (c && c.gradecomment) o.gradecomment = c.gradecomment;
          if (row) {
            if (String(o.grade) !== String(row.g)) { o.grade = String(row.g); o.isDirty_grade = true; }
            if ((o.gradecomment || '') !== (row.c || '')) { o.gradecomment = row.c || ''; o.isDirty_gradecomment = true; }
          }
          grades.push(o);
        });
        var nCh = grades.filter(function (g) { return g.isDirty_grade || g.isDirty_gradecomment; }).length;
        if (miss.length) testsOk = false;
        if (!nCh) { log('✓ ' + tag + ': כבר מעודכן' + (miss.length ? ' · לא נמצאו: ' + miss.join(', ') : ''), miss.length ? '#b7791f' : '#1f7a46'); return; }
        return api('PUT', 'groups/' + gid + '/gradingEvents/' + evId + '/grades', { grades: grades, componentGrades: [] }).then(function () {
          log('✓ ' + tag + ': ' + nCh + ' ציונים' + (miss.length ? ' · לא נמצאו: ' + miss.join(', ') : ''), miss.length ? '#b7791f' : '#1f7a46');
        });
      }).catch(function (e) { testsOk = false; log('✗ ' + tag + ': ' + e.message, '#c0392b'); });
    }
    function finish() {
      Object.keys(lessonRes).forEach(function (id) {
        var r = lessonRes[id];
        out.push(r.ok ? '#' + id + ' ✓' + (r.miss.length ? ' חוץ מ: ' + r.miss.join(', ') : '') : '#' + id + ' ✗ ' + r.why.join('; '));
      });
      if (payload.tests.length) out.push(testsOk ? 'GRADES ✓ ' + payload.t0 : 'GRADES ✗');
      receipt = 'אישור משוב\n' + out.join('\n');
      log('— הסתיים —');
      $('[data-done]').style.display = 'block';
      var copy = function () { return navigator.clipboard.writeText(receipt).then(function () { $('[data-copy]').textContent = '✓ הועתק – חוזרים לאפליקציה ולוחצים "קליטת אישור"'; }); };
      copy().catch(function () {});
      $('[data-copy]').onclick = function () { copy().catch(function () { prompt('העתיקו את האישור:', receipt); }); };
    }
  }
})();
