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
  for(const name of ['bfs','dfs','dijkstra','astar','biastar']){
    const result = search(map,name);
    checkRoute(map,result);
    assert.equal(!!result.cost,!!reference.cost);
    if(!['bfs','dfs'].includes(name)) assert.equal(result.cost,reference.cost, name+' map '+i);
  }
}
const map = blankMap(8,8);
map.end = map.start+1;
assert.equal(search(map,'biastar').cost,1);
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
