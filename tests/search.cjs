const assert = require('node:assert/strict');
const {search} = require('../search.js');
const {blankMap, generateMap, parseMap} = require('../maps.js');

function checkRoute(map, result){
  let position = map.start, cost = 0;
  for(const i of result.path){
    const dr = Math.abs(Math.floor(position/map.cols) - Math.floor(i/map.cols));
    const dc = Math.abs(position%map.cols - i%map.cols);
    assert.equal(dr+dc, 1);
    assert.ok(map.terrain[i]);
    position = i;
    cost += map.terrain[i];
  }
  if(result.path.length) assert.equal(position,map.end);
  assert.equal(cost,result.cost);
  assert.equal(result.peak,Math.max(0,...result.path.map(i => map.terrain[i])));
}

let seed = 1234;
function random(){
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
for(let i=0; i<200; i++){
  const map = blankMap(8+i%7,8+i%9);
  const weights = i < 100 ? [0,1,1,1] : [0,1,1,2,4,8];
  map.terrain = map.terrain.map(() => weights[Math.floor(random()*weights.length)]);
  map.start = 0;
  map.end = map.terrain.length-1;
  map.terrain[map.start] = map.terrain[map.end] = 1;
  const reference = search(map, i < 100 ? 'bfs' : 'dijkstra');
  const shortest = search(map,'bfs').path.length;
  // The smallest threshold that permits a route is the optimal peak.
  const peak = [1,2,4,8].find(limit => search({
    ...map, terrain:map.terrain.map(w => w <= limit ? w : 0)
  },'bfs').path.length) || 0;
  for(const name of ['bfs','dfs','dijkstra','astar','biastar','greedy','wastar','bibfs','bidijkstra','minimax']){
    const result = search(map,name);
    checkRoute(map,result);
    assert.equal(!!result.cost,!!reference.cost);
    if(name === 'bibfs') assert.equal(result.path.length,shortest);
    if(name === 'minimax') assert.equal(result.peak,peak);
    if(['dijkstra','astar','biastar','bidijkstra'].includes(name)) assert.equal(result.cost,reference.cost, name+' map '+i);
  }
}
const map = blankMap(8,8);
map.end = map.start+1;
for(const algo of ['biastar','greedy','wastar','bibfs','bidijkstra','minimax']){
  assert.equal(search(map,algo).cost,1);
}
const valley = generateMap(20,30,'valley');
assert.equal(search(valley,'greedy').peak,8);
assert.equal(search(valley,'minimax').peak,1);
assert.ok(search(valley,'wastar').steps.length < search(valley,'astar').steps.length);
for(const invalid of [{rows:7},{cols:9.5},{end:map.start},{terrain:[-1]},{start:999}]){
  assert.throws(() => parseMap(JSON.stringify({...map,...invalid})));
}
for(const pattern of ['gates','valley','random','caves']){
  for(const [rows,cols] of [[8,8],[15,21],[40,60]]){
    const sample = generateMap(rows,cols,pattern);
    assert.deepEqual(parseMap(JSON.stringify(sample)),sample);
    if(pattern !== 'random') assert.ok(search(sample,'bfs').cost);
  }
}
console.log('200 search maps, endpoint, import and generator checks passed.');
