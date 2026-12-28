'use strict';

class PriorityQueue {
  constructor(){ this.heap = [] }
  push(item, priority){ this.heap.push({item,priority}); this._bubbleUp(this.heap.length-1) }
  pop(){ if(!this.heap.length) return null; const top=this.heap[0].item; const last=this.heap.pop(); if(this.heap.length){ this.heap[0]=last; this._sinkDown(0) } return top }
  minPriority(){ return this.heap[0]?.priority ?? Infinity }
  isEmpty(){ return this.heap.length===0 }
  _bubbleUp(n){ const el=this.heap[n]; while(n>0){ const parentN=Math.floor((n+1)/2)-1; const parent=this.heap[parentN]; if(el.priority>=parent.priority) break; this.heap[parentN]=el; this.heap[n]=parent; n=parentN } }
  _sinkDown(n){ const length=this.heap.length; const el=this.heap[n]; while(true){ const leftN=2*(n+1)-1; const rightN=leftN+1; let swap=null; if(leftN<length){ if(this.heap[leftN].priority<el.priority) swap=leftN } if(rightN<length){ if((swap===null && this.heap[rightN].priority<el.priority) || (swap!==null && this.heap[rightN].priority<this.heap[leftN].priority)) swap=rightN } if(swap===null) break; this.heap[n]=this.heap[swap]; this.heap[swap]=el; n=swap } }
}

function manhattan(a,b){ return Math.abs(a.r-b.r)+Math.abs(a.c-b.c); }
// Opposite potentials cancel, so the two queue minima bound the cost
// of any better route. Each step expands one side and yields for animation.
function* bidirectionalSearch(start, end, getNeighbors){
  const potential = node => (manhattan(node, end) - manhattan(node, start)) / 2;
  function side(root, sign){
    const queue = new PriorityQueue();
    queue.push(root, sign * potential(root));
    return {queue, sign, distance: new Map([[root, 0]]), parent: new Map(), closed: new Set()};
  }

  const forward = side(start, 1);
  const backward = side(end, -1);
  let active = forward, other = backward;
  let best = Infinity, meeting = null;
  while(active.queue.minPriority() + other.queue.minPriority() < best){
    const node = active.queue.pop();
    if(active.closed.has(node)) continue;
    active.closed.add(node);
    const frontier = [];
    for(const next of getNeighbors(node)){
      if(active.closed.has(next)) continue;
      // Reverse search pays the forward cost of entering the current cell.
      const cost = active.distance.get(node) + (active === forward ? next.weight : node.weight);
      if(cost >= (active.distance.get(next) ?? Infinity)) continue;
      active.distance.set(next, cost);
      active.parent.set(next, node);
      active.queue.push(next, cost + active.sign * potential(next));
      frontier.push(next);
      const total = cost + (other.distance.get(next) ?? Infinity);
      if(total < best){
        best = total;
        meeting = next;
      }
    }
    yield {node, frontier};
    [active, other] = [other, active];
  }

  if(!meeting) return;
  // Link the two trees once, then use the same playback as every other search.
  for(let node = meeting; node !== start; node = node.parent){
    node.parent = forward.parent.get(node);
  }
  for(let node = meeting; node !== end; node = backward.parent.get(node)){
    backward.parent.get(node).parent = node;
  }
}

// Compute a trace before playback so timing excludes animation and rendering.
function search(map, algorithm){
  const started = performance.now();
  const {rows, cols, start, end, terrain} = map;
  const nodes = terrain.map((weight, i) => ({
    i, weight, r: Math.floor(i / cols), c: i % cols, parent: null
  }));
  function neighbors({r, c, i}){
    return [r > 0 && i - cols, r + 1 < rows && i + cols,
      c > 0 && i - 1, c + 1 < cols && i + 1]
      .map(id => nodes[id])
      .filter(node => node && node.weight);
  }
  const source = nodes[start], goal = nodes[end];
  const steps = [];
  if(algorithm === 'biastar'){
    for(const {node, frontier} of bidirectionalSearch(source, goal, neighbors)){
      steps.push([node.i, frontier.map(n => n.i)]);
    }
  } else {
    const weighted = algorithm === 'astar' || algorithm === 'dijkstra';
    const queue = new PriorityQueue();
    const list = [source];
    let head = 0;
    queue.push(source, 0);
    const closed = new Set();
    const costs = new Map([[source, 0]]);
    while(weighted ? !queue.isEmpty() : head < list.length){
      const node = weighted ? queue.pop() : algorithm === 'dfs' ? list.pop() : list[head++];
      if(closed.has(node)) continue;
      closed.add(node);
      const frontier = [];
      steps.push([node.i, frontier]);
      if(node === goal) break;
      for(const next of neighbors(node)){
        const cost = costs.get(node) + next.weight;
        if(closed.has(next) || (costs.has(next) && (!weighted || cost >= costs.get(next)))) continue;
        costs.set(next, cost);
        next.parent = node;
        frontier.push(next.i);
        if(weighted) queue.push(next, cost + (algorithm === 'astar' ? manhattan(next, goal) : 0));
        else list.push(next);
      }
    }
  }
  const path = [];
  let cost = 0;
  for(let node = goal; node.parent; node = node.parent){
    path.push(node.i);
    cost += node.weight;
  }
  return {steps, path: path.reverse(), cost, ms: performance.now() - started};
}

if(typeof module !== 'undefined') module.exports = {search};

