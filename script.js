(function(){
  var peopleEl = document.getElementById('people');
  var slotsEl  = document.getElementById('slots');
  var hoursEl  = document.getElementById('hours');
  var tbody    = document.querySelector('#table tbody');
  var hint     = document.getElementById('hint');
  var form     = document.getElementById('form');
  var copyBtn  = document.getElementById('copyBtn');
  var lastShift = [];

  function pad(n){ return n < 10 ? '0' + n : '' + n; }

  function build(){
    var people = Math.max(2, Math.min(20, parseInt(peopleEl.value,10) || 6));
    var slots  = Math.max(2, Math.min(14, parseInt(slotsEl.value,10) || 8));
    var hours  = Math.max(0.5, parseFloat(hoursEl.value) || 2);

    var start = 8 * 60;
    var step  = hours * 60;
    var assign = [];
    var lastIndex = -1;
    var counts = new Array(people).fill(0);

    for (var i = 0; i < slots; i++){
      var best = -1;
      for (var k = 1; k <= people; k++){
        var idx = (lastIndex + k) % people;
        if (idx !== lastIndex){ best = idx; break; }
      }
      assign.push(best);
      counts[best]++;
      lastIndex = best;
    }

    var rows = '';
    lastShift = [];
    for (var s = 0; s < slots; s++){
      var t1 = start + s * step;
      var t2 = t1 + step;
      var label = pad(Math.floor(t1/60)) + ':' + pad(t1%60) + '–' + pad(Math.floor(t2/60)) + ':' + pad(t2%60);
      var who = '第 ' + (assign[s] + 1) + ' 组';
      rows += '<tr><td>' + (s + 1) + '</td><td>' + label + '</td><td>' + who + '</td><td>—</td></tr>';
      lastShift.push((s + 1) + '\t' + label + '\t' + who);
    }
    tbody.innerHTML = rows;

    var doubled = false;
    for (var c = 0; c < counts.length; c++){
      if (counts[c] > Math.ceil(slots / people) + 1) doubled = true;
    }
    hint.textContent = doubled
      ? '班次多于人数较多时会出现重复值班，建议拆成两段。'
      : '已按"尽量不连排"排完，共 ' + slots + ' 班，人均 ' + (slots * hours / people).toFixed(1) + ' 小时。';

    document.getElementById('qPeople').textContent = people;
    document.getElementById('qSlots').textContent = slots;
    document.getElementById('qHours').textContent = (slots * hours / people).toFixed(1);
  }

  form.addEventListener('submit', function(e){ e.preventDefault(); build(); });

  copyBtn.addEventListener('click', function(){
    var text = '班次\t时段\t值班人\n' + lastShift.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(function(){
        copyBtn.textContent = '已复制';
        setTimeout(function(){ copyBtn.textContent = '复制结果'; }, 1600);
      });
    } else {
      hint.textContent = '当前浏览器不支持自动复制，请手动选择表格。';
    }
  });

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

  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (!e.isIntersecting) return;
      var fills = e.target.querySelectorAll('.bar-fill');
      var data = barData;
      for (var i = 0; i < fills.length; i++){
        fills[i].style.width = data[i][1] + '%';
      }
      io.unobserve(e.target);
    });
  }, { threshold: 0.3 });
  io.observe(bars);
})();