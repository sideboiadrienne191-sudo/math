import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { getMathData } from "./src/data/mathData";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Gemini SDK if API key is provided
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "") {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API initialized successfully.");
  } catch (error) {
    console.error("Failed to initialize Gemini API:", error);
  }
} else {
  console.log("No GEMINI_API_KEY found or it is default. Fallback compiler will be used.");
}

// Ensure cache directory exists for generated knowledge files
const cacheDir = path.resolve(process.cwd(), "cache_knowledge");
if (!fs.existsSync(cacheDir)) {
  fs.mkdirSync(cacheDir, { recursive: true });
}

// 1. Math Knowledge Page Generator API / Router
app.get("/knowledge/:filename", async (req, res) => {
  const filename = req.params.filename;
  const rawName = filename.replace(/\.html$/i, "");
  
  // Find metadata from math CSV data
  const mathPoints = getMathData();
  const matchedPoint = mathPoints.find(p => p.name === rawName) || {
    name: rawName,
    category: "数学知识",
    subcategory: "拓展学习",
    grade: "小学通用"
  };

  const { name, category, subcategory, grade } = matchedPoint;
  const cacheFilePath = path.join(cacheDir, `${rawName}.html`);

  // Check if cache exists
  if (fs.existsSync(cacheFilePath)) {
    const cachedHTML = fs.readFileSync(cacheFilePath, "utf-8");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.send(cachedHTML);
  }

  // If Gemini is available, try to generate a personalized visual lesson
  if (ai) {
    try {
      console.log(`Generating AI dynamic mathematical lesson for: ${name}...`);
      const prompt = `你是一位杰出的小学数学教育家，擅长用最简单、易懂、充满趣味的方式教学。
请为小学生生成一个高质量、精美、支持互动体验的单文件 HTML 课程网页。

【教授的学情知识点】
- 知识点名称：${name}
- 模块分类：${category}
- 子分类：${subcategory}
- 适合年级：${grade || '小学通用 (根据内容自适应)'}

【页面视觉与排版约束】
1. 必须使用最现代的 Tailwind CSS 样式，可以通过包含以下 CDN 引入：
   <script src="https://unpkg.com/@tailwindcss/browser@4"></script>
2. 主色调必须搭配温暖、亮丽、对儿童眼睛友好的粉色、黄色、薄荷绿和天蓝色。使用大圆角布局 (rounded-2xl / rounded-3xl)，充足的留白与气泡阴影，文字排版清晰欢快。
3. 必须包含一个可爱的卡通吉祥物形象（例如 兔兔老师、小象强强），用他温和鼓励的语言来引导学习。

【必须包含的模块】
1. 【顶部炫彩海报栏 (Header Balloon)】：展示年级、大类别标签，采用欢快的渐变和可爱的 Emoji。
2. 【故事魔法堂 (Concept Storytelling)】：用日常生活中常见的生动故事引入，解释什么是【${name}】。例如去果园打捞苹果、糖果平分、切蛋糕或者买零食。
3. 【数理实验大黑板 (Interactive Sandbox)】：设计一个可以通过 JavaScript 运行的动态互动玩乐区域！比如支持点击“新增”和“减少”物品、点亮拼图、勾选答案，并在画面上实时输出可爱可互动的 SVG 几何图形、苹果或金牌。
4. 【智慧星大闯关 (Quizzes Level)】：设置至少 3 道有趣的单选题。点击选项时，必须立即显示漂亮的弹出卡片提示，包含详细好玩的解析说理（回答正确时：显示“🎉 恭喜你！获得一颗智慧星！”；回答错误时：温和提醒，“💡 差一点点哦，小兔米米给你支个招：... 再试一次吧！”）。
5. 当所有 3 道题均回答正确后，显示一个精美的“完课勋章卡片”。

【重要要求】
- 必须是纯 HTML，且所有的 JavaScript、CSS、动画逻辑等全部写在同一个文件里。
- 输出内容必须是完全可以直接在 iframe 中安全独立运行的。
- 绝不要在开头或结尾添加任何 Markdown 代码块标签（如 \`\`\`html 或 \`\`\`），只要纯净的 HTML 字符串。如果带了，请确保最外层就是 <!DOCTYPE html> 声明。
- 所有的说明文字必须是简体中文，幽默风趣。`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      let htmlContent = response.text || "";

      // Post-process response to secure and clean code tags if any
      if (htmlContent.includes("```html")) {
        htmlContent = htmlContent.split("```html")[1].split("```")[0];
      } else if (htmlContent.includes("```")) {
        htmlContent = htmlContent.split("```")[1].split("```")[0];
      }
      htmlContent = htmlContent.trim();

      if (htmlContent.startsWith("<!DOCTYPE") || htmlContent.startsWith("<html")) {
        // Cache the output as it is valid html
        fs.writeFileSync(cacheFilePath, htmlContent, "utf-8");
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        return res.send(htmlContent);
      } else {
        console.warn("AI generated content did not return clean HTML, using beautiful fallback compiler.");
      }
    } catch (err) {
      console.error("Gemini lesson generation failed:", err);
    }
  }

  // Fallback beautiful template when AI is missing or fails
  const fallbackHTML = generateFallbackHTML(name, category, subcategory, grade);
  fs.writeFileSync(cacheFilePath, fallbackHTML, "utf-8");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.send(fallbackHTML);
});

// 2. Clear Course Cache Endpoint (Optional helper)
app.post("/api/clear-cache", (req, res) => {
  try {
    const files = fs.readdirSync(cacheDir);
    for (const file of files) {
      fs.unlinkSync(path.join(cacheDir, file));
    }
    res.json({ success: true, message: "缓存已清理！" });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Fallback HTML page compiler logic
function generateFallbackHTML(name: string, category: string, subcategory: string, grade: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name} - 小学生趣味数学</title>
  <script src="https://unpkg.com/@tailwindcss/browser@4"></script>
  <style>
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    @keyframes bounce-slow {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-8px); }
    }
    .bounce-slow {
      animation: bounce-slow 3s infinite ease-in-out;
    }
  </style>
</head>
<body class="bg-gradient-to-br from-pink-50 via-amber-50 to-emerald-50 min-h-screen p-4 sm:p-6 text-gray-800">
  <div class="max-w-3xl mx-auto bg-white rounded-3xl shadow-xl border-4 border-amber-200 overflow-hidden">
    <!-- Header -->
    <div class="bg-gradient-to-r from-emerald-400 to-teal-500 p-6 text-white text-center relative border-b-6 border-emerald-600">
      <div class="absolute top-4 left-4 bg-yellow-300 text-yellow-800 text-xs font-bold px-3 py-1 rounded-full border border-yellow-400 shadow-sm">
        🎒 ${grade || '小学重点'}
      </div>
      <div class="text-xs uppercase tracking-wider font-bold opacity-90 mb-1 mt-2">
        📂 ${category} · ${subcategory}
      </div>
      <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-md">
        🌟 趣味学习：${name}
      </h1>
    </div>

    <!-- Cartoon mascot card -->
    <div class="p-6">
      <div class="flex items-start bg-pink-50 rounded-2xl p-5 border-2 border-pink-100 gap-4 mb-6 relative">
        <div class="text-5xl select-none leading-none bounce-slow">🐰</div>
        <div>
          <h3 class="font-bold text-pink-700 text-sm mb-1">数学伙伴：小兔米米 🐰</h3>
          <p class="text-sm text-pink-900 leading-relaxed">
            “嗨！我是今天陪你提前学数学的小兔米米！我们要挑战的是：<strong>【${name}】</strong>。不要害怕，数学其实像拼几何积木一样好玩，跟着我完成【魔法书】、【实验室】和【智慧大闯关】，你就能把它掌握得明明白白！加油！”
          </p>
        </div>
      </div>

      <!-- Theory Lesson -->
      <div class="bg-amber-50 rounded-2xl p-6 border-2 border-amber-100 mb-6">
        <h2 class="text-lg font-bold text-amber-800 mb-3 flex items-center gap-2">
          📖 探索魔法书
        </h2>
        <div class="text-sm text-amber-900 space-y-3 leading-relaxed">
          <p>
            在平常生活里，我们经常会用到 <strong>【${name}】</strong>的学问。比如当你折一架对称的纸飞机时就是几何；买冰淇淋零钱计算是算术；数着跑道长短就是度量。
          </p>
          <div class="p-3 bg-white rounded-xl border border-amber-200 font-medium">
            💡 <strong>小兔米米的独家思考口诀：</strong><br>
            “大数看清数位，小数瞄准点对；几何先拼骨架，应用多画线段！”
          </div>
          <p>
            跟着这个秘诀，你会觉得小学课本上的奥秘完全藏不住！在提前学过之后，回到校园班级里你就是超级数学小达人！
          </p>
        </div>
      </div>

      <!-- Live Playground / Virtual Game representation -->
      <div class="bg-blue-50 rounded-2xl p-6 border-2 border-blue-100 mb-6">
        <h2 class="text-lg font-bold text-blue-800 mb-3 flex items-center gap-2">
          🔮 趣味数学实验室
        </h2>
        <p class="text-xs text-blue-700 mb-4 font-medium">
          请点一点下面的计数按钮，看看彩色星星和水果的增减变化，锻炼自己的直观数感：
        </p>
        <div class="flex flex-col items-center justify-center bg-white rounded-2xl p-6 border-2 border-dashed border-blue-200">
          <div class="text-center mb-4 w-full">
            <span class="text-xs text-gray-400 font-bold tracking-widest block mb-2">📊 数值可视算盘</span>
            <div id="counter-items" class="flex flex-wrap gap-3 justify-center py-2 min-h-16 items-center">
              <!-- JS-populated apples or shapes -->
            </div>
          </div>
          <div class="flex items-center gap-4">
            <button id="btn-minus" class="bg-amber-400 hover:bg-amber-500 active:scale-95 text-white px-5 py-2.5 rounded-2xl font-bold transition-all cursor-pointer border-b-4 border-amber-600 shadow-md">
              ➖ 拿掉一个
            </button>
            <span id="counter-display" class="text-3xl font-black text-blue-600 w-12 text-center">5</span>
            <button id="btn-plus" class="bg-emerald-400 hover:bg-emerald-500 active:scale-95 text-white px-5 py-2.5 rounded-2xl font-bold transition-all cursor-pointer border-b-4 border-emerald-600 shadow-md">
              ➕ 放入一个
            </button>
          </div>
        </div>
      </div>

      <!-- Quiz Section -->
      <div class="bg-purple-50 rounded-2xl p-6 border-2 border-purple-100 mb-4">
        <h2 class="text-lg font-bold text-purple-800 mb-4 flex items-center gap-2">
          ⚔️ 智慧星三星大挑战
        </h2>
        
        <div id="quiz-container" class="space-y-6">
          <!-- Populated by JS -->
        </div>

        <div id="quiz-result" class="mt-6 text-center hidden">
          <div class="p-5 rounded-2xl bg-emerald-100 border-3 border-emerald-300 text-emerald-800 text-base font-bold shadow-lg animate-bounce">
            🎉 哇！太赞了！你成功解答了关于【${name}】的全部难题，快去主页给它打个绿色的勾吧！
          </div>
        </div>
      </div>
    </div>
  </div>

  <script>
    let count = 5;
    const itemsContainer = document.getElementById('counter-items');
    const digitsDisplay = document.getElementById('counter-display');
    const emojis = ['🍇', '🐸', '🐼', '🍍', '🚀', '⭐', '🎈', '🍩', '💡', '🌈', '🍦', '🚗', '🎯'];
    const activeEmoji = emojis[Math.floor(Math.random() * emojis.length)];

    function updateSandbox() {
      digitsDisplay.textContent = count;
      itemsContainer.innerHTML = '';
      if (count === 0) {
        itemsContainer.innerHTML = '<span class="text-gray-400 text-xs">没有小宝贝在盒子里面呢 📭</span>';
        return;
      }
      for (let i = 0; i < count; i++) {
        const span = document.createElement('span');
        span.className = 'text-3xl transform transition-all duration-300 hover:scale-130 hover:rotate-12 inline-block';
        span.textContent = activeEmoji;
        itemsContainer.appendChild(span);
      }
    }

    document.getElementById('btn-minus').onclick = () => {
      if (count > 0) {
        count--;
        updateSandbox();
      }
    };
    document.getElementById('btn-plus').onclick = () => {
      if (count < 15) {
        count++;
        updateSandbox();
      }
    };

    updateSandbox();

    const title = "${name}";
    const category = "${category}";
    
    function getQuestions() {
      if (title.includes('数字') || title.includes('数') || title.includes('位')) {
        return [
          {
            q: "第一关：在10以内的数字中，以下哪个数字代表“什么也没有”？",
            options: ["A. 1", "B. 0", "C. 3"],
            answer: 1,
            explain: "0是一个神奇的数字，在表示数量时，它代表没有任何东西哦！"
          },
          {
            q: "第二关：把一包包含15个小糖果的礼包分拆，那么以下哪个数字大于11且小于15呢？",
            options: ["A. 10", "B. 13", "C. 16"],
            answer: 1,
            explain: "13比11大、比15小，数轴排成一列是 11 < 13 < 15！"
          },
          {
            q: "第三关：十进制中，“十个一是十，十个十是一百，十个一百是——”？",
            options: ["A. 二百", "B. 一千", "C. 一万"],
            answer: 1,
            explain: "十进制满十进一，十个一百是一千！"
          }
        ];
      }
      if (title.includes('乘') || title.includes('除') || title.includes('积')) {
        return [
          {
            q: "第一关：求 4 个 5 相加的和，写成乘法算式最合适的是：",
            options: ["A. 4 + 5", "B. 5 × 4", "C. 5 + 5 + 5 + 5"],
            answer: 1,
            explain: "有4个相同的加数5相加，可以用乘法表示：5 乘 4！"
          },
          {
            q: "第二关：九八四十几？口诀说：“九八——”：",
            options: ["A. 六十三", "B. 七十二", "C. 八十一"],
            answer: 1,
            explain: "九八七十二，乘法口诀真有用，算题快人一步！"
          },
          {
            q: "第三关：如果有12本漂亮的数学本子平分给3个同学，每个同学能拿几个本子？",
            options: ["A. 3个", "B. 4个", "C. 5个"],
            answer: 1,
            explain: "12除以3等于4！每个人平均获得4个本子。"
          }
        ];
      }
      if (title.includes('加') || title.includes('减')) {
        return [
          {
            q: "第一关：295 加 503 用估算的话，大约最接近多少？",
            options: ["A. 600", "B. 800", "C. 1000"],
            answer: 1,
            explain: "295很接近300，503很接近500，300加500等于800，所以估算大约是800！"
          },
          {
            q: "第二关：如果在遇到需要加减法的题目中看到“小括号()”，我们小兔子该怎么走？",
            options: ["A. 先计算小括号里面的", "B. 当它不存在，从左边往右算", "C. 最后再来计算它"],
            answer: 0,
            explain: "小括号是算术王国里“插队的特权小火车”，看到它务必先算小括号内的！"
          },
          {
            q: "第三关：大叔钓了36条鱼，小兔咪米钓了14条鱼。小兔比大叔少钓了多少条？",
            options: ["A. 50条", "B. 22条", "C. 20条"],
            answer: 1,
            explain: "少掉的数量用减法算：36 减 14 等于 22 条！"
          }
        ];
      }
      return [
        {
          q: "第一关：掌握了课前提前学知识 【" + title + "】 的首要方法是什么？",
          options: ["A. 只能死记硬背公式", "B. 结合趣味数字小实验与图形，快乐体会学透骨架", "C. 直接翻书把答案全抄下来"],
          answer: 1,
          explain: "数学不是干瘪的公式，结合图形折纸、分画苹果、搭积木，理解它为什么这么算，才是提前学之王！"
        },
        {
          q: "第二关：当你在做 【" + title + "】 相关综合实践题思路卡住，该怎么做？",
          options: ["A. 沮丧痛哭直接放弃", "B. 画画辅助几何线段图，寻找已知数与未知数的悄悄话", "C. 在卷子上写个‘不会’"],
          answer: 1,
          explain: "数学是最好的侦探游戏。拿着画笔画画简图、画条线段，藏在文字背后的等量天平自己就会出来啦！"
        },
        {
          q: "第三关：对未来小学数学知识储备做适当课前了解，能够：",
          options: ["A. 构建完整的数感知识大拼图，帮助思维敏捷、未来在学校课堂学得更加有信心", "B. 浪费游戏时间", "C. 让我们的书包变得更重"],
          answer: 0,
          explain: "提前学像是先到游乐场拿了一份隐藏高彩地图。当你和同学正式在课堂上游玩时，心中成竹在胸，思维大开！"
        }
      ];
    }

    const quizData = getQuestions();
    const quizContainer = document.getElementById('quiz-container');

    quizData.forEach((qItem, qIdx) => {
      const card = document.createElement('div');
      card.className = 'bg-white rounded-2xl p-5 shadow-sm border border-purple-100 transition-all hover:shadow-md';
      
      const questionText = document.createElement('p');
      questionText.className = 'font-bold mb-3 text-purple-950 text-sm';
      questionText.innerText = qItem.q;
      card.appendChild(questionText);

      const optionsDiv = document.createElement('div');
      optionsDiv.className = 'grid grid-cols-1 gap-3 sm:grid-cols-3';

      qItem.options.forEach((opt, oIdx) => {
        const btn = document.createElement('button');
        btn.className = 'bg-gray-50 hover:bg-purple-100 active:scale-98 text-left sm:text-center text-xs py-3 px-4 rounded-xl font-medium border-4 border-transparent cursor-pointer transition-all duration-200';
        btn.innerText = opt;
        btn.onclick = () => {
          Array.from(optionsDiv.children).forEach(child => {
            child.className = child.className.replace('border-emerald-400 bg-emerald-50 text-emerald-800 font-bold', '').replace('border-pink-400 bg-pink-50 text-pink-800 font-bold', '');
            child.className += ' bg-gray-50';
          });
          
          const explainArea = card.querySelector('.explain-area');
          explainArea.classList.remove('hidden');

          if (oIdx === qItem.answer) {
            btn.className = 'bg-emerald-50 text-emerald-800 border-4 border-emerald-400 text-xs py-3 px-4 rounded-xl font-bold transition-all';
            explainArea.className = 'explain-area mt-3 p-3.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs border border-emerald-200';
            explainArea.innerHTML = "✨ <strong>完全正确！你是小天才！🐻</strong><br>" + qItem.explain;
            card.setAttribute('data-passed', 'true');
            checkAllPassed();
          } else {
            btn.className = 'bg-pink-50 text-pink-800 border-4 border-pink-400 text-xs py-3 px-4 rounded-xl font-bold transition-all';
            explainArea.className = 'explain-area mt-3 p-3.5 rounded-xl bg-pink-50 text-pink-800 text-xs border border-pink-200';
            explainArea.innerHTML = "💡 <strong>米米兔兔给你提示：</strong><br>" + qItem.explain;
            card.removeAttribute('data-passed');
            checkAllPassed();
          }
        };
        optionsDiv.appendChild(btn);
      });

      card.appendChild(optionsDiv);

      const explainArea = document.createElement('div');
      explainArea.className = 'explain-area mt-3 p-3 rounded-xl bg-gray-50 text-xs hidden';
      card.appendChild(explainArea);

      quizContainer.appendChild(card);
    });

    function checkAllPassed() {
      const cards = quizContainer.querySelectorAll('[data-passed]');
      if (cards.length === quizData.length) {
        document.getElementById('quiz-result').classList.remove('hidden');
      } else {
        document.getElementById('quiz-result').classList.add('hidden');
      }
    }
  </script>
</body>
</html>`;
}

// 3. Integrate Express + Vite Middleware for full stack development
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
    // Serve client-side React SPA fallback for client routes
    app.get("*", (req, res, next) => {
      // Allow knowledge routes to resolve themselves first
      if (req.path.startsWith("/knowledge/")) {
        return next();
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Elementary Math App] full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
