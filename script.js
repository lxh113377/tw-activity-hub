(function(){
  var peopleEl = document.getElementById('people');
  var slotsEl  = document.getElementById('slots');
  var hoursEl  = document.getElementById('hours');
  var tbody    = document.querySelector('#table tbody');
  var hint     = document.getElementById('hint');
  var form     = document.getElementById('form');
  var copyBtn  = document.getElementById('copyBtn');
  var csvBtn   = document.getElementById('csvBtn');
  var lastShift = [];

  function pad(n){ return n < 10 ? '0' + n : '' + n; }

  function readNum(el, min, max, def){
    var v = parseInt(el.value, 10);
    if (isNaN(v)) v = def;
    return Math.max(min, Math.min(max, v));
  }

  /* 轮转分配：从上一次的人后面一位开始，保证同一人不连排 */
  function build(){
    var people = readNum(peopleEl, 2, 20, 6);
    var slots  = readNum(slotsEl, 2, 14, 8);
    var hours  = Math.max(0.5, Math.min(8, parseFloat(hoursEl.value) || 2));

    var start = 8 * 60;
    var step  = hours * 60;
    var assign = [];
    var seq = [];
    var lastIndex = -1;
    var counts = new Array(people).fill(0);

    for (var i = 0; i < slots; i++){
      var idx = (lastIndex + 1) % people;
      assign.push(idx);
      counts[idx]++;
      seq.push(counts[idx]);
      lastIndex = idx;
    }

    var rows = '';
    lastShift = [];
    for (var s = 0; s < slots; s++){
      var t1 = start + s * step;
      var t2 = t1 + step;
      var label = pad(Math.floor(t1/60)) + ':' + pad(t1%60) + '–' +
                  (t2 >= 1440 ? '次日 ' : '') + pad(Math.floor(t2/60)%24) + ':' + pad(t2%60);
      var who = '第 ' + (assign[s] + 1) + ' 组';
      var rep = seq[s] > 1;
      rows += '<tr' + (rep ? ' class="same"' : '') + '><td>' + (s + 1) + '</td><td>' + label +
              '</td><td>' + who + (rep ? ' <span class="rep">重复</span>' : '') +
              '</td><td>' + (rep ? '本轮第 ' + seq[s] + ' 次' : '首次') + '</td></tr>';
      lastShift.push([s + 1, label, who]);
    }
    tbody.innerHTML = rows;

    var maxC = 0, minC = slots;
    for (var c2 = 0; c2 < counts.length; c2++){
      if (counts[c2] > maxC) maxC = counts[c2];
      if (counts[c2] < minC) minC = counts[c2];
    }
    var nMax = 0;
    for (var c3 = 0; c3 < counts.length; c3++){ if (counts[c3] === maxC) nMax++; }
    var uni = (minC === maxC)
      ? '每人 ' + minC + ' 班'
      : (people - nMax) + ' 组各 ' + minC + ' 班、' + nMax + ' 组各 ' + maxC + ' 班';
    hint.textContent = '已按"尽量不连排"排完，共 ' + slots + ' 班分给 ' + people + ' 组：' + uni +
      '，人均 ' + (slots * hours / people).toFixed(1) + ' 小时。';

    document.getElementById('qPeople').textContent = people;
    document.getElementById('qSlots').textContent = slots;
    document.getElementById('qHours').textContent = (slots * hours / people).toFixed(1);
  }

  form.addEventListener('submit', function(e){ e.preventDefault(); build(); });

  function download(name, text){
    var blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1200);
  }

  copyBtn.addEventListener('click', function(){
    var text = '班次\t时段\t值班人\n' + lastShift.map(function(r){ return r.join('\t'); }).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(function(){
        copyBtn.textContent = '已复制';
        setTimeout(function(){ copyBtn.textContent = '复制结果'; }, 1600);
      });
    } else {
      hint.textContent = '当前浏览器不支持自动复制，请用"导出 CSV"。';
    }
  });

  csvBtn.addEventListener('click', function(){
    var text = '班次,时段,值班人\n' + lastShift.map(function(r){ return r.join(','); }).join('\n');
    download('排班表_' + lastShift.length + '班.csv', text);
    csvBtn.textContent = '已导出';
    setTimeout(function(){ csvBtn.textContent = '导出 CSV'; }, 1600);
  });

  /* ---- 活动时间轴 ---- */
  var FLOW = [
    ['2025.09', '迎新晚会', '场地报批、节目串场、200 人入场引导。第一次做全流程表，漏写了散场疏散。',
      ['12 人', '4 小时', '1 张流程表']],
    ['2025.10', '部门招新', '两天面试 40 人，按空课表分段，面试官不重复坐同一时段。',
      ['40 人次', '2 天', '3 张空课表']],
    ['2025.10', '运动会后勤', '饮水分发与检录口协调，把 8 个时段拆成 4 组轮转，没人连排。',
      ['8 时段', '4 组', '0 次连排']],
    ['2025.11', '程序设计大赛', '考场布置、监考排班、赛后统计。这场之后排班表改成了工具。',
      ['25 人', '6 时段', '工具起点']],
    ['2025.11', '志愿服务周', '社区服务与校内引导同时开，两张表共用同一批人，靠错峰避免撞班。',
      ['18 人', '5 天', '错峰表']],
    ['2025.12', '期末总结会', '把一学期的 12 场复盘成一张表：哪场超时、哪场人手不够。',
      ['12 场', '1 张复盘', '0 返工']]
  ];
  var tl = document.getElementById('timeline');
  FLOW.forEach(function(f){
    var li = document.createElement('li');
    var tags = f[3].map(function(t){ return '<i>' + t + '</i>'; }).join('');
    li.innerHTML = '<span class="tl-when">' + f[0] + '</span>' +
      '<h3 class="tl-title">' + f[1] + '</h3>' +
      '<p class="tl-desc">' + f[2] + '</p>' +
      '<div class="tl-tags">' + tags + '</div>';
    tl.appendChild(li);
  });

  /* ---- 自评条形 ---- */
  var barData = [
    ['活动统筹', 92],
    ['人员协调', 88],
    ['表格建模', 84],
    ['沟通对接', 90]
  ];
  var bars = document.getElementById('bars');
  barData.forEach(function(d){
    var row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = '<span>' + d[0] + '</span>' +
      '<span class="bar-track"><span class="bar-fill"></span></span>' +
      '<b>' + d[1] + '</b>';
    bars.appendChild(row);
  });

  build();

  var STATIC = location.search.indexOf('static') >= 0;
  if (STATIC){
    for (var bi = 0; bi < barData.length; bi++){
      bars.children[bi].querySelector('.bar-fill').style.width = barData[bi][1] + '%';
    }
  }

  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (!e.isIntersecting) return;
      var fills = e.target.querySelectorAll('.bar-fill');
      for (var i = 0; i < fills.length; i++){
        fills[i].style.width = barData[i][1] + '%';
      }
      io.unobserve(e.target);
    });
  }, { threshold: 0.3 });
  io.observe(bars);

  /* ---- 数字滚动 ---- */
  function countUp(el){
    var target = parseFloat(el.getAttribute('data-count'));
    var fix = parseInt(el.getAttribute('data-fix') || '0', 10);
    var t0 = null, dur = 900;
    function tick(ts){
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(fix);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target.toFixed(fix);
    }
    requestAnimationFrame(tick);
  }
  var counters = document.querySelectorAll('[data-count]');
  if (STATIC){
    for (var ci = 0; ci < counters.length; ci++){
      var ce = counters[ci];
      ce.textContent = parseFloat(ce.getAttribute('data-count')).toFixed(parseInt(ce.getAttribute('data-fix') || '0', 10));
    }
  }
  var cio = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (!e.isIntersecting) return;
      countUp(e.target);
      cio.unobserve(e.target);
    });
  }, { threshold: 0.5 });
  if (!STATIC) for (var i = 0; i < counters.length; i++) cio.observe(counters[i]);
})();

/* nav scroll highlight */
(function(){
  var navSel = '.bar nav a';
  var links = [].slice.call(document.querySelectorAll(navSel));
  if (!links.length) return;
  var map = {};
  links.forEach(function(a){ var id = a.getAttribute('href').slice(1); var el = document.getElementById(id); if (el) map[id] = { el: el, a: a }; });
  function sync(){
    var y = window.scrollY + window.innerHeight * 0.3, cur = null;
    Object.keys(map).forEach(function(id){ if (map[id].el.offsetTop <= y) cur = id; });
    var keys = Object.keys(map);
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = keys[keys.length - 1];
    if (!cur) cur = keys.length ? keys[0] : null;
    links.forEach(function(a){ a.classList.toggle('on', a === (cur && map[cur].a)); });
  }
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync, { passive: true });
  sync();
})();
