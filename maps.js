'use strict';

function blankMap(rows, cols){
  const middle = Math.floor(rows / 2) * cols;
  return {rows, cols, start: middle + Math.floor(cols / 6),
    end: middle + Math.floor(cols * 5 / 6), terrain: Array(rows * cols).fill(1)};
}

function parseMap(json){
  const {rows, cols, start, end, terrain} = JSON.parse(json);
  if(![rows, cols, start, end].every(Number.isInteger) ||
    rows < 8 || rows > 40 || cols < 8 || cols > 60 ||
    !Array.isArray(terrain) || terrain.length !== rows * cols ||
    !terrain.every(n => [0,1,2,4,8].includes(n)) ||
    start === end || terrain[start] !== 1 || terrain[end] !== 1){
    throw new Error('Invalid map');
  }
  return {rows, cols, start, end, terrain};
}

function generateMap(rows, cols, pattern){
  const map = blankMap(rows, cols);
  const {terrain, start, end} = map;
  if(pattern === 'random'){
    map.terrain = terrain.map(() => Math.random() < .25 ? 0 : 1);
  } else if(pattern === 'gates'){
    let top = true;
    for(let c = 3; c < cols - 2; c += 4){
      const gap = top ? 1 : rows - 3;
      for(let r = 0; r < rows; r++){
        if(r !== gap && r !== gap + 1) terrain[r * cols + c] = 0;
      }
      top = !top;
    }
  } else if(pattern === 'caves'){
    terrain.fill(0);
    const stack = [cols + 1];
    terrain[cols + 1] = 1;
    while(stack.length){
      const i = stack[stack.length - 1], c = i % cols;
      const choices = [i - 2*cols, i + 2*cols, i - 2, i + 2]
        .filter(j => j >= 0 && j < terrain.length && Math.abs(j % cols - c) <= 2 && !terrain[j]);
      if(!choices.length){ stack.pop(); continue; }
      const j = choices[Math.floor(Math.random() * choices.length)];
      terrain[j] = terrain[(i + j) / 2] = 1;
      stack.push(j);
    }
    for(const i of [start, end]){
      const j = i % cols % 2 ? i : i - 1;
      terrain[j] = 1;
    }
  } else if(pattern === 'valley'){
    for(let r=0; r<rows; r++){
      for(let c=0; c<cols; c++){
        const river = Math.abs(c - Math.round(cols*.52 + Math.sin(r*.42)*2));
        const ridge = Math.abs(c - Math.round(cols*.32));
        const i = r*cols+c;
        if(river <= 1 && r !== Math.floor(rows*.27)) terrain[i] = river ? 4 : 8;
        if(ridge === 0 && r > rows*.24 && r < rows*.85) terrain[i] = 0;
        if(Math.hypot((c-cols*.71)*.8,r-rows*.64) < rows*.21) terrain[i] = 2;
      }
    }
  }
  map.terrain[start] = map.terrain[end] = 1;
  return map;
}

if(typeof module !== 'undefined') module.exports = {blankMap, parseMap, generateMap};

