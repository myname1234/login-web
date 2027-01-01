# Login Web

基于 Spring Boot 3 + Thymeleaf 的 Java Web 示例：登录、会话保持、退出登录、未登录拦截，以及登录后游玩的贪吃蛇小游戏。

## 环境

- JDK 25+
- Maven 3.8+

本机已安装（便携版）：

| 组件 | 路径 |
|---|---|
| JDK 25 | `%USERPROFILE%\tools\jdk-25.0.5.1` |
| Maven 3.9.9 | `%USERPROFILE%\tools\apache-maven-3.9.9` |

两者已写入用户环境变量 `JAVA_HOME` 与 `PATH`，**新开终端**后可直接使用 `java` / `mvn`。
Maven 已配置阿里云镜像（`%USERPROFILE%\.m2\settings.xml`），依赖下载更快。

## 运行

```bash
mvn spring-boot:run
```

启动后访问 http://localhost:8080/ ，未登录会自动跳转到登录页。登录后点首页的「🎮 开始贪吃蛇」进入游戏（`/game`）。

## 贪吃蛇

游戏页：`/game`（需登录），纯前端实现，无第三方依赖。

| 功能 | 说明 |
|---|---|
| 键盘控制 | `↑` `↓` `←` `→` 或 `W` `A` `S` `D` 转向；`空格` 开始/暂停；`R` 重开本关 |
| 选关 | 4 个关卡：新手村（无障碍）、十字走廊（十字墙）、断墙迷宫（三道断墙）、地狱厨房（密集障碍 + 更小格子） |

| 速度 | 慢速 / 正常 / 快速 / 极速（对应 220 / 160 / 110 / 70 毫秒一格），选择会记在 localStorage |
| 目标 | 每关需吃到指定数量的食物即过关，可点「下一关」继续；最高分按关卡保存在本地 |

实现要点：

- 固定步长循环（`requestAnimationFrame` + 时间累加器），切换速度时不会跳帧。
- 转向指令进队列（最多 2 条），比较的是队列末尾方向，避免快速连按导致反向自杀。
- 撞墙、撞障碍、咬到自己判定结束；吃掉的食物不会刷新在蛇身或墙体上。

## 测试账号

| 用户名 | 密码 |
|---|---|
| demo | 123456 |
| admin | admin123 |

## 测试

```bash
mvn test                                # 页面与会话流程
node --test src/test/js/                # 贪吃蛇规则（需要 Node 18+）
```

## 打包

```bash
mvn package
java -jar target/login-web-1.0.0.jar
```

## 结构

```
src/main/java/com/example/loginweb
├── LoginWebApplication.java      启动类
├── config/WebConfig.java         注册登录拦截器
├── service/UserService.java      内存用户与密码校验
└── web
    ├── LoginController.java      GET/POST /login, POST /logout
    ├── HomeController.java       GET / 首页、GET /game 游戏页
    ├── LoginInterceptor.java     未登录访问受保护页面时跳转登录
    └── SessionKeys.java          会话键常量
src/main/resources
├── templates/login.html, home.html, game.html
├── static/css/style.css, game.css
├── static/js/snake-rules.js      贪吃蛇规则（关卡、移动、食物、过关判定）
├── static/js/snake.js            贪吃蛇页面：绘制、输入、循环
└── application.properties
```

## 说明

- 用户数据保存在内存中，重启即恢复，仅用于演示。
- 登录成功后重建会话（防止会话固定攻击），退出登录时销毁会话。
- 登录后的跳转地址只接受站内相对路径，避免开放重定向。
- 会话 ID 只通过 Cookie 传递（`tracking-modes=cookie`），不会出现在 URL 中。

## 常见问题

- `mvn test` 输出 `Tests run: 0`：多为 VS Code Java 扩展用 ECJ 预编译出了带 `Unresolved compilation problems` 的 stub class，
  Maven 增量编译误判为最新。执行 `mvn clean test` 即可恢复正常。
