const SnakeRules = (() => {
    'use strict';

    const START_ZONE = { maxX: 5, maxY: 3 };
    const START_SNAKE = [{ x: 3, y: 2 }, { x: 2, y: 2 }, { x: 1, y: 2 }];

    const cellKey = (x, y) => x + ',' + y;

    function crossWalls(cols, rows) {
        const midX = Math.floor(cols / 2);
        const midY = Math.floor(rows / 2);
        const walls = [];
        for (let y = 4; y <= rows - 5; y += 1) walls.push([midX, y]);
        for (let x = 4; x <= cols - 5; x += 1) walls.push([x, midY]);
        return walls;
    }

    function dashedRows(cols, rows) {
        const lines = [5, Math.floor(rows / 2), rows - 6];
        const walls = [];
        lines.forEach((y, index) => {
            for (let x = 2; x < cols - 2; x += 1) {
                if ((x + index) % 5 !== 0) walls.push([x, y]);
            }
        });
        return walls;
    }

    function hellWalls(cols, rows) {
        const walls = [];
        [[2, 2], [cols - 3, 2], [2, rows - 3], [cols - 3, rows - 3]].forEach(([bx, by]) => {
            for (let dx = -1; dx <= 1; dx += 1) {
                for (let dy = -1; dy <= 1; dy += 1) walls.push([bx + dx, by + dy]);
            }
        });
        for (let y = 5; y <= rows - 6; y += 4) {
            for (let x = y % 8 === 5 ? 3 : 5; x <= cols - 3; x += 3) walls.push([x, y]);
        }
        return walls;
    }

    const LEVELS = [
        { name: '新手村', desc: '没有障碍物，先熟悉转向和节奏。', cols: 20, rows: 20, goal: 5, build: () => [] },
        { name: '十字走廊', desc: '中央的十字墙把地图分成四块，绕行时别贪心。', cols: 20, rows: 20, goal: 8, build: crossWalls },
        { name: '断墙迷宫', desc: '三道断墙改变了路线，注意提前规划。', cols: 22, rows: 22, goal: 10, build: dashedRows },
        { name: '地狱厨房', desc: '密集障碍配合更小的格子，考验极限操作。', cols: 24, rows: 24, goal: 12, build: hellWalls }
    ];

    function buildLevel(index) {
        const def = LEVELS[index];
        const wallSet = new Set();
        const walls = [];

        def.build(def.cols, def.rows).forEach(([x, y]) => {
            if (x < 0 || y < 0 || x >= def.cols || y >= def.rows) return;
            if (y <= START_ZONE.maxY && x <= START_ZONE.maxX) return;
            const key = cellKey(x, y);
            if (wallSet.has(key)) return;
            wallSet.add(key);
            walls.push([x, y]);
        });

        return {
            index,
            name: def.name,
            desc: def.desc,
            cols: def.cols,
            rows: def.rows,
            goal: def.goal,
            walls,
            wallSet
        };
    }

    function placeFood(level, snake, random = Math.random) {
        const occupied = new Set(level.wallSet);
        snake.forEach((seg) => occupied.add(cellKey(seg.x, seg.y)));

        const free = [];
        for (let y = 0; y < level.rows; y += 1) {
            for (let x = 0; x < level.cols; x += 1) {
                if (!occupied.has(cellKey(x, y))) free.push([x, y]);
            }
        }

        if (free.length === 0) return { x: -1, y: -1 };
        const pick = free[Math.floor(random() * free.length)];
        return { x: pick[0], y: pick[1] };
    }

    function newRound(level, random = Math.random) {
        const snake = START_SNAKE.map((seg) => ({ x: seg.x, y: seg.y }));
        return {
            snake,
            dir: { x: 1, y: 0 },
            queue: [],
            food: placeFood(level, snake, random),
            eaten: 0,
            score: 0
        };
    }

    function queueDirection(round, x, y) {
        const reference = round.queue.length ? round.queue[round.queue.length - 1] : round.dir;
        if (x === -reference.x && y === -reference.y) return;
        if (x === reference.x && y === reference.y) return;
        if (round.queue.length < 2) round.queue.push({ x, y });
    }

    /** Moves the snake one cell. Returns 'running', 'dead' or 'won'. */
    function step(round, level, random = Math.random) {
        if (round.queue.length) round.dir = round.queue.shift();

        const head = { x: round.snake[0].x + round.dir.x, y: round.snake[0].y + round.dir.y };

        if (head.x < 0 || head.y < 0 || head.x >= level.cols || head.y >= level.rows) return 'dead';
        if (level.wallSet.has(cellKey(head.x, head.y))) return 'dead';

        const growing = head.x === round.food.x && head.y === round.food.y;
        const bodyLimit = growing ? round.snake.length : round.snake.length - 1;
        for (let i = 0; i < bodyLimit; i += 1) {
            if (round.snake[i].x === head.x && round.snake[i].y === head.y) return 'dead';
        }

        round.snake.unshift(head);

        if (!growing) {
            round.snake.pop();
            return 'running';
        }

        round.eaten += 1;
        round.score += 10 * (level.index + 1);
        if (round.eaten >= level.goal) return 'won';
        round.food = placeFood(level, round.snake, random);
        return 'running';
    }

    return { LEVELS, START_SNAKE, cellKey, buildLevel, newRound, placeFood, queueDirection, step };
})();

if (typeof module === 'object' && module.exports) {
    module.exports = SnakeRules;
}
