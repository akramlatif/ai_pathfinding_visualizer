# Pathfinding Lab

[Launch the visualizer](https://ai-pathfinding-visualizer-seven.vercel.app/) · [GitHub Pages](https://akramlatif.github.io/ai_pathfinding_visualizer/)

Explore ten search algorithms on the same editable grid. Open `index.html` directly for offline use. The app runs entirely in your browser.

![A* and Dijkstra on the same river valley](assets/search-result.png)

## Try a comparison

1. Keep the default 20 × 30 River valley and select **Compare**.
2. Press **Run** to watch A* and Dijkstra side by side. **Pause** and **Step** advance the two searches at the same pace. **Stop** keeps the current frame visible. **Clear path** keeps your terrain.
3. Both routes cost 32 on this map. A* expands 160 cells and Dijkstra expands 451. Switch one algorithm to BFS to see how minimizing moves differs from minimizing terrain cost.

## Compare different goals

On River valley, compare **Minimax** (54 moves, peak 1) and **Greedy Best-First** (32 moves, peak 8). Minimax avoids every costly tile, even if that means a longer route. Greedy chooses whichever frontier cell is closest to the goal by Manhattan distance.

![Minimax and Greedy Best-First on River valley](assets/terrain-comparison.png)

- **Fewest moves** — BFS and Bidirectional BFS treat every step equally.
- **Lowest total cost** — Dijkstra, A*, Bidirectional Dijkstra and Bidirectional A* account for terrain.
- **Lowest peak** — Minimax minimizes the highest single terrain cost. Ties can have different lengths and total costs.
- **Exploration strategies** — DFS follows one branch deeply. Greedy Best-First ignores accumulated cost. Weighted A* adds twice the remaining Manhattan distance to accumulated cost. These three can return suboptimal routes.

## Edit a map

Choose a layout, set rows (8–40) and columns (8–60), then select **Generate**. Random walls can block the finish. **Reset** creates an empty map at the current size. Paint with a mouse or touch. Drag either marker to reposition it. Moving a marker onto terrain clears that cell.

| Terrain | Cost to enter |
| --- | ---: |
| Plain | 1 |
| Grass | 2 |
| Sand | 4 |
| Water | 8 |
| Wall | Impassable |

**Save map** downloads a JSON file with dimensions, endpoints and terrain. **Load map** validates the file before replacing the grid. No uploads are required.

## Read the dashboard

Visited counts search expansions. Moves count four-direction steps. Cost excludes the starting cell. Purple bars show expansions relative to grid size. Green bars compare final costs relative to the more expensive route. Times include trace generation and exclude animation. Short searches can round to zero, and timing varies by device.

| Shortcut | Action |
| --- | --- |
| 1–5 | BFS, DFS, Dijkstra, A*, Bidirectional A* |
| 6–9, 0 | Greedy Best-First, Weighted A*, Bidirectional BFS, Bidirectional Dijkstra, Minimax |
| R / N / Esc | Run or pause / Step / Stop |
| C / M | Clear path / Random walls |
| + / − | Faster / Slower |

## Development

The static site uses `index.html`, `styles.css`, `maps.js`, `search.js` and `app.js`. There is no build step. With Node.js installed, run the algorithm suite. The browser suite also requires Google Chrome and Playwright Core.

```sh
node tests/search.cjs
npm install --no-save --package-lock=false playwright-core
node tests/grid.cjs
```

GitHub Actions checks HTML, JavaScript syntax and search correctness before publishing the app files to Pages. Vercel tracks the main branch.

## Original course materials

[Report](FINAL_REPORT.md) · [Original grid](screenshots/home.png) · [Original run](screenshots/run.png) · [Demo video](screenshots/Demo.mp4)
