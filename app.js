'use strict';
const $ = id => document.getElementById(id);
const algorithms = {
  bfs: ['BFS', 'Explores one layer at a time. Finds the fewest moves, even when that route crosses expensive terrain.'],
  dfs: ['DFS', 'Follows one branch deeply before backtracking. It can find a route quickly but may take long detours.'],
  dijkstra: ['Dijkstra', 'Expands the cheapest known route first. Finds the lowest total cost without estimating the distance left.'],
  astar: ['A*', 'Adds Manhattan distance to the cost so far. This steers the search toward the finish while preserving the cheapest route.'],
  biastar: ['Bidirectional A*', 'Searches from both markers using balanced distance estimates. Stops once no cheaper connection is possible.'],
  greedy: ['Greedy Best-First', 'Chooses the frontier cell closest to the finish by Manhattan distance. Ignores terrain cost and can take expensive shortcuts.'],
  wastar: ['Weighted A*', 'Adds twice the Manhattan distance to the cost so far. This stronger pull toward the finish can reduce exploration but may miss a cheaper route.'],
  bibfs: ['Bidirectional BFS', 'Explores layers from both markers. Finds the fewest moves regardless of terrain cost.'],
  bidijkstra: ['Bidirectional Dijkstra', 'Searches from both ends in order of travel cost. Finds the cheapest route without a distance estimate.'],
  minimax: ['Minimax', 'Minimizes the highest cost of any single step. Compare Peak with Cost to see how avoiding difficult terrain can mean a longer route.']
};
for(const id of ['algorithm', 'second']){
  for(const [value, [label]] of Object.entries(algorithms)) $(id).add(new Option(label, value));
  $(id).onchange = resetView;
}
$('algorithm').value = 'astar';
$('second').value = 'dijkstra';

let map = generateMap(20, 30, 'valley');
let comparing = false, brush = 0, drag = null;
let boards = [], state = 'ready', timer;
const brushes = [[0,'Wall'],[2,'Grass'],[4,'Sand'],[8,'Water'],[1,'Erase']];
for(const [weight, name] of brushes){
  const button = document.createElement('button');
  button.innerHTML = '<i class="t'+weight+'"></i>'+name+'<span class="push">'+(weight || '×')+'</span>';
  button.setAttribute('aria-pressed', weight === brush);
  button.onclick = () => {
    brush = weight;
    for(const item of $('brushes').children) item.setAttribute('aria-pressed', item === button);
  };
  $('brushes').append(button);
}

function paintCell(board, i, mark = ''){
  const marker = i === map.start ? 'start' : i === map.end ? 'end' : mark;
  const cell = board.cells[i];
  cell.className = 'cell t'+map.terrain[i]+' '+marker;
  cell.dataset.cost = map.terrain[i];
}

function makeBoard(algo){
  const [name, explanation] = algorithms[algo];
  const root = document.createElement('div');
  root.innerHTML = '<strong>'+name+'</strong><div class="metrics">'+
    ['Visited','Moves','Cost','Peak','Time (ms)'].map(label => '<div>'+label+'<b>—</b></div>').join('')+
    '</div><div class="scroll"><div class="grid"></div></div><progress aria-label="'+name+' expansions"></progress>';
  const grid = root.querySelector('.grid');
  const bar = root.querySelector('progress');
  bar.max = map.terrain.length;
  bar.value = 0;
  const board = {algo, grid, bar, cells: [], metrics: root.querySelectorAll('b'), cursor: 0};
  grid.style.gridTemplateColumns = 'repeat('+map.cols+',1fr)';
  grid.style.setProperty('--max',map.cols*25+'px');
  grid.style.setProperty('--min',map.cols*12+'px');
  map.terrain.forEach((_,i) => {
    const cell = document.createElement('div');
    cell.dataset.index = i;
    grid.append(cell);
    board.cells.push(cell);
    paintCell(board, i);
  });
  bindEditor(grid);
  $('boards').append(root);
  const guide = document.createElement('article');
  guide.className = 'panel';
  guide.innerHTML = '<h3>'+name+'</h3><p>'+explanation+'</p>';
  $('guides').append(guide);
  return board;
}

function setState(next, message){
  clearTimeout(timer);
  state = next;
  $('status').textContent = message;
  $('run').textContent = next === 'playing' ? 'Ⅱ Pause' : next === 'paused' ? '▶ Resume' : '▶ Run';
  $('stop').disabled = !['playing','paused'].includes(next);
}

function resetView(){
  drag = null;
  setState('ready','Ready');
  $('boards').replaceChildren();
  $('guides').replaceChildren();
  $('title').textContent = map.rows+' × '+map.cols+' grid';
  $('rows').value = map.rows;
  $('cols').value = map.cols;
  $('second').hidden = !comparing;
  $('single').setAttribute('aria-pressed', !comparing);
  $('compare').setAttribute('aria-pressed', comparing);
  boards = [makeBoard($('algorithm').value)];
  if(comparing) boards.push(makeBoard($('second').value));
}

function advance(board){
  const {steps, path} = board.trace;
  if(board.cursor >= steps.length + path.length) return true;
  const at = board.cursor++;
  if(at < steps.length){
    const [node, frontier] = steps[at];
    paintCell(board, node, 'visited');
    for(const i of frontier){
      if(!board.cells[i].classList.contains('visited')) paintCell(board, i, 'frontier');
    }
    board.metrics[0].textContent = at + 1;
    board.bar.value = at + 1;
  } else if(at < steps.length + path.length){
    const i = path[at - steps.length];
    paintCell(board, i, 'path');
    board.runningCost += map.terrain[i];
    board.metrics[1].textContent = at - steps.length + 1;
    board.metrics[2].textContent = board.runningCost;
    board.peak = Math.max(board.peak, map.terrain[i]);
    board.metrics[3].textContent = board.peak;
  }
  return board.cursor >= steps.length + path.length;
}

function tick(){
  const done = boards.map(advance).every(Boolean);
  if(done && comparing && boards[0].trace.path.length){
    const maxCost = Math.max(...boards.map(b => b.trace.cost));
    for(const board of boards){
      const chart = document.createElement('div');
      chart.className = 'cost-bar';
      chart.textContent = 'Route cost · '+board.trace.cost;
      const bar = document.createElement('progress');
      bar.setAttribute('aria-label','Relative route cost');
      bar.max = maxCost;
      bar.value = board.trace.cost;
      chart.append(bar);
      board.bar.after(chart);
    }
  }
  if(done) setState('done', boards[0].trace.path.length ? 'Path found' : 'No path');
  else if(state === 'playing') timer = setTimeout(tick, 1000 / Number($('speed').value));
}

function play(step = false){
  if(state === 'playing' && !step) return setState('paused','Paused');
  if(state !== 'paused' && state !== 'playing'){
    resetView();
    for(const board of boards){
      board.trace = search(map, board.algo);
      board.runningCost = 0;
      board.peak = 0;
      board.metrics[4].textContent = board.trace.ms.toFixed(2);
    }
  }
  setState(step ? 'paused' : 'playing', step ? 'Paused' : 'Searching');
  tick();
}
$('run').onclick = () => play();
$('step').onclick = () => play(true);
$('stop').onclick = () => setState('stopped','Stopped');
$('clear').onclick = resetView;
$('single').onclick = () => { comparing = false; resetView(); };
$('compare').onclick = () => {
  comparing = true;
  if($('second').value === $('algorithm').value) $('second').value = $('algorithm').value === 'astar' ? 'bfs' : 'astar';
  resetView();
};
$('speed').oninput = () => $('rate').textContent = $('speed').value+'/s';

function edit(i){
  if(i === map.start || i === map.end) return;
  if(drag.marker){
    const old = map[drag.marker];
    map[drag.marker] = i;
    for(const board of boards) paintCell(board,old);
    map.terrain[i] = 1;
  } else map.terrain[i] = drag.weight;
  for(const board of boards) paintCell(board,i);
}

function bindEditor(grid){
  grid.onpointerdown = event => {
    if(event.button !== 0 || drag || ['playing','paused'].includes(state)) return;
    const i = Number(event.target.dataset.index);
    if(!Number.isInteger(i)) return;
    if(state !== 'ready'){
      for(const board of boards){
        board.cells.forEach((_, j) => paintCell(board,j));
        board.metrics.forEach(item => item.textContent = '—');
        board.bar.value = 0;
        board.bar.parentElement.querySelector('.cost-bar')?.remove();
      }
      setState('ready','Ready');
    }
    grid.setPointerCapture(event.pointerId);
    drag = {id:event.pointerId, marker:i === map.start ? 'start' : i === map.end ? 'end' : null,
      weight:map.terrain[i] === brush ? 1 : brush, last:i};
    edit(i);
  };
  grid.onpointermove = event => {
    if(drag?.id !== event.pointerId) return;
    const cell = document.elementFromPoint(event.clientX,event.clientY);
    if(!grid.contains(cell) || !cell.dataset.index) return;
    const i = Number(cell.dataset.index);
    const r = Math.floor(drag.last/map.cols), c = drag.last % map.cols;
    const dr = Math.floor(i/map.cols)-r, dc = i % map.cols-c;
    const n = Math.max(Math.abs(dr),Math.abs(dc));
    if(drag.marker) edit(i);
    else for(let j=1; j<=n; j++) edit(Math.round(r+dr*j/n)*map.cols + Math.round(c+dc*j/n));
    drag.last = i;
  };
  grid.onlostpointercapture = () => { drag = null; };
}

function generate(pattern){
  for(const input of [$('rows'),$('cols')]){
    input.required = true;
    if(!input.reportValidity()) return;
  }
  map = generateMap(Number($('rows').value),Number($('cols').value),pattern);
  resetView();
}
$('generate').onclick = () => generate($('pattern').value);
$('reset').onclick = () => {
  $('pattern').value = 'empty';
  map = blankMap(map.rows,map.cols);
  resetView();
};

document.addEventListener('keydown', e => {
  if(e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if(/^[0-9]$/.test(key)){
    $('algorithm').selectedIndex = (Number(key)+9)%10;
    resetView();
  } else if(key === 'r') play();
  else if(key === 'n') play(true);
  else if(key === 'escape') $('stop').click();
  else if(key === 'c') resetView();
  else if(key === 'm'){ $('pattern').value = 'random'; generate('random'); }
  else if(key === '+' || key === '-'){
    $('speed').value = Number($('speed').value) + (key === '+' ? 5 : -5);
    $('speed').oninput();
  }
});

resetView();


$('save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(map)], {type:'application/json'}));
  link.download = 'pathfinding-map.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$('load').onclick = () => $('file').click();
$('file').onchange = async () => {
  const file = $('file').files[0];
  if(!file) return;
  try {
    if(file.size > 100000) throw new Error('Map too large');
    map = parseMap(await file.text());
    resetView();
  } catch {
    alert('Choose a valid Pathfinding Lab JSON map under 100 KB. Your current grid is unchanged.');
  } finally {
    $('file').value = '';
  }
};

function setTheme(dark){
  document.documentElement.classList.toggle('dark', dark);
  $('theme').setAttribute('aria-pressed', dark);
  $('theme').textContent = dark ? '☀' : '☾';
}
let theme;
try { theme = localStorage.getItem('theme'); } catch {}
setTheme(theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
$('theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark');
  setTheme(dark);
  try { localStorage.setItem('theme',dark ? 'dark' : 'light'); } catch {}
};
