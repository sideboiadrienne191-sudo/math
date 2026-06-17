import { useState, useEffect, useMemo } from "react";
import { 
  Search, 
  ChevronDown, 
  ChevronRight, 
  CheckSquare, 
  Square, 
  Download, 
  Home, 
  BookOpen, 
  Sparkles, 
  Award, 
  Menu, 
  X, 
  ChevronLeft, 
  RefreshCw,
  FolderOpen,
  CheckCircle2,
  ListRestart
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { getMathData } from "./data/mathData";
import { KnowledgePoint } from "./types";

export default function App() {
  // Load raw math dataset (240+ entries) and map them
  const mathPoints = useMemo(() => getMathData(), []);

  // View state: 'dashboard' (Main Dashboard) or 'learn' (Study Hub)
  const [view, setView] = useState<"dashboard" | "learn">("dashboard");

  // Local checked progress persistence
  const [checkedPoints, setCheckedPoints] = useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem("elementary_math_checked");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Active knowledge point selected in detail view (defaults to first available item)
  const [selectedPoint, setSelectedPoint] = useState<KnowledgePoint>(() => {
    return mathPoints[0] || {
      id: "all_1",
      category: "数与代数",
      subcategory: "数的认识",
      name: "认识10以内的数字",
      grade: "1上"
    };
  });

  // Expanded categories & subcategories trackers in sidebar
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    "数与代数": true,
    "图形与几何": false,
    "统计与概率": false,
    "综合与实践": false
  });
  const [expandedSubcategories, setExpandedSubcategories] = useState<Record<string, boolean>>({});

  // Search keyword inside sidebar
  const [searchQuery, setSearchQuery] = useState("");

  // Mobile sidebar menu drawer state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Success alert/confetti state when completing/checking off
  const [celebrationMsg, setCelebrationMsg] = useState("");

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem("elementary_math_checked", JSON.stringify(checkedPoints));
  }, [checkedPoints]);

  // Overall statistics
  const totalPointsCount = mathPoints.length;
  const completedPointsCount = useMemo(() => {
    return Object.values(checkedPoints).filter(Boolean).length;
  }, [checkedPoints]);
  
  const completionPercent = useMemo(() => {
    if (totalPointsCount === 0) return 0;
    return Math.round((completedPointsCount / totalPointsCount) * 100);
  }, [completedPointsCount, totalPointsCount]);

  // Category statistics helper
  const categoryStats = useMemo(() => {
    const stats: Record<string, { completed: number; total: number }> = {
      "数与代数": { completed: 0, total: 0 },
      "图形与几何": { completed: 0, total: 0 },
      "统计与概率": { completed: 0, total: 0 },
      "综合与实践": { completed: 0, total: 0 }
    };

    mathPoints.forEach(p => {
      if (stats[p.category]) {
        stats[p.category].total++;
        if (checkedPoints[p.id]) {
          stats[p.category].completed++;
        }
      }
    });

    return stats;
  }, [checkedPoints, mathPoints]);

  // Toggle checklist status
  const togglePointChecked = (id: string, name: string) => {
    setCheckedPoints(prev => {
      const updated = { ...prev, [id]: !prev[id] };
      
      // Fun motivating prompt on newly checked off element
      if (updated[id]) {
        const praises = [
          "🎉 太极棒了！你又攻克了一个难题！",
          "🐳 智商大爆发！离数学大满贯不远啦！",
          "✨ 小兔子米米为你奉上了一枚小奖章！",
          "🌟 课外提前预习就是你的超级魔法！"
        ];
        setCelebrationMsg(`${praises[Math.floor(Math.random() * praises.length)]} 【${name}】打卡成功！`);
        setTimeout(() => setCelebrationMsg(""), 3500);
      }
      return updated;
    });
  };

  // Group directory logic (filters by Search Query)
  const groupedDirectory = useMemo(() => {
    const result: Record<string, Record<string, KnowledgePoint[]>> = {};

    mathPoints.forEach(p => {
      // Meet search query filter (Case-insensitive match on Name, Subcategory or Category)
      const matchesSearch = !searchQuery || 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.subcategory.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.grade.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return;

      if (!result[p.category]) {
        result[p.category] = {};
      }
      if (!result[p.category][p.subcategory]) {
        result[p.category][p.subcategory] = [];
      }
      result[p.category][p.subcategory].push(p);
    });

    return result;
  }, [mathPoints, searchQuery]);

  // Auto-expand category/subcategory when searching so matching child items immediately show up!
  useEffect(() => {
    if (searchQuery.trim() !== "") {
      const activeCats: Record<string, boolean> = {};
      const activeSubs: Record<string, boolean> = {};
      
      Object.keys(groupedDirectory).forEach(cat => {
        activeCats[cat] = true;
        Object.keys(groupedDirectory[cat]).forEach(sub => {
          activeSubs[`${cat}_${sub}`] = true;
        });
      });

      setExpandedCategories(prev => ({ ...prev, ...activeCats }));
      setExpandedSubcategories(prev => ({ ...prev, ...activeSubs }));
    }
  }, [searchQuery, groupedDirectory]);

  // Export non-checked math points to personal learning schedule CSV
  const handleExportCSV = () => {
    // Collect unchecked items
    const uncheckedPoints = mathPoints.filter(p => !checkedPoints[p.id]);

    if (uncheckedPoints.length === 0) {
      alert("恭喜你！所有知识点都已打卡完成，没有未学习的计划啦！⭐");
      return;
    }

    const csvRows = [
      "小学生数学知识点提前学 - 专属课外预备大纲和个性化备选课程表",
      `导出日期: ,${new Date().toLocaleDateString('zh-CN')} ${new Date().toLocaleTimeString('zh-CN')}, 学生进度: 已提前攻克 ${completedPointsCount}/${totalPointsCount} 个知识点 (${completionPercent}%)`,
      "说明：以下为尚未完成打卡（未打勾学习）的知识模块。你可以根据该结构，点击在Iframe中进入趣味实验室进行多感官动画探究，完成挑战！",
      "",
      "大分类,二级子模块,预习学前知识点,推荐年级,建议每日进度与状态"
    ];

    uncheckedPoints.forEach((p, idx) => {
      // Escape commas in names just in case
      const escapedName = p.name.replace(/"/g, '""');
      const escapedSub = p.subcategory.replace(/"/g, '""');
      csvRows.push(`"${p.category}","${escapedSub}","${escapedName}","${p.grade || '小学通用'}","⏳ 计划提前自主预习（已加载实验室）"`);
    });

    // Add Byte Order Mark (\uFEFF) for broad Chinese-Excel compatibility
    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `我的一键预习备考课程大纲_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Reset progress helper
  const handleResetProgress = () => {
    if (confirm("确定要重置当前所有学习记录吗？重置后您的打勾进度将被清空。")) {
      setCheckedPoints({});
      localStorage.removeItem("elementary_math_checked");
    }
  };

  // Category Theme Styles dictionary
  const categoryStyles: Record<string, { 
    bg: string; 
    border: string; 
    text: string; 
    accent: string; 
    lightBg: string;
    icon: string;
    desc: string;
  }> = {
    "数与代数": {
      bg: "bg-emerald-100 text-emerald-800",
      border: "border-b-4 border-emerald-100",
      text: "text-emerald-700",
      accent: "bg-emerald-500",
      lightBg: "bg-emerald-50",
      icon: "🧮",
      desc: "认识数字的奥秘、学会神奇速算的运算魔法，探索因数方程与分数运算。"
    },
    "图形与几何": {
      bg: "bg-blue-100 text-blue-800",
      border: "border-b-4 border-blue-100",
      text: "text-blue-700",
      accent: "bg-blue-400",
      lightBg: "bg-blue-50",
      icon: "📐",
      desc: "认识厘米和面积、用眼观察物体，画三角形与画圆，在图纸上对称折叠。"
    },
    "统计与概率": {
      bg: "bg-purple-100 text-purple-800",
      border: "border-b-4 border-purple-100",
      text: "text-purple-700",
      accent: "bg-purple-400",
      lightBg: "bg-purple-50",
      icon: "📊",
      desc: "条形、折线、扇形统计图整理乱糟糟的数据，研究投硬币的可能性谜题。"
    },
    "综合与实践": {
      bg: "bg-amber-100 text-amber-800",
      border: "border-b-4 border-amber-100",
      text: "text-amber-700",
      accent: "bg-amber-400",
      lightBg: "bg-amber-50",
      icon: "🛠️",
      desc: "攻克鸡兔同笼、牛吃草、浓度等思维神题，做高分思考智慧小侦探。"
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F9F4] font-sans antialiased text-slate-800 flex flex-col selection:bg-green-200 selection:text-green-900">
      
      {/* 🚀 Celebration notification */}
      <AnimatePresence>
        {celebrationMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-lg bg-green-500 text-white rounded-2xl p-4 shadow-xl border-3 border-green-300 flex items-center gap-3"
          >
            <div className="text-3xl">🏅</div>
            <p className="text-sm font-bold tracking-wide">{celebrationMsg}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 🔮 NAV BAR HEADER */}
      <header className="bg-white border-b border-green-100 sticky top-0 z-30 shadow-sm px-4 py-3 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div 
            onClick={() => setView("dashboard")} 
            className="flex items-center gap-2.5 cursor-pointer active:scale-98 transition-transform"
          >
            <div className="w-10 h-10 rounded-xl bg-green-500 flex items-center justify-center text-xl font-bold text-white shadow-md">
              🎒
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-800 leading-tight">
                小小数学家
                <span className="ml-1.5 bg-green-100 text-green-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full border border-green-200">
                  MATH ADVANCE
                </span>
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium">小学数学智慧提前学 & 趣味互动实验室</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button 
              id="nav-btn-home"
              onClick={() => setView("dashboard")} 
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${view === "dashboard" ? "bg-green-500 text-white shadow-sm" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}
            >
              <Home size={14} />
              <span className="hidden sm:inline">主页看板</span>
            </button>
            <button 
              id="nav-btn-learn"
              onClick={() => setView("learn")} 
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${view === "learn" ? "bg-green-500 text-white shadow-sm" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}
            >
              <BookOpen size={14} />
              <span className="hidden sm:inline">学习详情页</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6" id="main-content">

        {view === "dashboard" && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-6"
            id="view-dashboard"
          >
            {/* 🏆 TOP HERO & CIRCULAR PROGRESS BAR BLOCK */}
            <div className="bg-white rounded-[2rem] p-6 sm:p-8 shadow-sm border border-green-100 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
              <div className="text-center md:text-left z-10 space-y-3 max-w-xl">
                <div className="inline-flex items-center gap-1.5 bg-green-50 px-3 py-1 rounded-full text-xs font-bold text-green-700 border border-green-100">
                  <Sparkles size={13} className="text-green-500 animate-spin" />
                  数学课前提前学，领跑新学期
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-800">
                  欢迎回来，小小学霸！🐱‍🚀
                </h2>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  今天的数学大冒险准备好了吗？你已经成功提前攻克了全书的 <b>{completionPercent}%</b> 啦！
                  提前预习是打开课外思考大门的魔法钥匙。利用生动的 <b>卡通动画故事</b> 与 <b>数感沙盒交互实验室</b>，攻克难题易如反掌！
                </p>

                {/* Quick stats indicators in text */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2">
                  <div className="bg-slate-50 px-3.5 py-1.5 rounded-full border border-slate-200 text-xs text-slate-600 font-bold">
                    📂 总知识点大纲: <span className="text-green-600 font-extrabold">{totalPointsCount}</span> 个
                  </div>
                  <div className="bg-green-50 px-3.5 py-1.5 rounded-full border border-green-200 text-xs text-green-700 font-bold">
                    🟢 已打卡完成: <span className="font-extrabold">{completedPointsCount}</span>
                  </div>
                  <div className="bg-purple-50 px-3.5 py-1.5 rounded-full border border-purple-200 text-xs text-purple-700 font-bold">
                    ⏳ 待探求奥秘: <span className="font-extrabold">{totalPointsCount - completedPointsCount}</span>
                  </div>
                </div>
              </div>

              {/* ⭕ THE SVG CIRCULAR PROGRESS INTERCEPT */}
              <div className="flex flex-col items-center justify-center z-10 bg-slate-50 p-5 rounded-2xl border border-slate-200/60 shadow-xs shrink-0">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  
                  {/* SVG Circle indicator */}
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    {/* Background track */}
                    <circle 
                      cx="50" 
                      cy="50" 
                      r="42" 
                      className="stroke-slate-200 fill-none" 
                      strokeWidth="8" 
                    />
                    {/* Foreground progress */}
                    <circle 
                      cx="50" 
                      cy="50" 
                      r="42" 
                      className="stroke-green-500 fill-none transition-all duration-1000 ease-out" 
                      strokeWidth="8" 
                      strokeDasharray={2 * Math.PI * 42}
                      strokeDashoffset={2 * Math.PI * 42 - (Math.max(1, completionPercent) / 100) * (2 * Math.PI * 42)}
                      strokeLinecap="round"
                    />
                  </svg>

                  {/* Absolute Center Text percent block */}
                  <div className="absolute text-center flex flex-col items-center leading-none">
                    <span className="text-2xl font-black text-slate-800 tracking-tight">{completionPercent}%</span>
                    <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase">
                      打卡进度
                    </span>
                  </div>
                </div>

                <div className="text-center mt-3 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-3xs">
                  <span className="text-[10px] font-extrabold text-green-700 tracking-wide block">
                    🏅 掌握 {completedPointsCount} / {totalPointsCount} 点
                  </span>
                </div>
              </div>
            </div>

            {/* 🎯 MIDDLE: PROMINENT CORE CTA BUTTON ("进入提前学目录") */}
            <div className="flex justify-center py-2 w-full">
              <motion.button
                whileHover={{ scale: 1.01, y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setView("learn")}
                className="w-full cursor-pointer bg-green-500 text-white text-lg sm:text-xl font-bold py-5 rounded-[2rem] shadow-[0_15px_30px_-5px_rgba(34,197,94,0.22)] hover:bg-green-600 transition-all flex items-center justify-center gap-3 relative border-2 border-green-400"
              >
                <span>🚀 进入提前学大纲目录，开启知识探险</span>
                <span className="bg-white/20 text-white text-xs px-2.5 py-1 rounded-full font-extrabold shadow-sm">
                  去打卡预习 ➔
                </span>
                {/* Micro pointer decoration */}
                <span className="absolute -bottom-2 right-10 bg-yellow-300 text-yellow-900 border border-yellow-500 rounded px-1.5 py-0.5 text-[8px] rotate-2 font-bold select-none pointer-events-none">
                  点击这里直接进入三级大纲!
                </span>
              </motion.button>
            </div>

            {/* 🍀 BOTTOM: FOUR CORES GRID CARDS (数与代数, 图形与几何, 统计与概率, 综合与实践) */}
            <div>
              <div className="flex items-center justify-between mb-4 px-1">
                <h3 className="text-sm sm:text-base font-bold text-slate-800 tracking-tight flex items-center gap-2">
                  <span>🧭 四大核心数学大类进度</span>
                  <span className="text-xs font-normal text-slate-400">（点击任一卡片可穿梭至该板块进行预习）</span>
                </h3>
                <button 
                  onClick={handleResetProgress}
                  title="清空并重置所有打卡状态"
                  className="text-xs text-slate-400 hover:text-rose-500 flex items-center gap-1 transition-colors bg-white px-2.5 py-1 rounded-lg border border-slate-200/60 shadow-3xs cursor-pointer"
                >
                  <ListRestart size={12} />
                  <span>重置记录</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {Object.keys(categoryStyles).map(catName => {
                  const style = categoryStyles[catName];
                  const currentStats = categoryStats[catName] || { completed: 0, total: 0 };
                  const barPercent = currentStats.total === 0 ? 0 : Math.round((currentStats.completed / currentStats.total) * 100);

                  return (
                    <motion.div
                      key={catName}
                      whileHover={{ y: -4, scale: 1.01 }}
                      onClick={() => {
                        // Collapse others, open this one
                        setExpandedCategories({
                          "数与代数": catName === "数与代数",
                          "图形与几何": catName === "图形与几何",
                          "统计与概率": catName === "统计与概率",
                          "综合与实践": catName === "综合与实践"
                        });
                        setView("learn");
                      }}
                      className={`cursor-pointer bg-white rounded-[2rem] p-6 shadow-sm ${style.border} flex flex-col justify-between gap-6 transition-all border border-slate-100 hover:border-slate-200`}
                    >
                      <div className="flex justify-between items-start">
                        <div className={`p-3 ${style.lightBg} rounded-2xl`}>
                          <span className="text-2xl">{style.icon}</span>
                        </div>
                        <span className={`${style.bg} px-3 py-1 rounded-full text-xs font-bold shadow-3xs`}>
                          {currentStats.completed}/{currentStats.total} 完成 | {barPercent}%
                        </span>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold mb-2 text-slate-800">{catName}</h3>
                        <p className="text-sm text-slate-400 mb-4">{style.desc}</p>
                        <div className="w-full bg-slate-150 h-3 rounded-full overflow-hidden border border-slate-200/40">
                          <div 
                            className={`${style.accent} h-full rounded-full transition-all duration-700`}
                            style={{ width: `${barPercent}%` }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* 🏆 BOTTOM STUDY TUTORIAL CARDS */}
            <div className="bg-white rounded-[2rem] p-6 border border-green-150/80 flex flex-col md:flex-row items-center gap-4 mt-2">
              <span className="text-4xl">🦄</span>
              <div className="text-center md:text-left space-y-1">
                <h4 className="font-bold text-sm text-slate-800">学习小贴士</h4>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  点进【学习详情页】，可在侧边栏勾选你已经大致了解的知识点。勾选后，系统会自动更新该分类下的仪表盘进度！
                  如果想要打印专属的小学数学提前学规划，点击<b>“导出课程表”</b>，未打勾的硬核模块即可一键输出为 Excel 支持的 CSV 课程单。
                </p>
              </div>
            </div>

          </motion.div>
        )}

        {/* -------------------------------- VIEW 2: LEARNING DETAIL HUB -------------------------------- */}
        {view === "learn" && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col lg:flex-row gap-5"
            id="view-learn"
          >
            
            {/* 📂 TOGGLE BUTTON ON MOBILE TO RE-OPEN DRAWER */}
            <div className="lg:hidden flex items-center justify-between bg-white rounded-xl p-3 border border-gray-200 shadow-xs w-full">
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-green-500 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                <Menu size={14} />
                <span>展开三级目录大纲菜单</span>
              </button>
              
              <div className="text-xs font-bold text-slate-500">
                当前: <span className="text-green-600">【{selectedPoint.name}】</span>
              </div>
            </div>

            {/* ----------------- SIDEBAR CONTAINER (3-LEVEL NAVIGATION TREE) ----------------- */}
            <aside className={`
              fixed inset-0 lg:relative z-40 bg-white lg:bg-transparent p-4 lg:p-0 border-r border-slate-200 lg:border-r-0 lg:block lg:w-85 shrink-0 transform transition-transform duration-300
              ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            `}>
              <div className="flex flex-col h-full bg-white rounded-[2rem] lg:border-2 lg:border-green-150 overflow-hidden shadow-sm">
                
                {/* SEARCH AND BAR PANEL */}
                <div className="p-4 bg-slate-50 border-b border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                      <FolderOpen size={15} className="text-green-600" />
                      提前学三级总目录
                    </h3>
                    <button 
                      className="lg:hidden p-1 rounded-full bg-gray-100 hover:bg-gray-200 cursor-pointer"
                      onClick={() => setMobileSidebarOpen(false)}
                    >
                      <X size={15} />
                    </button>
                  </div>

                  {/* Search box input widget */}
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Search size={14} />
                    </span>
                    <input 
                      type="text" 
                      placeholder="搜索大纲、子分类或知识点..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full text-xs pl-8.5 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:border-green-400 focus:outline-none transition-colors"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery("")}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-450 hover:text-slate-650 text-xs font-bold cursor-pointer"
                      >
                        清空
                      </button>
                    )}
                  </div>

                  <div className="text-[10px] text-slate-400 font-bold flex justify-between items-center">
                    <span>已勾选: {completedPointsCount} 项</span>
                    {searchQuery && <span className="text-green-600">筛选中</span>}
                  </div>
                </div>

                {/* NESTED TREE ELEMENT RENDERER */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[70vh] lg:max-h-[640px] text-xs">
                  
                  {Object.keys(groupedDirectory).length === 0 ? (
                    <div className="text-center py-12 text-slate-400 font-bold space-y-1">
                      <p>📭 没有符合筛选条件的知识点</p>
                      <p className="text-[10px] font-normal font-sans">请精简您的搜索关键词</p>
                    </div>
                  ) : (
                    Object.keys(groupedDirectory).map(catKey => {
                      const style = categoryStyles[catKey] || { bg: 'bg-gray-105 text-gray-800', border: 'border-b-4 border-gray-100', text: 'text-gray-800', accent: 'bg-gray-500', lightBg: 'bg-gray-50', icon: '📂', desc: '' };
                      const isCatExpanded = expandedCategories[catKey];
                      const subcategories = groupedDirectory[catKey];

                      return (
                        <div key={catKey} className="border border-slate-100 rounded-xl overflow-hidden shadow-2xs">
                          
                          {/* LEVEL 1: CATEGORY BUTTON */}
                          <button
                            onClick={() => setExpandedCategories(prev => ({ ...prev, [catKey]: !prev[catKey] }))}
                            className={`w-full flex items-center justify-between px-3 py-2.5 text-left font-bold cursor-pointer bg-slate-50/65 border-b border-slate-100 hover:bg-green-50/30 transition-colors ${style.text}`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-6 h-6 rounded bg-white flex items-center justify-center shadow-3xs">{style.icon}</span>
                              <span className="truncate text-slate-700">{catKey}</span>
                              <span className="text-[9px] bg-white border px-1.5 py-0.5 rounded-full opacity-85 font-normal">
                                {Object.values(subcategories).reduce((acc: number, pts: any) => acc + (pts as KnowledgePoint[]).length, 0)}点
                              </span>
                            </div>
                            <div className="shrink-0 ml-1">
                              {isCatExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </div>
                          </button>

                          {/* LEVEL 2 & 3 CONTAINER */}
                          <AnimatePresence initial={false}>
                            {isCatExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="bg-white overflow-hidden py-1 border-t border-slate-50"
                              >
                                {Object.keys(subcategories).map(subKey => {
                                  const subKeyUnique = `${catKey}_${subKey}`;
                                  const isSubExpanded = expandedSubcategories[subKeyUnique] || false;
                                  const pointsInSub = subcategories[subKey];

                                  return (
                                    <div key={subKey} className="px-1.5 py-0.5">
                                      
                                      {/* LEVEL 2: SUBCATEGORY RENDER BUTTON */}
                                      <button
                                        onClick={() => setExpandedSubcategories(prev => ({ ...prev, [subKeyUnique]: !prev[subKeyUnique] }))}
                                        className="w-full flex items-center justify-between px-2.5 py-1.5 text-left font-bold text-slate-600 bg-slate-50/80 hover:bg-green-50/50 rounded-lg transition-colors cursor-pointer text-[11px]"
                                      >
                                        <span className="truncate flex items-center gap-1">
                                          📁 {subKey}
                                        </span>
                                        <span className="flex items-center gap-1 shrink-0">
                                          <span className="text-[8px] bg-white border px-1 py-0.2 rounded font-normal text-slate-500">
                                            {pointsInSub.length}
                                          </span>
                                          {isSubExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                        </span>
                                      </button>

                                      {/* LEVEL 3: POINTS LIST */}
                                      {isSubExpanded && (
                                        <div className="pl-3.5 pr-1 py-1 space-y-1">
                                          {pointsInSub.map(pt => {
                                            const isSelected = selectedPoint.id === pt.id;
                                            const isChecked = checkedPoints[pt.id] || false;

                                            return (
                                              <div 
                                                key={pt.id}
                                                className={`
                                                  group flex items-center justify-between rounded-xl p-2 transition-all text-[11px] gap-2 border-b border-dashed border-slate-100 last:border-0
                                                  ${isSelected ? 'bg-green-50/80 border-l-4 border-green-500 font-bold' : 'hover:bg-slate-50'}
                                                `}
                                              >
                                                {/* Text detail section clicks to select point */}
                                                <div 
                                                  onClick={() => {
                                                    setSelectedPoint(pt);
                                                    setMobileSidebarOpen(false); // Close mobile full screen overlay menu
                                                  }}
                                                  className="flex-1 cursor-pointer min-w-0"
                                                >
                                                  <div className="flex items-center gap-1 flex-wrap mb-0.5">
                                                    {pt.grade && (
                                                      <span className="bg-red-50 text-red-700 text-[8px] px-1.5 py-0.2 font-extrabold rounded border border-red-100">
                                                        {pt.grade}
                                                      </span>
                                                    )}
                                                    {isChecked && (
                                                      <span className="text-green-600 text-[10px] leading-none shrink-0 font-bold">✓ 已学</span>
                                                    )}
                                                  </div>
                                                  <p className={`truncate text-slate-700 ${isSelected ? 'text-slate-950 font-bold text-[11.5px]' : 'group-hover:text-black'}`}>
                                                    {pt.name}
                                                  </p>
                                                </div>

                                                {/* Checkbox section toggles complete */}
                                                <button
                                                  onClick={() => togglePointChecked(pt.id, pt.name)}
                                                  className="text-slate-450 hover:text-green-650 transition-colors p-1 shrink-0 cursor-pointer"
                                                  title={isChecked ? "取消打卡" : "设为已提前预习"}
                                                >
                                                  {isChecked ? (
                                                    <CheckSquare size={16} className="text-green-500" />
                                                  ) : (
                                                    <Square size={16} />
                                                  )}
                                                </button>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}

                                    </div>
                                  );
                                })}
                              </motion.div>
                            )}
                          </AnimatePresence>

                        </div>
                      );
                    })
                  )}

                </div>

                {/* Sidemenu Action Bar */}
                <div className="p-3 bg-slate-50 border-t border-slate-100 flex gap-2">
                  <button
                    onClick={handleExportCSV}
                    className="flex-1 bg-purple-650 hover:bg-purple-700 font-bold py-2.5 px-3 text-[11px] text-white rounded-xl text-center flex items-center justify-center gap-1 border-b-4 border-purple-800 transition-transform active:scale-95 cursor-pointer"
                  >
                    <Download size={13} />
                    <span>导出未学课程表</span>
                  </button>
                  <button
                    onClick={() => {
                      setView("dashboard");
                    }}
                    className="bg-white hover:bg-slate-100 border-2 border-slate-200 font-bold p-2 text-slate-700 rounded-xl cursor-pointer"
                    title="返回主页"
                  >
                    <Home size={13} />
                  </button>
                </div>
              </div>
            </aside>

            {/* Mobile Sidebar overlay background backdrop */}
            {mobileSidebarOpen && (
              <div 
                className="fixed inset-0 bg-black/40 z-35 lg:hidden"
                onClick={() => setMobileSidebarOpen(false)}
              />
            )}

            {/* ----------------- INTERACTIVE CONTENT CONTAINER (IFRAME) ----------------- */}
            <div className="flex-1 flex flex-col gap-4">
              
              {/* CURRENT POINT METADATA TOP BAR */}
              <div className="bg-white border border-green-100 rounded-[2rem] p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-green-50 text-green-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-green-200/60">
                      📂 {selectedPoint.category} ➔ {selectedPoint.subcategory}
                    </span>
                    {selectedPoint.grade && (
                      <span className="bg-red-50 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded border border-red-150">
                        🎒 建议年级: {selectedPoint.grade}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-800 flex items-center gap-2">
                    <span>{selectedPoint.name}</span>
                    <span className="text-xs text-slate-400 font-normal">（点击右侧打卡即可实时同步学情）</span>
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Realtime Checkbox Toggle sync with detail database */}
                  <button
                    onClick={() => togglePointChecked(selectedPoint.id, selectedPoint.name)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border-b-4 transition-all cursor-pointer ${
                      checkedPoints[selectedPoint.id] 
                        ? 'bg-green-500 text-white border-green-700 ring-2 ring-green-200' 
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-300'
                    }`}
                  >
                    {checkedPoints[selectedPoint.id] ? (
                      <>
                        <CheckSquare size={14} />
                        <span>已完成预习打卡</span>
                      </>
                    ) : (
                      <>
                        <Square size={14} />
                        <span>未预习（点击打卡）</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      const iframe = document.getElementById("knowledge-iframe") as HTMLIFrameElement;
                      if (iframe) {
                        iframe.src = iframe.src; // Reload iframe
                      }
                    }}
                    title="刷新趣味黑板"
                    className="p-2 border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shrink-0 text-slate-550 cursor-pointer"
                  >
                    <RefreshCw size={14} className="animate-spin-slow" />
                  </button>
                </div>
              </div>

              {/* 🖥️ IFRAME ELEMENT */}
              <div className="bg-white border border-green-100 rounded-[2rem] overflow-hidden shadow-sm relative min-h-[500px] sm:min-h-[600px] flex-1 flex flex-col">
                <div className="bg-slate-50 px-5 py-3 border-b border-green-100 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
                    <span className="ml-1 select-none font-mono tracking-wide">AI 数感实验室黑板 V1.3</span>
                  </div>
                  {process.env.GEMINI_API_KEY && (
                    <div className="text-[10px] text-green-700 bg-green-50 border border-green-150 px-2 py-0.5 rounded-full font-bold">
                      🪄 AI 智能教案已就绪
                    </div>
                  )}
                </div>

                <iframe
                  id="knowledge-iframe"
                  src={`/knowledge/${encodeURIComponent(selectedPoint.name)}.html`}
                  className="w-full flex-1 border-none min-h-[500px] bg-[#F0F9F4]/20"
                  title={selectedPoint.name}
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Quick learning card directions */}
              <div className="bg-white rounded-[2rem] p-5 border border-green-150 text-xs text-slate-500 leading-relaxed space-y-1">
                <p className="font-bold flex items-center gap-1 text-slate-800">
                  <span>💡 探索提示（Iframe 黑板说明）：</span>
                </p>
                <p>
                  右侧载入的是该数学概念的<b>虚拟多感官黑板</b>。在这里，你可以阅读到<b>故事魔法堂</b>，利用<b>趣味实验室</b>（按正负加减观察色彩小球和水果），解答<b>智慧星测试题</b>。
                  完成全部练习后，请记得点击顶端的 <b>“未预习（点击打卡）”</b> 按钮进行盖章，你的总进度会自动增长，激励你不断向前！
                </p>
              </div>

            </div>

          </motion.div>
        )}

      </main>

      {/* 🎪 FOOTER LICENSE */}
      <footer className="bg-white border-t border-gray-100 py-6 mt-12 text-center text-xs text-gray-400 space-y-2">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 小学生数学知识点提前学. 全书 240+ 核心思维要点已对齐.</p>
          <div className="flex items-center gap-4">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-bold">
              单屏交互 · 进度微持久化 · 智能教法缓存
            </span>
            <button 
              onClick={handleResetProgress}
              className="text-gray-400 hover:text-red-500 hover:underline cursor-pointer"
            >
              清空学情记录
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
