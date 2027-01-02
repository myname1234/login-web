const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const JS_DIR = path.join(__dirname, '../../main/resources/static/js');

// 用最小 DOM 桩在 node:vm 里加载两个页面脚本，验证 snake.js 和规则模块的接线。
function bootPage() {
    const handlers = {};
    const elements = {};
    const store = new Map();
    const ctx = new Proxy({}, {
        get(target, prop) {
            if (prop === 'createLinearGradient') return () => ({ addColorStop() {} });
            if (typeof prop === 'string') {
                if (!(prop in target)) target[prop] = () => {};
                return target[prop];
            }
            return undefined;
        },
        set(target, prop, value) {
            target[prop] = value;
            return true;
        }
    });

    function element(id) {
        return {
            id,
            textContent: '',
            hidden: false,
            value: id === 'speedSelect' ? '160' : '',
            width: 0,
            height: 0,
            classList: { toggle() {} },
            appendChild() {},
            querySelector() { return {}; },
            addEventListener(type, fn) { handlers[id + ':' + type] = fn; },
            blur() {},
            getContext() { return ctx; }
        };
    }

    const math = Object.create(Math);
    math.random = () => 0;

    const sandbox = {
        document: {
            getElementById: (id) => elements[id] || (elements[id] = element(id)),
            createElement: () => element('option')
        },
        window: {
            devicePixelRatio: 1,
            addEventListener(type, fn) { handlers['window:' + type] = fn; }
        },
        localStorage: {
            getItem: (key) => (store.has(key) ? store.get(key) : null),
            setItem: (key, value) => store.set(key, value)
        },
        requestAnimationFrame: (fn) => { frame = fn; },
        Math: math,
        Set,
        Number,
        String,
        parseInt
    };

    let frame = null;
    let now = 0;

    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(JS_DIR, 'snake-rules.js'), 'utf8'), sandbox, { filename: 'snake-rules.js' });
    vm.runInContext('this.SnakeRules = SnakeRules;', sandbox);

    return {
        sandbox,
        elements,
        store,
        press(key) {
            handlers['window:keydown']({ key, target: { tagName: 'BODY' }, preventDefault() {} });
        },
        frames(count) {
            for (let i = 0; i < count; i += 1) {
                const fn = frame;
                frame = null;
                now += 160;
                fn(now);
            }
        },
        loadPageScript() {
            vm.runInContext(fs.readFileSync(path.join(JS_DIR, 'snake.js'), 'utf8'), sandbox, { filename: 'snake.js' });
        }
    };
}

test('the page script runs a round to the win overlay', () => {
    const page = bootPage();
    // 把第一关目标改成 1，方便在测试里用几步就走完；食物随机数为 0，固定落在 (0,0)。
    page.sandbox.SnakeRules.LEVELS[0].goal = 1;
    page.loadPageScript();

    page.press(' ');
    page.press('ArrowUp');
    page.frames(3);

    page.press('ArrowLeft');
    page.frames(4);

    assert.strictEqual(page.elements.overlayTitle.textContent, '🎉 过关！');
    assert.strictEqual(page.elements.score.textContent, '10');
    assert.strictEqual(page.elements.progress.textContent, '1 / 1');
    assert.strictEqual(page.elements.best.textContent, '10');
    assert.strictEqual(page.store.get('snake.best.0'), '10');
});

test('the page script shows the game over overlay when the snake hits the wall', () => {
    const page = bootPage();
    page.loadPageScript();

    page.press(' ');
    page.frames(30);

    assert.strictEqual(page.elements.overlayTitle.textContent, '游戏结束');
    assert.strictEqual(page.elements.score.textContent, '0');
});
