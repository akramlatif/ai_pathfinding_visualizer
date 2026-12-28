const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');

async function main(){
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL('index.html').href);
    await page.evaluate(async () => {
      function check(condition, message){
        if(!condition) throw new Error(message);
      }
      sleep = async () => {};
      const cell = document.querySelector('.cell');
      for(const algorithm of ['biastar','bfs','dfs','dijkstra','astar']){
        await visualize(algorithm);
        check(statusEl.textContent === 'Path found', algorithm);
        if(algorithm !== 'dfs') check(pathLen === 20, algorithm + ' moves');
        check(document.querySelector('.cell') === cell, 'Rebuilt grid');
      }
      rows = 8;
      cols = 8;
      startPos = {r:0,c:0};
      endPos = {r:0,c:1};
      makeGrid(rows,cols);
      await visualize('biastar');
      check(pathLen === 1, 'Adjacent points');
      onMouseDown(0,0,0);
      onMouseEnter(0,1);
      onMouseUp();
      check(grid[0][1].type === NODE_END && grid[0][0].type === NODE_START, 'Lost endpoint');
      endPos = {r:7,c:7};
      let seed = 1234;
      for(let i=0; i<100; i++){
        makeGrid(rows,cols);
        for(const node of grid.flat()){
          seed = (1664525 * seed + 1013904223) >>> 0;
          if(node.type === NODE_EMPTY && seed / 4294967296 < 0.3) node.type = NODE_WALL;
        }
        await visualize('bfs');
        const expected = pathLen;
        await visualize('biastar');
        check(pathLen === expected, 'BFS mismatch on map ' + i);
        check(statusEl.textContent === (expected ? 'Path found' : 'No path'), 'Status');
        check(document.querySelectorAll('.path').length === Math.max(0, expected-1), 'Path cells');
        let node = grid[7][7];
        for(let j=0; j<expected; j++){
          check(manhattan(node,node.parent) === 1 && node.parent.type !== NODE_WALL, 'Invalid move');
          node = node.parent;
        }
        if(expected) check(node === grid[0][0], 'Wrong start');
      }
    });
    console.log('All five searches, grid reuse, endpoints and 100 BFS comparisons passed.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
