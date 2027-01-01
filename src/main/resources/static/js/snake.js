(() => {
    'use strict';

    const BOARD = 480;
    const START_ZONE = { maxX: 5, maxY: 3 };
    const STATES = { READY: 'ready', RUNNING: 'running', PAUSED: 'paused', OVER: 'over', WON: 'won' };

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

    const KEY_MAP = {
        ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
        w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
        W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0]
    };

    const els = {
        canvas: document.getElementById('board'),
        overlay: document.getElementById('overlay'),
        overlayTitle: document.getElementById('overlayTitle'),
        overlayText: document.getElementById('overlayText'),
        startBtn: document.getElementById('startBtn'),
        nextBtn: document.getElementById('nextBtn'),
        levelSelect: document.getElementById('levelSelect'),
        speedSelect: document.getElementById('speedSelect'),
        levelDesc: document.getElementById('levelDesc'),
        score: document.getElementById('score'),
        progress: document.getElementById('progress'),
        best: document.getElementById('best')
    };

    const ctx = els.canvas.getContext('2d');

    let level = null;
    let levelIndex = 0;
    let tickMs = 160;
    let snake = [];
    let food = { x: -1, y: -1 };
    let dir = { x: 1, y: 0 };
    let queue = [];
    let state = STATES.READY;
    let eaten = 0;
    let score = 0;
    let acc = 0;
    let lastFrame = 0;

    const cellKey = (x, y) => x + ',' + y;

    function readBest(index) {
        try {
            return Number(localStorage.getItem('snake.best.' + index)) || 0;
        } catch (e) {
            return 0;
        }
    }

    function writeBest(index, value) {
        try {
            if (value > readBest(index)) localStorage.setItem('snake.best.' + index, String(value));
        } catch (e) {
            // 隐私模式下 localStorage 不可用，忽略
        }
    }

    function buildLevelSelect() {
        LEVELS.forEach((def, index) => {
            const option = document.createElement('option');
            option.value = String(index);
            option.textContent = (index + 1) + '. ' + def.name;
            els.levelSelect.appendChild(option);
        });
    }

    function loadLevel(index) {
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

        levelIndex = index;
        level = { cols: def.cols, rows: def.rows, goal: def.goal, walls, wallSet };
        els.levelSelect.value = String(index);
        els.levelDesc.textContent = def.desc;
        els.best.textContent = String(readBest(index));
    }

    function placeFood() {
        const occupied = new Set(level.wallSet);
        snake.forEach((seg) => occupied.add(cellKey(seg.x, seg.y)));

        const free = [];
        for (let y = 0; y < level.rows; y += 1) {
            for (let x = 0; x < level.cols; x += 1) {
                if (!occupied.has(cellKey(x, y))) free.push([x, y]);
            }
        }

        if (free.length === 0) {
            food = { x: -1, y: -1 };
            return;
        }
        const pick = free[Math.floor(Math.random() * free.length)];
        food = { x: pick[0], y: pick[1] };
    }

    function prepareRound() {
        snake = [{ x: 3, y: 2 }, { x: 2, y: 2 }, { x: 1, y: 2 }];
        dir = { x: 1, y: 0 };
        queue = [];
        eaten = 0;
        score = 0;
        acc = 0;
        placeFood();
        updateHud();
    }

    function updateHud() {
        els.score.textContent = String(score);
        els.progress.textContent = eaten + ' / ' + level.goal;
    }

    function setState(next) {
        state = next;

        if (next === STATES.RUNNING) {
            acc = 0;
            lastFrame = 0;
        }

        els.overlay.classList.toggle('hidden', next === STATES.RUNNING);
        els.nextBtn.hidden = true;

        if (next === STATES.READY) {
            els.overlayTitle.textContent = '准备好了吗？';
            els.overlayText.textContent = '按空格键开始，用方向键或 WASD 控制移动。';
            els.startBtn.textContent = '开始游戏';
        } else if (next === STATES.PAUSED) {
            els.overlayTitle.textContent = '已暂停';
            els.overlayText.textContent = '按空格键或点击继续游戏。';
            els.startBtn.textContent = '继续游戏';
        } else if (next === STATES.OVER) {
            els.overlayTitle.textContent = '游戏结束';
            els.overlayText.textContent = '得分 ' + score + ' · 吃了 ' + eaten + ' 个食物';
            els.startBtn.textContent = '再来一局';
            writeBest(levelIndex, score);
            els.best.textContent = String(readBest(levelIndex));
        } else if (next === STATES.WON) {
            els.overlayTitle.textContent = '🎉 过关！';
            els.overlayText.textContent = '得分 ' + score + '，已达成 ' + level.goal + ' 个目标。';
            els.startBtn.textContent = '再玩一次';
            els.nextBtn.hidden = levelIndex >= LEVELS.length - 1;
            writeBest(levelIndex, score);
            els.best.textContent = String(readBest(levelIndex));
        }
    }

    function restartToReady() {
        prepareRound();
        setState(STATES.READY);
    }

    function startRound() {
        prepareRound();
        setState(STATES.RUNNING);
        els.startBtn.blur();
    }

    function queueDirection(x, y) {
        const reference = queue.length ? queue[queue.length - 1] : dir;
        if (x === -reference.x && y === -reference.y) return;
        if (x === reference.x && y === reference.y) return;
        if (queue.length < 2) queue.push({ x, y });
    }

    function step() {
        if (queue.length) dir = queue.shift();

        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

        if (head.x < 0 || head.y < 0 || head.x >= level.cols || head.y >= level.rows) {
            setState(STATES.OVER);
            return;
        }
        if (level.wallSet.has(cellKey(head.x, head.y))) {
            setState(STATES.OVER);
            return;
        }

        const growing = head.x === food.x && head.y === food.y;
        const bodyLimit = growing ? snake.length : snake.length - 1;
        for (let i = 0; i < bodyLimit; i += 1) {
            if (snake[i].x === head.x && snake[i].y === head.y) {
                setState(STATES.OVER);
                return;
            }
        }

        snake.unshift(head);

        if (growing) {
            eaten += 1;
            score += 10 * (levelIndex + 1);
            updateHud();
            if (eaten >= level.goal) {
                setState(STATES.WON);
                return;
            }
            placeFood();
        } else {
            snake.pop();
        }
    }

    function mix(from, to, t) {
        const a = parseInt(from.slice(1), 16);
        const b = parseInt(to.slice(1), 16);
        const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
        const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
        const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
        return 'rgb(' + r + ',' + g + ',' + bl + ')';
    }

    function fillCell(x, y, size, radius, color) {
        const px = x * size + 1.5;
        const py = y * size + 1.5;
        const width = size - 3;
        const r = Math.min(radius, width / 2);

        ctx.beginPath();
        ctx.moveTo(px + r, py);
        ctx.arcTo(px + width, py, px + width, py + width, r);
        ctx.arcTo(px + width, py + width, px, py + width, r);
        ctx.arcTo(px, py + width, px, py, r);
        ctx.arcTo(px, py, px + width, py, r);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
    }

    function drawEyes(size) {
        const head = snake[0];
        if (!head) return;

        const cx = (head.x + 0.5) * size;
        const cy = (head.y + 0.5) * size;
        const forward = size * 0.17;
        const side = size * 0.19;
        const radius = Math.max(1.6, size * 0.09);

        [-1, 1].forEach((sign) => {
            const ex = cx + dir.x * forward + (dir.x === 0 ? sign * side : 0);
            const ey = cy + dir.y * forward + (dir.y === 0 ? sign * side : 0);
            ctx.beginPath();
            ctx.arc(ex, ey, radius, 0, Math.PI * 2);
            ctx.fillStyle = '#052e26';
            ctx.fill();
        });
    }

    function draw(now) {
        const size = BOARD / level.cols;

        ctx.clearRect(0, 0, BOARD, BOARD);

        const background = ctx.createLinearGradient(0, 0, BOARD, BOARD);
        background.addColorStop(0, '#0b1728');
        background.addColorStop(1, '#111f33');
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, BOARD, BOARD);

        ctx.strokeStyle = 'rgba(148, 163, 184, .08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 1; c < level.cols; c += 1) {
            const x = Math.round(c * size) + 0.5;
            ctx.moveTo(x, 0);
            ctx.lineTo(x, BOARD);
        }
        for (let r = 1; r < level.rows; r += 1) {
            const y = Math.round(r * size) + 0.5;
            ctx.moveTo(0, y);
            ctx.lineTo(BOARD, y);
        }
        ctx.stroke();

        level.walls.forEach(([x, y]) => fillCell(x, y, size, 3, '#334155'));

        if (food.x >= 0) {
            const pulse = 0.86 + 0.14 * Math.sin(now / 170);
            const cx = (food.x + 0.5) * size;
            const cy = (food.y + 0.5) * size;
            const radius = size * 0.3 * pulse;

            ctx.beginPath();
            ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(249, 115, 22, .28)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fillStyle = '#fb923c';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(cx - radius * 0.28, cy - radius * 0.3, radius * 0.3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, .72)';
            ctx.fill();
        }

        for (let i = snake.length - 1; i >= 0; i -= 1) {
            const seg = snake[i];
            if (i === 0) {
                fillCell(seg.x, seg.y, size, 5, '#34d399');
            } else {
                const t = snake.length === 1 ? 0 : i / (snake.length - 1);
                fillCell(seg.x, seg.y, size, 4, mix('#34d399', '#0d9488', t * 0.8));
            }
        }

        drawEyes(size);
    }

    function togglePause() {
        if (state === STATES.RUNNING) {
            setState(STATES.PAUSED);
        } else if (state === STATES.PAUSED) {
            setState(STATES.RUNNING);
        } else {
            startRound();
        }
    }

    function handleKey(event) {
        const tag = (event.target && event.target.tagName) || '';
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(tag)) return;

        const key = event.key;

        if (key === ' ' || key === 'Spacebar') {
            event.preventDefault();
            togglePause();
            return;
        }
        if (key === 'r' || key === 'R') {
            event.preventDefault();
            restartToReady();
            return;
        }

        const move = KEY_MAP[key];
        if (!move) return;

        event.preventDefault();
        if (state === STATES.READY || state === STATES.OVER || state === STATES.WON) {
            startRound();
        }
        if (state === STATES.RUNNING) queueDirection(move[0], move[1]);
    }

    function loop(now) {
        if (!lastFrame) lastFrame = now;
        let dt = now - lastFrame;
        lastFrame = now;
        if (dt > 250) dt = 250;

        if (state === STATES.RUNNING) {
            acc += dt;
            let guard = 0;
            while (acc >= tickMs && state === STATES.RUNNING && guard < 8) {
                acc -= tickMs;
                step();
                guard += 1;
            }
        }

        draw(now);
        requestAnimationFrame(loop);
    }

    els.startBtn.addEventListener('click', () => {
        if (state === STATES.PAUSED) {
            setState(STATES.RUNNING);
        } else {
            startRound();
        }
    });

    els.nextBtn.addEventListener('click', () => {
        loadLevel(Math.min(levelIndex + 1, LEVELS.length - 1));
        startRound();
    });

    els.levelSelect.addEventListener('change', () => {
        loadLevel(Number(els.levelSelect.value));
        restartToReady();
        els.levelSelect.blur();
    });

    els.speedSelect.addEventListener('change', () => {
        tickMs = Number(els.speedSelect.value) || 160;
        try {
            localStorage.setItem('snake.speed', String(tickMs));
        } catch (e) {
            // 隐私模式下 localStorage 不可用，忽略
        }
        els.speedSelect.blur();
    });

    function init() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        els.canvas.width = Math.round(BOARD * dpr);
        els.canvas.height = Math.round(BOARD * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        buildLevelSelect();

        try {
            const savedSpeed = localStorage.getItem('snake.speed');
            if (savedSpeed && els.speedSelect.querySelector('option[value="' + savedSpeed + '"]')) {
                els.speedSelect.value = savedSpeed;
            }
        } catch (e) {
            // 隐私模式下 localStorage 不可用，忽略
        }
        tickMs = Number(els.speedSelect.value) || 160;

        loadLevel(0);
        restartToReady();

        window.addEventListener('keydown', handleKey);
        requestAnimationFrame(loop);
    }

    init();
})();
