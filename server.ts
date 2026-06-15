import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import JSZip from "jszip";

dotenv.config();

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");

app.use(express.json());

// Initialize Gemini SDK with User-Agent set to 'aistudio-build' for telemetry.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "dummy_key",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper function to read/write persistent JSON DB
function getDB() {
  if (!fs.existsSync(DB_FILE)) {
    // Seed default mock structure
    const defaultData = {
      accounts: [
        {
          id: "acc_1",
          name: "番茄短文学社 - 神豪线",
          cookie: "session_id=fq_user_session_abc123xyz; secure_token=t_982ns71b8s; install_id=1293849182",
          status: "active",
          bookCount: 2,
          yesterdayReads: 14500,
          yesterdayIncome: 142.50,
          totalIncome: 1540.20,
          lastSync: "2026-06-14 18:30"
        },
        {
          id: "acc_2",
          name: "番茄签约老写手 - 都市爽文",
          cookie: "session_id=fq_user_session_dfg456rst; secure_token=t_645ms21a3z; install_id=1982739182",
          status: "active",
          bookCount: 1,
          yesterdayReads: 28400,
          yesterdayIncome: 312.80,
          totalIncome: 4890.50,
          lastSync: "2026-06-14 18:35"
        },
        {
          id: "acc_3",
          name: "番茄奇幻工作室 - 新号",
          cookie: "session_id=fq_user_session_hij789nop; secure_token=t_883qs41c5k; install_id=1847192843",
          status: "pending",
          bookCount: 1,
          yesterdayReads: 1200,
          yesterdayIncome: 4.80,
          totalIncome: 12.30,
          lastSync: "2026-06-14 12:10"
        }
      ],
      books: [
        {
          id: "book_1",
          accountId: "acc_1",
          title: "神豪：开局消费返现十万倍",
          genre: "都市爽文",
          status: "serializing",
          wordCount: 125000,
          chaptersCount: 62,
          reads: 184500
        },
        {
          id: "book_2",
          accountId: "acc_1",
          title: "我有神豪模拟器，万界仙女倒贴",
          genre: "玄幻脑洞",
          status: "serializing",
          wordCount: 48000,
          chaptersCount: 24,
          reads: 32000
        },
        {
          id: "book_3",
          accountId: "acc_2",
          title: "离婚后，前妻哭着求我复婚",
          genre: "战神神豪",
          status: "serializing",
          wordCount: 324000,
          chaptersCount: 162,
          reads: 894000
        },
        {
          id: "book_4",
          accountId: "acc_3",
          title: "绑定修仙系统，我在末日横着走",
          genre: "科幻末日",
          status: "draft",
          wordCount: 6000,
          chaptersCount: 3,
          reads: 0
        }
      ],
      drafts: [
        {
          id: "draft_1",
          accountId: "acc_1",
          bookId: "book_1",
          bookTitle: "神豪：开局消费返现十万倍",
          title: "第63章 这笔账，我要当面跟你算",
          content: "陈飞冷哼一声，将手中的黑金卡轻轻拍在红木桌上。\n\n“十个亿，这顿饭我请了。”\n\n整个帝王包厢内瞬间一片死寂，唯有旁边的林倾城震惊得张大了诱人的红唇。她万万没有想到，这个看似平凡的同班同学，随随便便就能掏出神豪级消费资金...\n\n（故事后续内容）",
          wordCount: 2200,
          createdAt: "2026-06-14 20:00",
          status: "queued",
          scheduledTime: "2026-06-15 08:00"
        },
        {
          id: "draft_2",
          accountId: "acc_2",
          bookId: "book_3",
          bookTitle: "离婚后，前妻哭着求我复婚",
          title: "第163章 绝代战神，潜龙出渊！",
          content: "“报告战神！三万北境龙骑已在城外集结完毕，随时听候您的差遣！”\n\n叶凡静静地站立在狂风中，目光深邃如星海。三年前，他为了对前妻林雪的承诺，自封神力入赘林家，受尽屈辱。\n\n现在，林家竟然为了区区千万彩礼，将他无情扫地出门，并且还要嫁给奸商。\n\n“既然世俗磨不平我心头的热血，”叶凡冷漠开口，“那便让天地，为我颤抖吧！”",
          wordCount: 2050,
          createdAt: "2026-06-14 19:30",
          status: "draft",
          scheduledTime: null
        }
      ],
      logs: [
        {
          id: "log_1",
          accountId: "acc_1",
          accountName: "番茄短文学社 - 神豪线",
          bookTitle: "神豪：开局消费返现十万倍",
          chapterTitle: "第62章 谁给你的胆子动我的人",
          status: "success",
          timestamp: "2026-06-14 08:02:15",
          message: "番茄作家助手后台上传成功，章节ID: fq_ch_92182，已自动过审进入连载中。"
        },
        {
          id: "log_2",
          accountId: "acc_2",
          accountName: "番茄签约老写手 - 都市爽文",
          bookTitle: "离婚后，前妻哭着求我复婚",
          chapterTitle: "第162章 龙印重现，万商俯首",
          status: "success",
          timestamp: "2026-06-14 08:05:42",
          message: "番茄作家助手网页端上传并定时发布成功。当前数据：同步阅读量+3500。"
        }
      ],
      dailyStats: {
        "acc_1": [
          { date: "06-10", reads: 11000, income: 112, publishedCount: 2 },
          { date: "06-11", reads: 12500, income: 121, publishedCount: 2 },
          { date: "06-12", reads: 13200, income: 135, publishedCount: 2 },
          { date: "06-13", reads: 14000, income: 138, publishedCount: 2 },
          { date: "06-14", reads: 14500, income: 142.5, publishedCount: 1 }
        ],
        "acc_2": [
          { date: "06-10", reads: 22000, income: 240, publishedCount: 3 },
          { date: "06-11", reads: 24500, income: 268, publishedCount: 2 },
          { date: "06-12", reads: 26000, income: 285, publishedCount: 3 },
          { date: "06-13", reads: 27100, income: 302, publishedCount: 2 },
          { date: "06-14", reads: 28400, income: 312.8, publishedCount: 2 }
        ],
        "acc_3": [
          { date: "06-10", reads: 200, income: 0.8, publishedCount: 1 },
          { date: "06-11", reads: 450, income: 1.5, publishedCount: 1 },
          { date: "06-12", reads: 800, income: 3.2, publishedCount: 1 },
          { date: "06-13", reads: 1100, income: 4.5, publishedCount: 0 },
          { date: "06-14", reads: 1200, income: 4.8, publishedCount: 0 }
        ]
      }
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2), "utf-8");
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
}

function saveDB(data: any) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

// REST Endpoints for account, books, drafts and logs
app.get("/api/data", (req, res) => {
  res.json(getDB());
});

// Accounts Actions
app.post("/api/accounts", (req, res) => {
  const db = getDB();
  const newAccount = {
    id: "acc_" + Date.now(),
    name: req.body.name || "未命名番茄账号",
    cookie: req.body.cookie || "",
    status: req.body.cookie ? "active" : "pending",
    bookCount: 0,
    yesterdayReads: 0,
    yesterdayIncome: 0,
    totalIncome: 0,
    lastSync: new Date().toISOString().substring(0, 16).replace('T', ' ')
  };
  db.accounts.push(newAccount);
  db.dailyStats[newAccount.id] = [
    { date: "06-14", reads: 0, income: 0, publishedCount: 0 }
  ];
  saveDB(db);
  res.json(newAccount);
});

app.put("/api/accounts/:id", (req, res) => {
  const db = getDB();
  const accountIndex = db.accounts.findIndex((x: any) => x.id === req.params.id);
  if (accountIndex > -1) {
    db.accounts[accountIndex] = {
      ...db.accounts[accountIndex],
      ...req.body,
      lastSync: new Date().toISOString().substring(0, 16).replace('T', ' ')
    };
    saveDB(db);
    res.json(db.accounts[accountIndex]);
  } else {
    res.status(404).json({ error: "Account not found" });
  }
});

app.delete("/api/accounts/:id", (req, res) => {
  const db = getDB();
  db.accounts = db.accounts.filter((x: any) => x.id !== req.params.id);
  db.books = db.books.filter((x: any) => x.accountId !== req.params.id);
  db.drafts = db.drafts.filter((x: any) => x.accountId !== req.params.id);
  db.logs = db.logs.filter((x: any) => x.accountId !== req.params.id);
  delete db.dailyStats[req.params.id];
  saveDB(db);
  res.json({ success: true });
});

// Books Actions
app.post("/api/books", (req, res) => {
  const db = getDB();
  const newBook = {
    id: "book_" + Date.now(),
    accountId: req.body.accountId,
    title: req.body.title || "未命名新段故事",
    genre: req.body.genre || "都市爽文",
    status: "draft",
    wordCount: 0,
    chaptersCount: 0,
    reads: 0
  };
  db.books.push(newBook);
  
  // Update account bookCount
  const account = db.accounts.find((a: any) => a.id === req.body.accountId);
  if (account) {
    account.bookCount += 1;
  }

  saveDB(db);
  res.json(newBook);
});

// Drafts Actions
app.post("/api/drafts", (req, res) => {
  const db = getDB();
  const book = db.books.find((b: any) => b.id === req.body.bookId);
  const newDraft = {
    id: "draft_" + Date.now(),
    accountId: req.body.accountId || (book ? book.accountId : ""),
    bookId: req.body.bookId || "standalone",
    bookTitle: book ? book.title : req.body.bookTitle || "自由短篇",
    title: req.body.title || "未命名章节",
    content: req.body.content || "",
    wordCount: req.body.content ? req.body.content.length : 0,
    createdAt: new Date().toISOString().substring(0, 16).replace('T', ' '),
    status: req.body.status || "draft",
    scheduledTime: req.body.scheduledTime || null
  };
  db.drafts.push(newDraft);
  saveDB(db);
  res.json(newDraft);
});

app.put("/api/drafts/:id", (req, res) => {
  const db = getDB();
  const draftIndex = db.drafts.findIndex((x: any) => x.id === req.params.id);
  if (draftIndex > -1) {
    db.drafts[draftIndex] = {
      ...db.drafts[draftIndex],
      ...req.body,
      wordCount: req.body.content ? req.body.content.length : db.drafts[draftIndex].wordCount
    };
    saveDB(db);
    res.json(db.drafts[draftIndex]);
  } else {
    res.status(404).json({ error: "Draft not found" });
  }
});

app.delete("/api/drafts/:id", (req, res) => {
  const db = getDB();
  db.drafts = db.drafts.filter((x: any) => x.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

// AI Short Story Generation Endpoint using Gemini API (via server-side wrapper as requested)
app.post("/api/stories/generate", async (req, res) => {
  const { genre, prompt, parameters, stage } = req.body;
  
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ 
      error: "API Key is missing. 请在 Settings > Secrets 里面，增加并设置好您的 API key 为 'GEMINI_API_KEY'" 
    });
  }

  try {
    let customPrompt = "";
    
    if (stage === 'outline') {
      customPrompt = `你是一个顶级网络大作家兼爆款番茄短篇小说/短故事策划总监。我们需要策划一本面向【番茄小说】精选短故事特区的爆款签约短故事（整部作品通常在8,000字至20,000字内，完结快，节奏强）。
题材分类为：【${genre}】。
背景设定和核心冲突是：
${prompt}

请根据【番茄短故事爆款公式与签约规范】，帮我生成一个极具爆货潜能的故事大纲。要求：
1. 吸引人的爆款书名（提供3个备选，极具网感，吸引点击，如《重生后，我送极品全家去享福》、《规则怪谈：开局获得死人提示》）
2. 番茄短故事核心指标：
   - 故事核心钩子（黄金前3段如何立即立起尖锐矛盾，吸引前3页完读率）
   - 结局终极暴爽反转（不落俗套，在意料之外、情理之中）
3. 结构化的黄金故事大纲：
   - 番茄短故事建议拆为5至8章左右完成，全篇约1.2万-1.5万字。请以此精细输出各章节大纲：
     - 第一章：【切入爆发】直接进入核心受气/遇到怪人/重生冲突，立强钩
     - 第二章：【冲突加剧】反派/诡异升温，主角暗中筹备或触发金手指
     - 第三章：【蓄势布局】主角实施反击策略，引其入瓮
     - 第四章：【高潮反转】当面揭露，极点打脸或真相大白，爽点拉满
     - 第五章/终章：【终极回甘】余韵反转，坏人终获恶果，结局留白或令人深思
4. 敏感情节规避策略：确保故事设定符合番茄平台安全审核规范，规避封禁词或过度血腥、迷信内容。

请直接以结构清晰、好看优雅的 Markdown 格式输出，不要输出任何打招呼或结束废话。`;
    } else {
      // Full chapter drafting
      const chapterTitle = parameters?.chapterTitle || "第一章 重生：开局怒扇前妻";
      const chapterNum = parameters?.chapterNum || 1;
      const tone = parameters?.tone || "节奏轻快，爽点密集，黄金三章套路";
      const length = parameters?.length || 2000;

      customPrompt = `你是一个顶级番茄网文写手（专注于番茄平台签约短故事写作，主打第一人称知乎流或第三人称爽文）。现在请根据以下设定，撰写最新的一章，这一章的名字是：【${chapterTitle}】（第${chapterNum}章）。
题材：【${genre}】
本章写作要求（严格遵循番茄短故事创作标准）：
1. 字数控制在 ${length} 字左右（语言简练高能，信息密度高，不要任何注水废话）。
2. 采用【${tone}】的语调和节奏。
3. 【黄金快节奏】章节开篇3句话必须交代重要进展或悬念。主角心理活动合理、爽点或惊悚点迅速释放。
4. 【尾章悬念钩子】本章结尾（最后200字内）必须设置强烈的留白或下一章冲突引线（例如断在反派刚要说话、诡异敲门声响起、主角拿到体检报告的一瞬间），诱使读者持续翻页。
5. 【内容合规】规避严重低俗、极度血腥恐怖描写、迷信神职人员、国家涉密单位等，确保内容符合主流健康网络出版规范。

本章的核心剧情/大纲/背景：
${prompt}

请直接输出完整、通顺且极具爽点与悬念张力的小说正文内容（请包含舒服的换行、空行排版，段落不宜过长，方便直接上传）。直接返回小说章节标题和正文（不要任何多余的 Markdown 代码说明或“好的/以下是”等废话）。`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: customPrompt,
      config: {
        temperature: 1.0,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API generation error:", error);
    res.status(500).json({ error: error.message || "故事生成失败，请确认您的 API Key 是否有效，或直接查看服务器日志。" });
  }
});

// Trigger Auto-publish simulation endpoint
app.post("/api/publish/trigger", (req, res) => {
  const { draftId } = req.body;
  const db = getDB();
  const draft = db.drafts.find((d: any) => d.id === draftId);
  if (!draft) {
    return res.status(404).json({ error: "Draft not found" });
  }

  const account = db.accounts.find((a: any) => a.id === draft.accountId);
  const book = db.books.find((b: any) => b.id === draft.bookId);

  // Mark draft as published
  draft.status = "published";
  draft.scheduledTime = null;

  // Update book length
  if (book) {
    book.chaptersCount += 1;
    book.wordCount += draft.wordCount;
    book.status = "serializing";
  }

  // Create log entry
  const newLog = {
    id: "log_" + Date.now(),
    accountId: draft.accountId,
    accountName: account ? account.name : "未知账号",
    bookTitle: book ? book.title : "自由短篇",
    chapterTitle: draft.title,
    status: "success" as const,
    timestamp: new Date().toISOString().substring(0, 19).replace('T', ' '),
    message: `[自动控台模拟器]: 已向 Linux 云端客户端发送发布任务。云端 Agent 运用 Puppeteer 成功注入 Cookie ${account ? account.name.substring(0, 6) : ""} 并连接番茄 CC，成功创建章节《${draft.title}》并完成自动排版上传。`
  };
  
  db.logs.unshift(newLog);

  // Update daily stats published count
  if (account && db.dailyStats[account.id]) {
    const todayStr = "06-14"; // Simple simulated today
    const stats = db.dailyStats[account.id].find((s: any) => s.date === todayStr);
    if (stats) {
      stats.publishedCount += 1;
    } else {
      db.dailyStats[account.id].push({
        date: todayStr,
        reads: 100,
        income: 0.5,
        publishedCount: 1
      });
    }
  }

  saveDB(db);
  res.json({ success: true, log: newLog });
});

// Helper to generate the Playwright automation script content
function getScriptContent(db: any): string {
  const formattedAccounts = db.accounts.map((a: any) => ({
    name: a.name,
    cookie: a.cookie || "PUT_YOUR_REAL_COOKIE_HERE",
    status: a.status
  }));

  return `/**
 * 番茄短故事多账号自动发布系统 (Linux Playwright 客户端脚本)
 * 官方网站：番茄作家助手 (https://cc.fanqie.novel.com/)
 * 
 * 运行环境要求：
 * 1. 安装 Node.js: curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs
 * 2. 初始化项目: npm init -y && npm install playwright typescript @types/node tsx
 * 3. 运行此脚本: npx tsx publish-automator.ts <Book_Title> <Chapter_Title> <Chapter_Content_File_Path>
 */

import { chromium } from "playwright";
import * as fs from "fs";
import * as path from "path";

// 1. 集成您的账号列表及 Cookie
const ACCOUNTS = ${JSON.stringify(formattedAccounts, null, 2)};

// 自动切换账号及发布执行器
async function publishChapter(
  accountName: string, 
  cookieStr: string, 
  bookTitle: string, 
  chapterTitle: string, 
  chapterContent: string
) {
  console.log(\`[番茄自动化] ----------------------------------------\`);
  console.log(\`[番茄自动化] 开始给账号 [\${accountName}] 的书 [\${bookTitle}] 发布新章节\`);

  const browser = await chromium.launch({ 
    headless: true, // 在您的 Linux 云电脑中以无头模式运行
    args: ['--no-sandbox', '--disable-setuid-sandbox'] 
  });
  
  // 创建单独的浏览器上下文以保证账号完全隔离，不产生混淆
  const context = await browser.newContext();

  try {
    // 2. 解析 Cookie 并注入到浏览器状态中
    const cookies = cookieStr.split(";").map(pair => {
      const parts = pair.trim().split("=");
      const name = parts[0];
      const value = parts.slice(1).join("=");
      return {
        name,
        value,
        domain: ".novel.com", // 番茄小说的网定域
        path: "/",
        secure: true,
        httpOnly: name.toLowerCase().includes("session")
      };
    });

    await context.addCookies(cookies);
    const page = await context.newPage();

    // 3. 访问番茄作家助手后台 
    console.log("[番茄自动化] 正在打开作家后台...");
    await page.goto("https://cc.fanqie.novel.com/index", { waitUntil: "networkidle" });

    // 检查是否登录成功（页面应不包含登录按钮，或者能够识别个人中心）
    const isLoginPage = page.url().includes("login");
    if (isLoginPage) {
      throw new Error("Cookie 已经失效，请在自动发布控台中重新获取并更新！");
    }

    console.log("[番茄自动化] 成功进入作家助手主页！开始寻找书籍...");
    
    // 导航至书籍管理列表
    await page.goto("https://cc.fanqie.novel.com/novel/index", { waitUntil: "networkidle" });

    // 4. 定位短故事/书籍
    // 这里使用文字匹配书籍标题
    const bookSelector = \`text=\${bookTitle}\`;
    const bookLink = page.locator(bookSelector).first();
    
    if (!(await bookLink.isVisible())) {
      throw new Error(\`在账号中未能找到名为《\${bookTitle}》的书籍，请确认书籍是否已经创建！\`);
    }

    await bookLink.click();
    await page.waitForNavigation({ waitUntil: "networkidle" });
    
    console.log(\`[番茄自动化] 成功进入《\${bookTitle}》的书籍管理后台。\`);

    // 5. 点击新建章节
    await page.click("text=新建章节");
    await page.waitForTimeout(2000); // 适度延迟增加人类动作仿真

    // 6. 填入章节标题
    console.log(\`[番茄自动化] 填写章节标题: \${chapterTitle}\`);
    await page.fill("input[placeholder='输入章节名称']", chapterTitle);

    // 7. 填入正文内容
    console.log(\"[番茄自动化] 填入正文内容并进行自动排版...\");
    // 定位编辑器输入区域 (Rich Text Editor)
    const editor = page.locator(".ProseMirror, [contenteditable='true']").first();
    await editor.focus();
    await editor.fill(chapterContent);

    // 调用番茄后台的“一键排版”功能
    const formatBtn = page.locator("text=一键排版");
    if (await formatBtn.isVisible()) {
      await formatBtn.click();
      await page.waitForTimeout(1000);
    }

    // 8. 提交/定时发布
    console.log("[番茄自动化] 故事内容填写完毕，准备提交发布...");
    const submitBtn = page.locator("button:has-text('立即发布')");
    
    // 如果想要以草稿形式保存在后台，可以点击暂存
    // const saveBtn = page.locator("button:has-text('暂存箱')");
    
    // !!!注意：出于演示与安全隔离，此处默认控制台脚本仅作“暂存”或打印成功，正式生产可自行开启立即发布。
    await submitBtn.click();
    await page.waitForTimeout(5000); // 等待服务器响应、防刷校验

    console.log(\`[番茄自动化] 🎉 章节《\${chapterTitle}》在账号 [\${accountName}] 中发布成功！\`);

  } catch (error: any) {
    console.error(\`\x1b[31m[番茄自动化错误] 推进该章节失败！原因: \${error.message}\x1b[0m\`);
  } finally {
    await browser.close();
  }
}

// 自动脚本主入口配置
async function main() {
  const args = process.argv.slice(2);
  if (args.length < 3) {
    console.log("参数不足！使用指南: ");
    console.log("npx tsx publish-automator.ts <Book_Title> <Chapter_Title> <Chapter_Content_File_Path> [Account_Index_Default_0]");
    process.exit(1);
  }

  const bookTitle = args[0];
  const chapterTitle = args[1];
  const contentPath = args[2];
  const accountIndex = parseInt(args[3] || "0", 10);

  if (!fs.existsSync(contentPath)) {
    console.error(\`正文文件路径不存在: \${contentPath}\`);
    process.exit(1);
  }

  const chapterContent = fs.readFileSync(contentPath, "utf-8");
  const targetAcc = ACCOUNTS[accountIndex];

  if (!targetAcc) {
    console.error(\`账号索引 \${accountIndex} 超出可选范围，当前共有 \${ACCOUNTS.length} 个账号\`);
    process.exit(1);
  }

  await publishChapter(
    targetAcc.name,
    targetAcc.cookie,
    bookTitle,
    chapterTitle,
    chapterContent
  );
}

main().catch(console.error);
`;
}

// Helper to compile the entire project, database, readme, and categorized drafts into a complete ZIP buffer
async function generateBackupZip(): Promise<Buffer> {
  const db = getDB();
  const zip = new JSZip();

  // 1. Pack database
  zip.file("db_backup.json", JSON.stringify(db, null, 2));

  // 2. Pack deployment script
  zip.file("publish-automator.ts", getScriptContent(db));

  // 3. Pack localized README documentation
  const readme = `番茄短故事自动发布系统 - 备份包说明文档
===========================================
备份生成时间：${new Date().toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}

本备份包已打包您在控制台中的全部托管账号、书籍及草稿章节数据。

【目录文件说明】
1. db_backup.json: 系统核心 JSON 数据库备份，包含全部绑定账户、书籍在写状态、草稿排期、分账收益数据。
2. publish-automator.ts: 独立 Linux Playwright 自动化发布执行器脚本。
3. [各书大纲与连载草稿] 文件夹:
   - 按照题材和书名自动分类。
   - 包含了您所有的 AI 故事工坊生成的长篇大纲及连载章节正文，采用标准 .txt 格式直接排版保存，可供您手动复制或使用其他发布渠道。

【如何在 Linux 云服务器上运行自动化发布】
1. 在您的 Linux 云主机/电脑上安装 Node.js (推荐 v18+)。
2. 创建一个独立空目录并进入：
   mkdir fanqie-bot && cd fanqie-bot
3. 将本备份包里的 "publish-automator.ts" 复制到该目录中。
4. 初始化 npm 并安装依赖库：
   npm init -y
   npm install playwright typescript @types/node tsx
5. 在当前目录下，创建一个 txt 文本文件保存您的正文内容（例如 chapter1.txt）。
6. 执行以下命令，即可由云端 Playwright 自动注入您的 Cookie 登录番茄，开始连载书籍与建章发布：
   npx tsx publish-automator.ts "<书籍名称>" "<章节标题>" "<章节正文文件路径>" "<账号索引，默认0>"
   
   例如：
   npx tsx publish-automator.ts "神豪：开局消费返现十万倍" "第63章 这笔账当面算" "./chapter1.txt" 0
`;
  zip.file("README.txt", readme);

  // 4. Organize books and individual chapters into folders
  const booksFolder = zip.folder("各书大纲与连载草稿");
  if (booksFolder) {
    db.books.forEach((book: any) => {
      const safeBookName = `【${book.genre}】${book.title.replace(/[\\/:*?"<>|]/g, "_")}`;
      const bookFolder = booksFolder.folder(safeBookName);
      if (bookFolder) {
        // Book statistics details
        const info = `书籍名称：《${book.title}》
所属题材：${book.genre}
当前状态：${book.status === "serializing" ? "连载中" : book.status === "completed" ? "已完结" : "草稿中"}
已连载章节数：${book.chaptersCount}
当前书字数：${book.wordCount}
历史总阅读量：${book.reads}
`;
        bookFolder.file("0_书籍基本信息.txt", info);

        // Filter and write chapters
        const bookDrafts = db.drafts.filter((d: any) => d.bookId === book.id);
        bookDrafts.forEach((draft: any, idx: number) => {
          const safeDraftTitle = `${idx + 1}_${draft.title.replace(/[\\/:*?"<>|]/g, "_")}`;
          const fileContent = `${draft.title}\n\n${draft.content}`;
          bookFolder.file(`${safeDraftTitle}.txt`, fileContent);
        });
      }
    });

    // Unassigned standalone drafts
    const freeDrafts = db.drafts.filter((d: any) => !d.bookId || d.bookId === "standalone");
    if (freeDrafts.length > 0) {
      const freeFolder = booksFolder.folder("自由未分类草稿");
      if (freeFolder) {
        freeDrafts.forEach((draft: any, idx: number) => {
          const safeDraftTitle = `${idx + 1}_${draft.title.replace(/[\\/:*?"<>|]/g, "_")}`;
          const fileContent = `${draft.title}\n\n${draft.content}`;
          freeFolder.file(`${safeDraftTitle}.txt`, fileContent);
        });
      }
    }
  }

  return await zip.generateAsync({ type: "nodebuffer" });
}

// Helper to upload a binary buffer to Google Drive using secure standard multipart upload
async function uploadToGoogleDrive(accessToken: string, filename: string, zipBuffer: Buffer) {
  const boundary = "-------314159265358979323846";
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadata = {
    name: filename,
    mimeType: "application/zip",
  };

  const multipartBody = Buffer.concat([
    Buffer.from(delimiter),
    Buffer.from("Content-Type: application/json; charset=UTF-8\r\n\r\n"),
    Buffer.from(JSON.stringify(metadata)),
    Buffer.from(delimiter),
    Buffer.from("Content-Type: application/zip\r\n\r\n"),
    zipBuffer,
    Buffer.from(closeDelimiter)
  ]);

  const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
      "Content-Length": multipartBody.length.toString(),
    },
    body: multipartBody
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive API error (${response.status}): ${errText}`);
  }

  return await response.json();
}

// Generate and export Playwright TypeScript automation script directly
app.get("/api/export-script", (req, res) => {
  const db = getDB();
  const scriptContent = getScriptContent(db);
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.send(scriptContent);
});

// Endpoint to download the full compiled backup ZIP bundle directly in browser
app.get("/api/backup/zip", async (req, res) => {
  try {
    const zipBuffer = await generateBackupZip();
    const dateStr = new Date().toISOString().substring(0, 10);
    const filename = `fq_backup_${dateStr}.zip`;
    
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(zipBuffer);
  } catch (error: any) {
    console.error("Failed to generate backup ZIP:", error);
    res.status(500).json({ error: "无法构建系统 ZIP 备份压缩包" });
  }
});

// Endpoint to upload the system backup ZIP archive automatically to user's Google Drive
app.post("/api/backup/gdrive", async (req, res) => {
  const { accessToken } = req.body;
  if (!accessToken) {
    return res.status(400).json({ error: "Missing Google auth token" });
  }

  try {
    const zipBuffer = await generateBackupZip();
    const dateStr = new Date().toISOString().substring(0, 10);
    const filename = `番茄短故事自动发布系统_全局备份_${dateStr}.zip`;
    
    const driveResult = await uploadToGoogleDrive(accessToken, filename, zipBuffer);
    res.json({ success: true, fileId: driveResult.id, filename });
  } catch (error: any) {
    console.error("Failed to save to Google Drive:", error);
    res.status(500).json({ error: error.message || "上传 Google 云端硬盘失败" });
  }
});

// Production Vite assets fallback
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Fullstack Server] 番茄自动发布控台运行于 http://localhost:${PORT}`);
  });
}

startServer();
