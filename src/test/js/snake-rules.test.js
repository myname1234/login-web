const test = require('node:test');
const assert = require('node:assert');

const SnakeRules = require('../../main/resources/static/js/snake-rules.js');

test('running into a wall or the edge ends the round', () => {
    const level = SnakeRules.buildLevel(1);
    assert.ok(level.wallSet.has('10,10'));

    const round = SnakeRules.newRound(level);
    round.snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }];
    round.dir = { x: 1, y: 0 };
    round.food = { x: 0, y: 0 };
    assert.strictEqual(SnakeRules.step(round, level), 'dead');

    const open = SnakeRules.buildLevel(0);
    const edge = SnakeRules.newRound(open);
    edge.snake = [{ x: 19, y: 5 }, { x: 18, y: 5 }];
    edge.dir = { x: 1, y: 0 };
    edge.food = { x: 0, y: 0 };
    assert.strictEqual(SnakeRules.step(edge, open), 'dead');
});

test('moving into the cell the tail leaves keeps the snake alive', () => {
    const level = SnakeRules.buildLevel(0);
    const round = SnakeRules.newRound(level);
    round.snake = [{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 1 }];
    round.dir = { x: 1, y: 0 };
    round.food = { x: 0, y: 0 };

    assert.strictEqual(SnakeRules.step(round, level), 'running');
    assert.deepStrictEqual(round.snake[0], { x: 2, y: 1 });
    assert.strictEqual(round.snake.length, 4);
});

test('biting your own body ends the round', () => {
    const level = SnakeRules.buildLevel(0);
    const round = SnakeRules.newRound(level);
    round.snake = [{ x: 2, y: 1 }, { x: 2, y: 2 }, { x: 1, y: 2 }, { x: 1, y: 1 }];
    round.dir = { x: 0, y: 1 };
    round.food = { x: 0, y: 0 };

    assert.strictEqual(SnakeRules.step(round, level), 'dead');
});

test('a reverse turn is ignored and the queue holds at most two turns', () => {
    const level = SnakeRules.buildLevel(0);
    const round = SnakeRules.newRound(level);

    SnakeRules.queueDirection(round, -1, 0);
    SnakeRules.queueDirection(round, 1, 0);
    assert.deepStrictEqual(round.queue, []);

    SnakeRules.queueDirection(round, 0, 1);
    SnakeRules.queueDirection(round, 0, -1);
    SnakeRules.queueDirection(round, -1, 0);
    SnakeRules.queueDirection(round, 0, -1);
    assert.deepStrictEqual(round.queue, [{ x: 0, y: 1 }, { x: -1, y: 0 }]);
});

test('the start cells of every level are free of walls', () => {
    SnakeRules.LEVELS.forEach((def, index) => {
        const level = SnakeRules.buildLevel(index);
        level.walls.forEach(([x, y]) => assert.ok(x > 5 || y > 3, 'wall at ' + x + ',' + y));
    });

    const hell = SnakeRules.buildLevel(3);
    ['1,2', '2,2', '3,2'].forEach((key) => assert.ok(!hell.wallSet.has(key)));
});

test('food never spawns on a wall or on the snake', () => {
    const level = SnakeRules.buildLevel(3);
    const round = SnakeRules.newRound(level);

    for (let i = 0; i < 300; i += 1) {
        const value = (i * 0.0037) % 1;
        const food = SnakeRules.placeFood(level, round.snake, () => value);
        assert.ok(food.x >= 0 && food.y >= 0);
        assert.ok(!level.wallSet.has(SnakeRules.cellKey(food.x, food.y)));
        assert.ok(!round.snake.some((seg) => seg.x === food.x && seg.y === food.y));
    }
});

test('eating grows the snake and the last needed food wins the level', () => {
    const level = SnakeRules.buildLevel(0);

    const grow = SnakeRules.newRound(level);
    grow.snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }];
    grow.dir = { x: 1, y: 0 };
    grow.food = { x: 6, y: 5 };
    assert.strictEqual(SnakeRules.step(grow, level, () => 0), 'running');
    assert.strictEqual(grow.snake.length, 3);
    assert.notDeepStrictEqual(grow.food, { x: 6, y: 5 });

    const win = SnakeRules.newRound(level);
    win.eaten = level.goal - 1;
    win.snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }];
    win.dir = { x: 1, y: 0 };
    win.food = { x: 6, y: 5 };
    assert.strictEqual(SnakeRules.step(win, level), 'won');
    assert.strictEqual(win.eaten, level.goal);
    assert.strictEqual(win.score, 10 * (level.index + 1));
});
