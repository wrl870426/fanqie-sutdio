import React, { useState, useEffect, FormEvent } from "react";
import { 
  Users, BookOpen, TrendingUp, DollarSign, Plus, Trash2, 
  Settings, PenTool, Calendar, List, Sparkles, Download, 
  RefreshCw, AlertCircle, CheckCircle2, Copy, ExternalLink,
  ChevronRight, ArrowRight, Eye, Edit3, Send, Check, Cloud, HardDrive
} from "lucide-react";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Legend 
} from "recharts";
import { Account, Book, ChapterDraft, PublishLog, DailyStats } from "./types";

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<"data" | "accounts" | "studio" | "schedule" | "logs" | "guide" | "backup">("data");
  
  // Google Drive and Backup States
  const [gdriveToken, setGdriveToken] = useState("");
  const [gdriveStatus, setGdriveStatus] = useState<"idle" | "backing_up" | "success" | "error">("idle");
  const [gdriveResultMessage, setGdriveResultMessage] = useState("");
  
  // App States
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [drafts, setDrafts] = useState<ChapterDraft[]>([]);
  const [logs, setLogs] = useState<PublishLog[]>([]);
  const [dailyStats, setDailyStats] = useState<Record<string, DailyStats[]>>({});
  
  // Loading indicators
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [refreshed, setRefreshed] = useState(false);

  // Forms and Modals
  const [selectedAnalyticsAccount, setSelectedAnalyticsAccount] = useState<string>("all");
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [newAccountName, setNewAccountName] = useState("");
  const [newAccountCookie, setNewAccountCookie] = useState("");
  
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [newBookAccountId, setNewBookAccountId] = useState("");
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookGenre, setNewBookGenre] = useState("重生复仇爽文");

  // AI Story Studio state
  const [generatorGenre, setGeneratorGenre] = useState("重生复仇爽文");
  const [generatorStage, setGeneratorStage] = useState<"outline" | "chapter">("outline");
  const [generatorPrompt, setGeneratorPrompt] = useState("");
  const [generatorChapterTitle, setGeneratorChapterTitle] = useState("第一章 重生之超级倍返神豪");
  const [generatorChapterNum, setGeneratorChapterNum] = useState(1);
  const [generatorLength, setGeneratorLength] = useState(2000);
  const [generatorTone, setGeneratorTone] = useState("节奏极快，黄金三章套路，下钩子，装逼打脸爽感密集");
  const [generatedResult, setGeneratedResult] = useState("");
  const [copiedText, setCopiedText] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState<"idle" | "generating" | "success" | "error">("idle");
  const [geminiError, setGeminiError] = useState("");

  // Quick State for story target selection in Studio
  const [saveTargetBookId, setSaveTargetBookId] = useState("");

  // Draft Creation Form inside Draft Tab
  const [selectedBookForDraft, setSelectedBookForDraft] = useState("");
  const [customDraftTitle, setCustomDraftTitle] = useState("");
  const [customDraftContent, setCustomDraftContent] = useState("");
  const [customDraftScheduledTime, setCustomDraftScheduledTime] = useState("");

  // Fanqie short-story compliance diagnostics state
  const [complianceResult, setComplianceResult] = useState<any>(null);
  const [complianceCheckTarget, setComplianceCheckTarget] = useState<"studio" | "draft" | null>(null);
  const [showCompliancePanel, setShowCompliancePanel] = useState(false);

  // Pure Client-side Auditing Logic for Fanqie Short Story rules
  const runFanqieComplianceCheck = (text: string, target: "studio" | "draft") => {
    if (!text || !text.trim()) {
      setComplianceResult(null);
      setComplianceCheckTarget(null);
      setShowCompliancePanel(false);
      return;
    }
    const cleanText = text.trim();
    const len = cleanText.length;
    
    // 1. Word Count rating
    let wordCountRating = "未知";
    let wordCountScoreMsg = "";
    let wordCountStatus: "success" | "warning" | "error" = "success";
    if (len < 1000) {
      wordCountRating = "严重偏低";
      wordCountStatus = "error";
      wordCountScoreMsg = "单章低于1000字，番茄平台不予计算核心完读率，极难获得推荐。建议单章选择1500w-3000w 黄金字数。";
    } else if (len < 1500) {
      wordCountRating = "勉强及格";
      wordCountStatus = "warning";
      wordCountScoreMsg = "字数稍微偏少，对短故事来说可能承载的内容剧情不够饱满，建议扩充到 1500-3000字 的阶段最佳。";
    } else if (len >= 1500 && len <= 3500) {
      wordCountRating = "黄金字数";
      wordCountStatus = "success";
      wordCountScoreMsg = "字数绝佳！1500 - 3000字是番茄短故事的黄金单章区间，极简且契合碎片化翻页。";
    } else {
      wordCountRating = "字数过长";
      wordCountStatus = "warning";
      wordCountScoreMsg = "单章字数超过3500字。短故事建议拆为较多的小章节发布，这样能成倍提高平台的完本翻页率。";
    }

    // 2. Hook score (Opening 350 words check)
    const first300 = cleanText.substring(0, 350);
    const hookKeywords = [
      { pattern: /我|重生|离婚|系统|断绝关系|彩礼|癌症|病危|车祸|极品|反悔|警告|死|遗产/i, desc: "首段高概念冲突导入" },
      { pattern: /结婚|前妻|前夫|老婆|老公|老公外面有人/i, desc: "都市情感婚恋矛盾" },
      { pattern: /规则|生存|怪谈|诡异|提示|规则一/i, desc: "怪谈脑洞核心引子" },
      { pattern: /百万|退婚|首富|资产|黑卡|退款|返利/i, desc: "神豪逆袭快速亮资" }
    ];
    let matchedHooks = hookKeywords.filter(h => h.pattern.test(first300)).map(h => h.desc);
    let hookScore = 40; // Base score
    if (matchedHooks.length > 0) {
      hookScore += matchedHooks.length * 15;
    }
    if (len > 0 && (first300.startsWith("我") || first300.includes("“"))) {
      hookScore += 10; // First-person immersive or direct dialogue start
    }
    hookScore = Math.min(100, hookScore);

    // 3. Cliffhanger ending check (Last 150 words check)
    const last150 = cleanText.substring(Math.max(0, len - 150));
    const cliffhangerKeywords = [
      { pattern: /\?|？/g, desc: "问号悬念拦截" },
      { pattern: /！|!/g, desc: "感叹号情绪爆发" },
      { pattern: /……|…/g, desc: "省略号意犹未尽" },
      { pattern: /竟然|由于|这时|只见|谁知|恰在此时|然而|刹那|门开了|愣住/g, desc: "转折钩子词汇" }
    ];
    let matchedCliffhangers = cliffhangerKeywords.filter(c => c.pattern.test(last150)).map(c => c.desc);
    let blockCliffhangerStatus: "success" | "warning" = matchedCliffhangers.length >= 1 ? "success" : "warning";

    // 4. Sensitive words match
    const foundSensitive: any[] = [];
    const lexicon = [
      { term: "傻逼", pattern: /傻逼|煞笔|sb/gi, category: "粗俗辱骂", suggest: "跳梁小丑" },
      { term: "王八蛋", pattern: /王八蛋|忘八端/gi, category: "粗俗辱骂", suggest: "势利小人" },
      { term: "贱货", pattern: /贱货|贱人/gi, category: "辱骂仇恨", suggest: "心机深沉的人" },
      { term: "死全家", pattern: /死全家|杀全家/gi, category: "极端暴力", suggest: "付出深刻代价" },
      { term: "做爱", pattern: /做爱|野合|肉欲/gi, category: "低俗擦边", suggest: "浓情蜜意" },
      { term: "血肉模糊", pattern: /血肉模糊|脑浆/gi, category: "恐怖血腥", suggest: "惨不忍睹" },
      { term: "贪官", pattern: /贪官/gi, category: "敏感角色", suggest: "涉事违规人员" },
      { term: "邪教", pattern: /邪教|暴动/gi, category: "监管红线", suggest: "不法群体" },
      { term: "开房", pattern: /开房|开春风/gi, category: "低俗暗示", suggest: "下榻私密房间" }
    ];

    lexicon.forEach((lex, idx) => {
      const matches = cleanText.match(lex.pattern);
      if (matches) {
        foundSensitive.push({
          id: `sens_${idx}_${Date.now()}`,
          word: lex.term,
          category: lex.category,
          suggestion: lex.suggest,
          foundCount: matches.length
        });
      }
    });

    setComplianceResult({
      wordCount: len,
      wordCountStatus,
      wordCountRating,
      wordCountScoreMsg,
      hookScore,
      matchedHooks,
      blockCliffhangerStatus,
      matchedCliffhangers,
      foundSensitive
    });
    setComplianceCheckTarget(target);
    setShowCompliancePanel(true);
  };

  const autoSanitizeText = (target: "studio" | "draft") => {
    let currentText = target === "studio" ? generatedResult : customDraftContent;
    if (!currentText) return;

    const lexicon = [
      { pattern: /傻逼|煞笔|sb/gi, replaceWith: "跳梁小丑" },
      { pattern: /王八蛋|忘八端/gi, replaceWith: "势利小人" },
      { pattern: /贱货|贱人/gi, replaceWith: "心机小人" },
      { pattern: /死全家|杀全家/gi, replaceWith: "付出代价" },
      { pattern: /做爱|野合|肉欲/gi, replaceWith: "依偎" },
      { pattern: /血肉模糊|脑浆/gi, replaceWith: "惨不忍睹" },
      { pattern: /贪官/gi, replaceWith: "违规责任人员" },
      { pattern: /邪教|暴动/gi, replaceWith: "不法倾向" },
      { pattern: /开房|开春风/gi, replaceWith: "私密会面" }
    ];

    let sanitized = currentText;
    lexicon.forEach(lex => {
      sanitized = sanitized.replace(lex.pattern, lex.replaceWith);
    });

    if (target === "studio") {
      setGeneratedResult(sanitized);
    } else {
      setCustomDraftContent(sanitized);
    }

    // Re-run
    runFanqieComplianceCheck(sanitized, target);
  };

  // Fetch all DB state upon loading
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/data");
      const data = await res.json();
      setAccounts(data.accounts || []);
      setBooks(data.books || []);
      setDrafts(data.drafts || []);
      setLogs(data.logs || []);
      setDailyStats(data.dailyStats || {});
      
      // Auto-populate default ids for forms
      if (data.accounts.length > 0) {
        setNewBookAccountId(data.accounts[0].id);
      }
      if (data.books.length > 0) {
        setSaveTargetBookId(data.books[0].id);
        setSelectedBookForDraft(data.books[0].id);
      }
    } catch (e) {
      console.error("未能连接后端 API 并获取数据", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Parse Google OAuth2 hashtag token dynamically
    if (window.location.hash) {
      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash);
      const token = params.get("access_token");
      if (token) {
        if (window.opener) {
          // Send token back to parent and close the popup automatically
          window.opener.postMessage({ type: "GDRIVE_OAUTH_TOKEN", token }, "*");
          window.close();
        } else {
          setGdriveToken(token);
          setActiveTab("backup");
          window.history.replaceState(null, "", window.location.pathname);
        }
      }
    }

    // Capture OAuth message event safely
    const handleGoogleOAuthMessage = (event: MessageEvent) => {
      if (event.data?.type === "GDRIVE_OAUTH_TOKEN" && event.data.token) {
        setGdriveToken(event.data.token);
        setActiveTab("backup");
      }
    };

    window.addEventListener("message", handleGoogleOAuthMessage);
    return () => {
      window.removeEventListener("message", handleGoogleOAuthMessage);
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshed(true);
    await fetchData();
    setTimeout(() => {
      setRefreshed(false);
    }, 1000);
  };

  // 1. Account Actions
  const handleAddAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAccountName.trim()) return;

    try {
      setActionLoading(true);
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newAccountName, cookie: newAccountCookie })
      });
      if (res.ok) {
        await fetchData();
        setShowAddAccountModal(false);
        setNewAccountName("");
        setNewAccountCookie("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!confirm("确定要删除该番茄小说账号吗？这会清除该账号下的所有书籍和大纲数据。")) return;
    try {
      const res = await fetch(`/api/accounts/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 2. Book Actions
  const handleAddBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!newBookTitle.trim()) return;

    try {
      setActionLoading(true);
      const res = await fetch("/api/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: newBookAccountId,
          title: newBookTitle,
          genre: newBookGenre
        })
      });
      if (res.ok) {
        await fetchData();
        setShowAddBookModal(false);
        setNewBookTitle("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // 3. Draft Actions
  const handleCreateDraft = async (e: FormEvent) => {
    e.preventDefault();
    if (!customDraftTitle.trim() || !customDraftContent.trim()) return;

    try {
      setActionLoading(true);
      const selectedBook = books.find(b => b.id === selectedBookForDraft);
      const res = await fetch("/api/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: selectedBookForDraft,
          accountId: selectedBook?.accountId || "",
          title: customDraftTitle,
          content: customDraftContent,
          scheduledTime: customDraftScheduledTime || null,
          status: customDraftScheduledTime ? "queued" : "draft"
        })
      });
      if (res.ok) {
        await fetchData();
        setCustomDraftTitle("");
        setCustomDraftContent("");
        setCustomDraftScheduledTime("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateDraftStatus = async (id: string, updates: Partial<ChapterDraft>) => {
    try {
      const res = await fetch(`/api/drafts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteDraft = async (id: string) => {
    if (!confirm("确定要删除该草稿章节吗？")) return;
    try {
      const res = await fetch(`/api/drafts/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 4. Trigger AI Gemini Generator
  const generateStory = async () => {
    if (!generatorPrompt.trim()) return;
    setGeminiStatus("generating");
    setGeminiError("");
    setGeneratedResult("");

    try {
      const response = await fetch("/api/stories/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          genre: generatorGenre,
          prompt: generatorPrompt,
          stage: generatorStage,
          parameters: {
            chapterTitle: generatorChapterTitle,
            chapterNum: generatorChapterNum,
            length: generatorLength,
            tone: generatorTone
          }
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "生成遭遇错误，请稍后再试。");
      }
      setGeneratedResult(data.text);
      setGeminiStatus("success");
    } catch (err: any) {
      console.error(err);
      setGeminiStatus("error");
      setGeminiError(err.message || "请求服务器处理故事发生致命故障。");
    }
  };

  // Save generated text to drafts
  const handleSaveGeneratedDraft = async () => {
    if (!generatedResult.trim()) return;
    const targetBook = books.find(b => b.id === saveTargetBookId);
    
    try {
      setActionLoading(true);
      const title = generatorStage === "outline" ? `《${generatorPrompt.substring(0, 8)}》爆款短篇故事大纲策划` : generatorChapterTitle;
      
      const res = await fetch("/api/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: saveTargetBookId,
          accountId: targetBook?.accountId || "",
          title: title,
          content: generatedResult,
          status: "draft"
        })
      });
      if (res.ok) {
        await fetchData();
        alert("章节成功保存进入【发布排期与草稿箱】！");
        setActiveTab("schedule");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // 5. Simulate Playwright Auto-publishing on Linux VM
  const triggerPublishSimulation = async (draftId: string) => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/publish/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId })
      });
      if (res.ok) {
        await fetchData();
        // Trigger alert
        alert("🎉 模拟云端自动化推送成功！已切换相应账号 Cookie 并通过 Playwright 渠道上传番茄作家后台，查看最新一笔日志！");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // Copy code script helper
  const copyScriptText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  // Handle downloading the playwight typescript script
  const handleDownloadScript = () => {
    window.open("/api/export-script", "_blank");
  };

  // Chart computations
  const getAggregatedData = () => {
    // Collect all unique dates
    const allDates = ["06-10", "06-11", "06-12", "06-13", "06-14"];
    
    if (selectedAnalyticsAccount !== "all") {
      return dailyStats[selectedAnalyticsAccount] || [];
    }

    // Sum data for all accounts per date
    return allDates.map(date => {
      let reads = 0;
      let income = 0;
      let publishedCount = 0;
      Object.keys(dailyStats).forEach(accId => {
        const stat = dailyStats[accId]?.find(s => s.date === date);
        if (stat) {
          reads += stat.reads;
          income += stat.income;
          publishedCount += stat.publishedCount;
        }
      });
      return { date, reads, income, publishedCount };
    });
  };

  const chartData = getAggregatedData();
  
  // Aggregate statistics for header cards
  const totalYesterdayReads = accounts.reduce((acc, current) => acc + current.yesterdayReads, 0);
  const totalYesterdayIncome = accounts.reduce((acc, current) => acc + current.yesterdayIncome, 0);
  const totalAccumulatedIncome = accounts.reduce((acc, current) => acc + current.totalIncome, 0);

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-gray-900 font-sans flex flex-col antialiased">
      {/* Top Banner / Navigation Desk Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Logo area */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center text-white shadow-md">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-gray-900">番茄短故事自动发布控台</h1>
                <p className="text-xs text-gray-500 font-mono">Linux Cloud Edition • Multi-Agent Control</p>
              </div>
            </div>

            {/* Global Actions */}
            <div className="flex items-center space-x-3">
              <button 
                onClick={handleRefresh}
                className={`p-2 rounded-lg bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-colors flex items-center space-x-1 text-sm font-medium text-gray-600 ${refreshed ? "text-green-600" : ""}`}
              >
                <RefreshCw className={`w-4 h-4 ${refreshed ? "animate-spin" : ""}`} />
                <span>{refreshed ? "已刷新" : "同步云电脑"}</span>
              </button>

              <button 
                onClick={handleDownloadScript}
                id="btn-download-script-top"
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center space-x-2 text-sm font-semibold shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>导出 Linux 自动脚本</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Real-time Status Card Grid */}
        <section id="status-card-grid" className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center space-x-4 shadow-xs">
            <div className="p-3 bg-red-50 text-red-600 rounded-lg">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">番茄托管账号</p>
              <h3 className="text-2xl font-bold font-mono text-gray-900">{accounts.length} <span className="text-xs text-green-600 font-normal">运行中</span></h3>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center space-x-4 shadow-xs">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">短故事书籍总数</p>
              <h3 className="text-2xl font-bold font-mono text-gray-900">{books.length} <span className="text-xs text-gray-500 font-normal">本</span></h3>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center space-x-4 shadow-xs">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">昨日全流阅读量</p>
              <h3 className="text-2xl font-bold font-mono text-gray-900">{(totalYesterdayReads / 10000).toFixed(2)}万 <span className="text-xs text-gray-500 font-normal">次</span></h3>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center space-x-4 shadow-xs">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">昨日总收益 (RMB)</p>
              <h3 className="text-2xl font-bold font-mono text-orange-600">¥{totalYesterdayIncome.toFixed(2)}</h3>
            </div>
          </div>
        </section>

        {/* Tab Selection Row */}
        <nav className="flex space-x-1 bg-gray-100 p-1.5 rounded-xl self-start border border-gray-200 w-full overflow-x-auto">
          <button
            onClick={() => setActiveTab("data")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === "data" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            <TrendingUp className="w-4 h-4 text-red-500" />
            <span>智能收益大盘</span>
          </button>
          
          <button
            onClick={() => setActiveTab("accounts")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === "accounts" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            <Users className="w-4 h-4 text-orange-500" />
            <span>番茄账号管理 ({accounts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("studio")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === "studio" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            <Sparkles className="w-4 h-4 text-purple-500" />
            <span>AI 故事工坊 ✦</span>
          </button>

          <button
            onClick={() => setActiveTab("schedule")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === "schedule" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            <Calendar className="w-4 h-4 text-teal-500" />
            <span>排期草稿箱 ({drafts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("logs")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === "logs" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            <List className="w-4 h-4 text-blue-500" />
            <span>云客户端执勤日志</span>
          </button>

          <button
            onClick={() => setActiveTab("guide")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === "guide" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            <Settings className="w-4 h-4 text-gray-500" />
            <span>Linux 部署指南</span>
          </button>

          <button
            onClick={() => setActiveTab("backup")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === "backup" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
          >
            <Cloud className="w-4 h-4 text-sky-500 animate-pulse" />
            <span>数据备份与云端盘 ☁️</span>
          </button>
        </nav>

        {/* Tab Contents */}
        {loading ? (
          <div className="bg-white rounded-xl border border-gray-200 p-20 flex flex-col items-center justify-center min-h-[400px]">
            <RefreshCw className="w-8 h-8 text-red-600 animate-spin mb-3" />
            <p className="text-sm font-medium text-gray-500">正在载入番茄自动控台云端数据库...</p>
          </div>
        ) : (
          <>
            {/* TAB 1: DATA CENTRE */}
            {activeTab === "data" && (
              <div className="flex flex-col gap-6">
                {/* Selector Header Bar */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-gray-200">
                  <div>
                    <h2 className="text-md font-bold text-gray-900">各账号收益与流量联动走势</h2>
                    <p className="text-xs text-gray-500">同步番茄作家助手每日凌晨 4 点账单接口数据</p>
                  </div>
                  <div className="flex items-center space-x-3 w-full sm:w-auto">
                    <label className="text-xs font-semibold text-gray-500 whitespace-nowrap">筛选视角/切换账号:</label>
                    <select
                      value={selectedAnalyticsAccount}
                      onChange={(e) => setSelectedAnalyticsAccount(e.target.value)}
                      className="text-xs font-medium border border-gray-300 rounded-lg bg-gray-50 px-3 py-1.5 text-gray-800"
                    >
                      <option value="all">聚合查看 (全部账号和书籍)</option>
                      {accounts.map(acc => (
                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Performance Chart Component */}
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs flex flex-col gap-5">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                    <h3 className="text-sm font-bold text-gray-800">历史流量/分账趋势（最近5日数据）</h3>
                    <div className="flex items-center space-x-4 text-xs">
                      <span className="flex items-center text-gray-500">
                        <span className="w-3 h-3 bg-red-500 rounded-full mr-1.5 inline-block"></span>
                        阅读量
                      </span>
                      <span className="flex items-center text-gray-500">
                        <span className="w-3 h-3 bg-indigo-500 rounded-full mr-1.5 inline-block"></span>
                        收益 (RMB)
                      </span>
                    </div>
                  </div>
                  
                  <div className="h-72 w-full mt-2 font-mono text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="date" tickLine={false} axisLine={false} />
                        <YAxis yAxisId="left" orientation="left" tickLine={false} axisLine={false} />
                        <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} />
                        <Tooltip />
                        <Legend />
                        <Line 
                          yAxisId="left" 
                          type="monotone" 
                          dataKey="reads" 
                          name="阅读流量" 
                          stroke="#EF4444" 
                          strokeWidth={2.5} 
                          activeDot={{ r: 8 }} 
                        />
                        <Line 
                          yAxisId="right" 
                          type="monotone" 
                          dataKey="income" 
                          name="创作收入(元)" 
                          stroke="#6366F1" 
                          strokeWidth={2.5} 
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Sub-table: Active Books list with accounts */}
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs">
                  <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                    <div>
                      <h3 className="text-sm font-bold text-gray-800">当前在写连载书籍与数据监控 ({books.length} 本)</h3>
                      <p className="text-xs text-gray-500">所有绑定账户下在连载或处于存稿期的番茄小说主体</p>
                    </div>
                    <button 
                      onClick={() => setShowAddBookModal(true)}
                      className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 rounded-lg border border-gray-200 flex items-center space-x-1.5 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>创建新书名</span>
                    </button>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-left">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">短故事书名</th>
                          <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">所属托管账号</th>
                          <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">故事题材</th>
                          <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">状态</th>
                          <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">已更字数</th>
                          <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">已更章节</th>
                          <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider align-right">历史总流量</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-100 text-xs">
                        {books.map(book => {
                          const ownerAccount = accounts.find(a => a.id === book.accountId);
                          return (
                            <tr key={book.id} className="hover:bg-gray-50/70 transition-colors">
                              <td className="px-6 py-4 font-bold text-gray-900">《{book.title}》</td>
                              <td className="px-6 py-4 text-gray-600 font-medium">{ownerAccount ? ownerAccount.name : "未知账户"}</td>
                              <td className="px-6 py-4">
                                <span className="px-2 py-0.5 bg-red-50 text-red-600 rounded text-[10px] font-bold">{book.genre}</span>
                              </td>
                              <td className="px-6 py-4">
                                {book.status === "serializing" && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-green-50 text-green-700">连载中</span>
                                )}
                                {book.status === "completed" && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700">已完结</span>
                                )}
                                {book.status === "draft" && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-600">草稿存备</span>
                                )}
                              </td>
                              <td className="px-6 py-4 font-mono">{(book.wordCount / 10000).toFixed(1)}万字</td>
                              <td className="px-6 py-4 font-mono">{book.chaptersCount} 章</td>
                              <td className="px-6 py-4 font-bold font-mono text-emerald-600">{(book.reads).toLocaleString()}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: ACCOUNTS DESK */}
            {activeTab === "accounts" && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-gray-200">
                  <div>
                    <h2 className="text-md font-bold text-gray-900">番茄网文号与 Cookie 配置</h2>
                    <p className="text-xs text-gray-500">用于 Playwright 浏览器自动化。在此保存并配置各账号的 Cookie 会话凭证。</p>
                  </div>
                  <button 
                    onClick={() => setShowAddAccountModal(true)}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center space-x-1.5 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>绑定新番茄账号</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-5">
                  {accounts.map(acc => {
                    const accBooks = books.filter(b => b.accountId === acc.id);
                    return (
                      <div key={acc.id} className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden flex flex-col md:flex-row">
                        {/* Profile Info block */}
                        <div className="p-6 border-b md:border-b-0 md:border-r border-gray-100 md:w-1/3 flex flex-col justify-between bg-gray-50/50">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-gradient-to-tr from-amber-500 to-red-500 text-white rounded-lg flex items-center justify-center font-bold text-sm shadow-sm font-mono">
                                {acc.name.substring(0, 2)}
                              </div>
                              <div>
                                <h3 className="text-xs font-bold text-gray-900">{acc.name}</h3>
                                <div className="flex items-center space-x-1 bg-green-50 text-green-700 px-1.5 py-0.5 rounded text-[10px] mt-1 self-start font-semibold border border-green-100">
                                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block animate-pulse"></span>
                                  <span>{acc.status === "active" ? "密匙有效" : "失效/待配置"}</span>
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteAccount(acc.id)}
                              className="p-1.5 text-gray-400 hover:text-red-600 transition"
                              title="删除此账号"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-gray-100 text-xs font-mono">
                            <div>
                              <p className="text-[10px] text-gray-400 font-semibold uppercase">书籍数量</p>
                              <p className="text-sm font-bold text-gray-800">{accBooks.length} 本</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-400 font-semibold uppercase">昨日收益</p>
                              <p className="text-sm font-bold text-orange-600">¥{acc.yesterdayIncome.toFixed(1)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-400 font-semibold uppercase">总计分账</p>
                              <p className="text-sm font-bold text-gray-800">¥{acc.totalIncome.toFixed(1)}</p>
                            </div>
                          </div>

                          <span className="text-[10px] text-gray-400 block mt-4 font-mono">云段上次心跳时间: {acc.lastSync}</span>
                        </div>

                        {/* Secret and integration block */}
                        <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                          <div className="flex flex-col gap-2">
                            <label className="text-xs font-bold text-gray-700 flex items-center space-x-1">
                              <span>自动化所持 Session Cookie</span>
                              <span className="text-[10px] font-normal text-gray-400">(供 Linux 客户端发布时临时注入持有会话)</span>
                            </label>
                            <textarea
                              value={acc.cookie}
                              onChange={(e) => {
                                const val = e.target.value;
                                setAccounts(prev => prev.map(a => a.id === acc.id ? { ...a, cookie: val, status: val ? 'active' : 'pending' } : a));
                              }}
                              onBlur={async () => {
                                await fetch(`/api/accounts/${acc.id}`, {
                                  method: "PUT",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ cookie: acc.cookie, status: acc.cookie ? "active" : "pending" })
                                });
                              }}
                              className="text-xs font-mono font-medium text-gray-600 bg-gray-50/50 hover:bg-gray-50 focus:bg-white border border-gray-200 focus:border-red-500 rounded-lg p-2.5 outline-none transition w-full h-24 resize-none"
                              placeholder="例如: session_id=fq_user_session_... 在番茄作家助手(cc.fanqie.novel.com)登录后，使用 F12 复制 Cookie 填入此处即可。"
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
                            <div className="flex items-center space-x-1 text-xs text-gray-500">
                              <AlertCircle className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                              <span>修改本区 Cookie 离开编辑框后，将直接自动同步保存。</span>
                            </div>

                            <div className="flex items-center space-x-1.5">
                              <a 
                                href="https://cc.fanqie.novel.com" 
                                target="_blank" 
                                rel="noreferrer"
                                className="px-3 py-1.5 bg-gray-50 border border-gray-200 hover:bg-gray-100 text-xs font-bold text-gray-700 rounded-lg flex items-center space-x-1.5 transition"
                              >
                                <span>前往番茄助手</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {accounts.length === 0 && (
                    <div className="bg-white border border-dashed border-gray-300 p-12 text-center rounded-xl">
                      <Users className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-500">尚未绑定任何番茄账号凭证，快点击右上角绑定第一个号吧！</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: AI STORY STUDIO GENERATOR */}
            {activeTab === "studio" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Generation control panel (Col 5) */}
                <div className="lg:col-span-4 bg-white p-5 rounded-xl border border-gray-200 flex flex-col gap-5 shadow-xs">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900 flex items-center space-x-1.5">
                      <Sparkles className="w-4 h-4 text-purple-600" />
                      <span>爆款故事 AI 写作引擎</span>
                    </h2>
                    <p className="text-xs text-gray-500">基于 Gemini-3.5-flash 大模型直接创作最佳起承转合</p>
                  </div>

                  <div className="flex flex-col gap-4 text-xs font-medium">
                    {/* Select book target */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-gray-700 font-bold">保存到小说书籍</label>
                      <select
                        value={saveTargetBookId}
                        onChange={(e) => setSaveTargetBookId(e.target.value)}
                        className="border border-gray-300 bg-gray-50/50 rounded-lg px-3 py-2 text-xs"
                      >
                        {books.map(b => (
                          <option key={b.id} value={b.id}>《{b.title}》({b.genre})</option>
                        ))}
                      </select>
                    </div>

                    {/* Genre Selection */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-gray-700 font-bold">题材选项</label>
                      <div className="grid grid-cols-3 gap-2">
                        {["知乎故事流", "极品家庭虐渣", "诡异规则怪谈", "重生复仇爽文", "中式民俗悬疑", "神豪系统反利"].map(g => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGeneratorGenre(g)}
                            className={`py-1.5 rounded-lg border text-center text-[11px] font-semibold transition ${generatorGenre === g ? "bg-red-50 text-red-600 border-red-500" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Select stage */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-gray-700 font-bold">写作阶段</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setGeneratorStage("outline")}
                          className={`py-2 rounded-lg border text-center font-bold transition ${generatorStage === "outline" ? "bg-purple-50 text-purple-600 border-purple-400" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                        >
                          策划爆款大纲
                        </button>
                        <button
                          type="button"
                          onClick={() => setGeneratorStage("chapter")}
                          className={`py-2 rounded-lg border text-center font-bold transition ${generatorStage === "chapter" ? "bg-purple-50 text-purple-600 border-purple-400" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                        >
                          撰写正文章节
                        </button>
                      </div>
                    </div>

                    {/* Stage Dependent parameters */}
                    {generatorStage === "chapter" && (
                      <div className="flex flex-col gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex flex-col gap-1">
                          <label className="text-gray-600 text-[10px] font-bold">章节名称</label>
                          <input
                            type="text"
                            value={generatorChapterTitle}
                            onChange={(e) => setGeneratorChapterTitle(e.target.value)}
                            className="bg-white border border-gray-300 rounded px-2 py-1 text-xs outline-none focus:border-purple-500"
                            placeholder="如：第十章 震惊四座"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <label className="text-gray-600 text-[10px] font-bold">章节序号</label>
                            <input
                              type="number"
                              value={generatorChapterNum}
                              onChange={(e) => setGeneratorChapterNum(Number(e.target.value))}
                              className="bg-white border border-gray-300 rounded px-2 py-1 text-xs outline-none"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-gray-600 text-[10px] font-bold">期望字数</label>
                            <select
                              value={generatorLength}
                              onChange={(e) => setGeneratorLength(Number(e.target.value))}
                              className="bg-white border border-gray-300 rounded px-2 py-1 text-[11px] outline-none"
                            >
                              <option value="1000">1000字左右</option>
                              <option value="2000">2000字左右 (推荐)</option>
                              <option value="3000">3000字左右</option>
                            </select>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-gray-600 text-[10px] font-bold">行文风格与人设</label>
                          <textarea
                            value={generatorTone}
                            onChange={(e) => setGeneratorTone(e.target.value)}
                            className="bg-white border border-gray-300 rounded px-2 py-1 text-xs outline-none h-14 resize-none focus:border-purple-500"
                            placeholder="如：半装逼半打脸，极其拉仇恨，结尾留扣人心弦的钩子"
                          />
                        </div>
                      </div>
                    )}

                    {/* Primary Conflict Prompt Input */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-gray-700 font-bold">
                        {generatorStage === "outline" ? "故事梗概/流派灵感 (Prompt)" : "本章大纲剧情/关键冲突描写"}
                      </label>
                      <textarea
                        value={generatorPrompt}
                        onChange={(e) => setGeneratorPrompt(e.target.value)}
                        className="border border-gray-300 rounded-lg bg-gray-50/50 hover:bg-gray-50 focus:bg-white outline-none focus:border-purple-500 p-2.5 h-36 resize-none transition text-xs font-mono"
                        placeholder={generatorStage === "outline" 
                          ? "例: 一个三十岁的社畜突然获得了每日黑科技返利系统，他买的第一样东西是不知名的纳米芯片，决定开局怒解职给嚣张经理上一课..." 
                          : "例: 主角陈飞拿出至尊龙卡，买下整间奢侈品店。反派林傲天和势力女销售当场下跪。此时林傲天的大哥打电话过来，陈飞接了电话并说了一句话..."}
                      />
                    </div>

                    <button
                      type="button"
                      disabled={!generatorPrompt.trim() || geminiStatus === "generating"}
                      onClick={generateStory}
                      className="mt-2 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white font-bold rounded-lg transition text-xs shadow-sm flex items-center justify-center space-x-2"
                    >
                      {geminiStatus === "generating" ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Gemini 3.5 正在极速大笔挥毫中...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>一键智能生成爆款网文</span>
                        </>
                      )}
                    </button>
                    {!process.env.GEMINI_API_KEY && (
                      <p className="text-[10px] text-red-500 flex items-center mt-1">
                        <AlertCircle className="w-3 h-3 mr-1 shrink-0" />
                        <span>检测到服务器未配置 GEMINI_API_KEY。请先前往 Settings 设置。</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Rich Outcome result (Col 8) with nested diagnostics panel */}
                <div className="lg:col-span-8 flex flex-col gap-4">
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col min-h-[500px] shadow-xs">
                    <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                      <div className="flex items-center space-x-2">
                        <div className="w-2.5 h-2.5 bg-purple-600 rounded-full animate-ping"></div>
                        <span className="text-xs font-bold text-gray-800">创作沙盒输出区域</span>
                      </div>

                      {generatedResult && (
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => copyScriptText(generatedResult)}
                            className="px-2.5 py-1 bg-white hover:bg-gray-100 border border-gray-200 text-xs font-semibold rounded text-gray-600 flex items-center space-x-1 transition cursor-pointer"
                          >
                            {copiedText ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedText ? "已复制" : "复制"}</span>
                          </button>

                          <button
                            onClick={() => runFanqieComplianceCheck(generatedResult, "studio")}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded text-xs font-bold transition flex items-center space-x-1 shadow-sm cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                            <span>爆款合规检测</span>
                          </button>

                          <button
                            onClick={handleSaveGeneratedDraft}
                            className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded flex items-center space-x-1 transition cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5 shrink-0" />
                            <span>存入待发草稿箱</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 p-6 overflow-y-auto max-h-[550px] font-mono text-xs text-gray-800 leading-relaxed space-y-4">
                      {geminiStatus === "idle" && (
                        <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 py-20">
                          <PenTool className="w-12 h-12 mb-3 stroke-1" />
                          <h3 className="text-sm font-bold text-gray-500">故事生成器目前空闲</h3>
                          <p className="max-w-xs text-[11px] mt-1 text-gray-400">请于左侧配置好预设并点按生成。生成的正文或大纲会带自动排版呈现于此处。</p>
                        </div>
                      )}

                      {geminiStatus === "generating" && (
                        <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 py-20">
                          <div className="flex space-x-1.5 mb-4 items-center justify-center">
                            <div className="w-3.5 h-3.5 bg-purple-600 rounded-full animate-bounce"></div>
                            <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                            <div className="w-3.5 h-3.5 bg-emerald-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                          </div>
                          <h3 className="text-sm font-bold text-gray-600">正在思考情节并组织字句...</h3>
                          <p className="max-w-xs text-[11px] mt-1 text-gray-400">AI 正在根据番茄短故事的签约黄金公式和悬念要求组织仇恨爆点冲突，请稍候 5~15 秒。</p>
                        </div>
                      )}

                      {geminiStatus === "error" && (
                        <div className="bg-red-50 border border-red-100 p-4 rounded-xl text-red-700 flex items-start space-x-2">
                          <AlertCircle className="w-5 h-5 shrink-0" />
                          <div>
                            <p className="font-bold text-sm">生成失败</p>
                            <p className="text-[11px] mt-1">{geminiError}</p>
                            <p className="text-[10px] mt-2 text-gray-500">提示：如果您尚未添加 Gemini 密钥，请在开发框架侧栏的 Secrets 里面绑定。本应用支持从 server.ts 端发起的安全反代，不会泄露您的 Key 凭据。</p>
                          </div>
                        </div>
                      )}

                      {geminiStatus === "success" && generatedResult && (
                        <div className="whitespace-pre-wrap bg-gray-50 p-5 rounded-lg border border-gray-100 font-sans leading-relaxed text-sm shadow-inner text-gray-700">
                          {generatedResult}
                        </div>
                      )}
                    </div>

                    <div className="p-3 border-t border-gray-100 bg-gray-50/50 text-[10px] text-gray-500 font-mono flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <span>字数检查: <strong className="text-gray-700">{generatedResult ? generatedResult.length : 0}</strong> 字</span>
                        {generatedResult && (
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${generatedResult.length >= 1500 && generatedResult.length <= 3500 ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                            {generatedResult.length >= 1500 && generatedResult.length <= 3500 ? '✔ 黄金发布字数' : '⚠ 建议调整章节长度'}
                          </span>
                        )}
                      </div>
                      <span>模型：gemini-3.5-flash (Fanqie Novel Engine V2)</span>
                    </div>
                  </div>

                  {/* 🎯 PRO DIAGNOSTIC PANEL ELEMENT */}
                  {complianceCheckTarget === "studio" && complianceResult && (
                    <div className="bg-white rounded-xl border-2 border-amber-400 p-5 shadow-xs flex flex-col gap-4 animate-fade-in text-xs">
                      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                        <div className="flex items-center space-x-2">
                          <span className="p-1 px-1.5 bg-amber-500 rounded text-white text-[9px] font-bold font-mono tracking-wider animate-pulse">精选规范</span>
                          <h3 className="text-xs font-black text-gray-900 flex items-center space-x-1.5">
                            <Sparkles className="w-4 h-4 text-amber-500 stroke-2" />
                            <span>番茄短故事「轻舟」智能完读率与出版合规度检测</span>
                          </h3>
                        </div>
                        <button 
                          onClick={() => {
                            setComplianceResult(null);
                            setComplianceCheckTarget(null);
                          }}
                          className="text-gray-400 hover:text-gray-600 font-bold text-xs"
                        >
                          ✕ 关闭建议
                        </button>
                      </div>

                      {/* Diagnostic Summary Matrix */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {/* Metric 1 */}
                        <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100 flex flex-col">
                          <span className="text-[9px] text-gray-400 font-medium">单章字数评级</span>
                          <span className="text-sm font-black text-gray-800 mt-1">{complianceResult.wordCount} <span className="text-[10px] text-gray-400 font-normal">字</span></span>
                          <span className={`text-[10px] font-bold mt-1 inline-flex items-center space-x-0.5 ${complianceResult.wordCountStatus === 'success' ? 'text-green-600' : 'text-amber-600'}`}>
                            {complianceResult.wordCountStatus === 'success' ? '✔' : '⚠'} {complianceResult.wordCountRating}
                          </span>
                        </div>

                        {/* Metric 2 */}
                        <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100 flex flex-col">
                          <span className="text-[9px] text-gray-400 font-medium">黄金首段吸睛分</span>
                          <span className="text-sm font-black text-gray-800 mt-1">{complianceResult.hookScore} <span className="text-[10px] text-gray-400 font-normal">/ 100</span></span>
                          <span className="text-[10px] text-gray-500 mt-1 truncate">
                            {complianceResult.matchedHooks.length > 0 ? `检出 ${complianceResult.matchedHooks.length} 个爆款钩子` : "缺少剧变矛盾要素"}
                          </span>
                        </div>

                        {/* Metric 3 */}
                        <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100 flex flex-col">
                          <span className="text-[9px] text-gray-400 font-medium">尾章翻页悬念指数</span>
                          <div className="mt-1">
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-black ${complianceResult.blockCliffhangerStatus === 'success' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
                              {complianceResult.blockCliffhangerStatus === 'success' ? '✔ 强烈悬念' : '⚠ 悬念微弱'}
                            </span>
                          </div>
                        </div>

                        {/* Metric 4 */}
                        <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100 flex flex-col">
                          <span className="text-[9px] text-gray-400 font-medium">平台红线自审</span>
                          <div className="mt-1">
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-black ${complianceResult.foundSensitive.length === 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800 animate-pulse'}`}>
                              {complianceResult.foundSensitive.length === 0 ? '✔ 通过合规' : `⚠ 检出敏感字 ${complianceResult.foundSensitive.length} 处`}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Advice lists */}
                      <div className="bg-amber-50/40 p-3.5 rounded-xl border border-amber-100 text-gray-700 space-y-1.5">
                        <div className="font-bold text-amber-900 flex items-center space-x-1">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>番茄出版规则专家自研解析：</span>
                        </div>
                        <ul className="list-disc pl-5 space-y-1 text-[11px] text-gray-600 font-mono">
                          <li><strong>字数健康度：</strong>{complianceResult.wordCountScoreMsg}</li>
                          {complianceResult.matchedHooks.length > 0 ? (
                            <li><strong>黄金引流：</strong>前 300 字已融合：【{complianceResult.matchedHooks.join("、")}】，引流吸粉、过审率评分高，具有高概率入选“精品推流”名额。</li>
                          ) : (
                            <li className="text-red-700 font-bold"><strong>前戏警告：</strong>开头叙事较平。强烈建议前3个段落里抛出关键金手指、离婚、巨额债务、退婚或重生，以便立刻套住读者！</li>
                          )}
                          {complianceResult.matchedCliffhangers.length > 0 ? (
                            <li><strong>结尾钩子：</strong>截尾技巧极其熟练！已嵌入【{complianceResult.matchedCliffhangers.join(" ")}】等悬念词汇或标点，能够最大概率让读者欲罢不能拼命翻到下一页，极大提高次留。</li>
                          ) : (
                            <li className="text-red-700 font-bold"><strong>断章预警：</strong>结尾收得太完整。建议在最后一两段保留突发冲突（如：“然而正当我想睡下，背后却传来一阵阴测测的...”）来作为悬念，增强下一章的转化率。</li>
                          )}
                        </ul>
                      </div>

                      {/* Reg words list */}
                      {complianceResult.foundSensitive.length > 0 ? (
                        <div className="bg-red-50/50 p-4 rounded-xl border border-red-150/50">
                          <div className="text-xs font-bold text-red-900 flex items-center justify-between mb-2">
                            <span className="flex items-center space-x-1">
                              <AlertCircle className="w-4 h-4 text-red-600" />
                              <span>以下网文高风险敏感词可能触发番茄内容过滤机制从而面临限号：</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => autoSanitizeText("studio")}
                              className="px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white rounded font-bold text-[10px] shadow transition cursor-pointer"
                            >
                              ⚡️ 智能一键安全除敏改写
                            </button>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px] font-mono">
                            {complianceResult.foundSensitive.map((sens: any) => (
                              <div key={sens.id} className="bg-white border border-red-100 p-2 rounded flex items-center justify-between">
                                <div>
                                  <span className="bg-red-50 text-red-700 px-1 py-0.2 rounded font-black mr-2">{sens.category}</span>
                                  <span className="text-gray-500">违禁词：</span>
                                  <span className="text-red-600 font-black line-through">{sens.word}</span>
                                </div>
                                <div className="text-right">
                                  <span className="text-gray-400">推荐安全词: </span>
                                  <span className="text-green-600 font-black bg-green-50 px-1 py-0.2 rounded border border-green-100">{sens.suggestion}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="bg-green-50/50 p-2.5 rounded-lg border border-green-150/80 flex items-center space-x-2 text-[11px] text-green-800">
                          <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                          <span className="font-bold">审核安检通过：未检测出低俗暗示、血腥暴力或平台绝对红线词，本章内容极度健康合规！</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB 4: SCHEDULE / CHAPTER DRAFT OUTBOX */}
            {activeTab === "schedule" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Manual draft entry (Col 4) */}
                <div className="lg:col-span-4 bg-white p-5 rounded-xl border border-gray-200 flex flex-col gap-5 shadow-xs">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900 flex items-center space-x-1.5">
                      <Plus className="w-4 h-4 text-red-500" />
                      <span>手工入库草稿章节</span>
                    </h2>
                    <p className="text-xs text-gray-500">将您自己准备好的小说，或者由外部大纲精修后的内容入库，准备发布排期。</p>
                  </div>

                  <form onSubmit={handleCreateDraft} className="flex flex-col gap-4 text-xs font-medium">
                    <div className="flex flex-col gap-1">
                      <label className="text-gray-700 font-bold">目标书籍</label>
                      <select
                        value={selectedBookForDraft}
                        onChange={(e) => setSelectedBookForDraft(e.target.value)}
                        className="bg-gray-50 border border-gray-300 rounded-lg p-2 text-xs"
                      >
                        {books.map(b => (
                          <option key={b.id} value={b.id}>《{b.title}》</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-gray-700 font-bold">章节名称</label>
                      <input
                        type="text"
                        value={customDraftTitle}
                        onChange={(e) => setCustomDraftTitle(e.target.value)}
                        className="border border-gray-300 rounded-lg p-2 bg-gray-50/50 focus:bg-white text-xs outline-none"
                        placeholder="如：第15章 绝世高手林老"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-gray-700 font-bold">排期发布日期（选填，不填放入库）</label>
                      <input
                        type="text"
                        value={customDraftScheduledTime}
                        onChange={(e) => setCustomDraftScheduledTime(e.target.value)}
                        className="border border-gray-300 rounded-lg p-2 bg-gray-50/50 focus:bg-white text-xs outline-none font-mono"
                        placeholder="如: 2026-06-15 08:30"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-gray-700 font-bold">正文正片</label>
                      <textarea
                        value={customDraftContent}
                        onChange={(e) => setCustomDraftContent(e.target.value)}
                        className="border border-gray-300 rounded-lg p-2 bg-gray-50/50 focus:bg-white text-xs font-mono outline-none h-40 resize-none h-44"
                        placeholder="小说具体长篇正文，建议包含行文段落缩进..."
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-2 mt-1">
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition text-xs shadow-sm flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <span>追加存储入库</span>
                      </button>

                      {customDraftContent && (
                        <button
                          type="button"
                          onClick={() => runFanqieComplianceCheck(customDraftContent, "draft")}
                          className="py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg transition text-xs shadow-sm flex items-center justify-center space-x-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                          <span>入库合规与敏感词自检</span>
                        </button>
                      )}
                    </div>
                  </form>

                  {/* 🎯 MANUAL DRAFT DIAGNOSTIC BLOCK */}
                  {complianceCheckTarget === "draft" && complianceResult && (
                    <div className="bg-amber-50/50 rounded-xl border border-amber-300 p-4 transition text-xs mt-2 flex flex-col gap-3">
                      <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                        <span className="font-extrabold text-amber-900 flex items-center space-x-1">
                          <Sparkles className="w-3.5 h-3.5 animate-pulse text-amber-600 animate-spin" />
                          <span>手工内容规范检查</span>
                        </span>
                        <button 
                          onClick={() => {
                            setComplianceResult(null);
                            setComplianceCheckTarget(null);
                          }}
                          className="text-amber-800 font-bold hover:text-black"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="space-y-1.5 text-[11px] font-mono text-gray-700">
                        <div>
                          <strong>字数统计：</strong>
                          <span className={`font-bold ${complianceResult.wordCountStatus === 'success' ? 'text-green-700' : 'text-amber-700'}`}>
                            {complianceResult.wordCount} 字 ({complianceResult.wordCountRating})
                          </span>
                        </div>
                        <div>
                          <strong>黄金首章引流度：</strong>
                          <span className="font-extrabold text-indigo-700">{complianceResult.hookScore}分</span>
                          <span className="text-gray-500 text-[10px] block mt-0.5">
                            {complianceResult.matchedHooks.length > 0 ? `匹配爆点: ${complianceResult.matchedHooks.join(", ")}` : "✖ 缺少首章爆点钩子词语"}
                          </span>
                        </div>
                        <div>
                          <strong>尾章悬留效果：</strong>
                          <span className={`px-1 py-0.2 rounded text-[10px] font-black ${complianceResult.blockCliffhangerStatus === 'success' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                            {complianceResult.blockCliffhangerStatus === 'success' ? '✔ 强烈悬念' : '⚠ 平淡截尾'}
                          </span>
                        </div>
                      </div>

                      {complianceResult.foundSensitive.length > 0 ? (
                        <div className="bg-red-50 p-2.5 rounded-lg border border-red-200">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[10px] font-bold text-red-900 font-sans">检出敏感风险：{complianceResult.foundSensitive.length}处</span>
                            <button
                              type="button"
                              onClick={() => autoSanitizeText("draft")}
                              className="px-2 py-0.5 bg-green-600 hover:bg-green-700 text-white rounded text-[9px] font-black cursor-pointer shadow-xs transition"
                            >
                              ⚡️ 一键安全词净化
                            </button>
                          </div>
                          <div className="space-y-1 max-h-24 overflow-y-auto text-[9px] font-mono">
                            {complianceResult.foundSensitive.map((s: any, idx: number) => (
                              <div key={idx} className="flex justify-between text-gray-600">
                                <span className="line-through text-red-600 font-bold">{s.word}</span>
                                <span className="text-green-700 font-bold">➡ {s.suggestion}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="bg-green-100/50 p-2 rounded-lg text-[10px] text-green-800 font-bold flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                          <span>合规安全：无需敏感词净化！</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Draft Outbox view list (Col 8) */}
                <div className="lg:col-span-8 bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col gap-4 p-5 shadow-xs">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">大纲/草稿存储箱与云调度队列</h2>
                    <p className="text-xs text-gray-500 font-medium">这些草稿将在计划时间被 Linux 客户端 Agent 读取或者是接受定时 Cron 轮询上传到番茄平台。</p>
                  </div>

                  <div className="flex flex-col gap-4 mt-2">
                    {drafts.map(df => {
                      const dfAccount = accounts.find(a => a.id === df.accountId);
                      return (
                        <div key={df.id} className="border border-gray-200 bg-white hover:bg-gray-50/50 rounded-xl p-4 transition-all flex flex-col justify-between gap-3 shadow-xs">
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="text-xs font-extrabold text-indigo-600">《{df.bookTitle || "自由小说"}》</span>
                                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                                <h4 className="text-xs font-bold text-gray-900">{df.title}</h4>
                              </div>
                              <p className="text-[10px] text-gray-400 font-mono mt-1">创建时间: {df.createdAt} • 学名总长: {df.wordCount} 个字</p>
                            </div>
                            
                            <div className="flex items-center space-x-1.5">
                              {df.status === "scheduled" || df.scheduledTime ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                                  定时: {df.scheduledTime}
                                </span>
                              ) : df.status === "queued" ? (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-orange-50 text-orange-700 border border-orange-100">
                                  排队中
                                </span>
                              ) : df.status === "published" ? (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-green-50 text-green-700 border border-green-100">
                                  已发布成功
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-600">
                                  普通草稿
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100 font-sans line-clamp-3 leading-relaxed whitespace-pre-wrap">
                            {df.content}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                            <span className="text-[10px] text-gray-500 font-mono">
                              执管账号: {dfAccount ? dfAccount.name : "无需账号"}
                            </span>
                            
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => handleDeleteDraft(df.id)}
                                className="p-1 px-2 border border-gray-200 rounded hover:bg-gray-100 hover:text-red-600 transition text-[10px] font-semibold flex items-center space-x-1 text-gray-500"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>下架废弃</span>
                              </button>

                              {df.status !== "published" && (
                                <button
                                  onClick={() => triggerPublishSimulation(df.id)}
                                  className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-[10px] font-bold text-white rounded transition flex items-center space-x-1 shadow-sm"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>模拟/发布测试</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {drafts.length === 0 && (
                      <div className="border border-dashed border-gray-300 p-12 text-center rounded-xl">
                        <Calendar className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm font-medium text-gray-500">草稿箱或待发布队列处于空闲状态，可以在 AI 故事工坊写段爽文，然后保存到这里！</p>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* TAB 5: CLOUD ENGINE PUBLISHING HEARTBEAT LOGS */}
            {activeTab === "logs" && (
              <div className="bg-white p-5 rounded-xl border border-gray-200 flex flex-col gap-4 shadow-xs">
                <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                  <div>
                    <h2 className="text-md font-bold text-gray-900">云客户端 Agent 实时执勤日志</h2>
                    <p className="text-xs text-gray-500 font-medium">这里直接和您 Linux 系统里用 Playwright 容器轮询脚本进行的网络行为动作及回调打通联动显示</p>
                  </div>
                  <button 
                    onClick={handleRefresh}
                    className="p-1.5 bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 rounded-lg hover:bg-gray-100 transition flex items-center space-x-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>刷新日志</span>
                  </button>
                </div>

                <div className="flex flex-col gap-3 font-mono text-xs text-gray-800">
                  {logs.map(log => (
                    <div key={log.id} className="p-3.5 bg-gray-50 border border-gray-200 rounded-lg flex flex-col sm:flex-row justify-between items-start gap-2 shadow-xs">
                      <div>
                        {/* Status tag */}
                        <div className="flex items-center space-x-2">
                          <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                          <span className="font-bold text-gray-900">[账号: {log.accountName}]</span>
                          <span className="text-gray-400">•</span>
                          <span className="text-indigo-600 font-bold">《{log.bookTitle}》</span>
                        </div>
                        <p className="text-xs text-gray-700 mt-1 font-semibold">&gt; {log.chapterTitle}</p>
                        <p className="text-[11px] text-gray-500 mt-2 bg-white/70 p-2 rounded border border-gray-100 leading-relaxed font-sans">{log.message}</p>
                      </div>

                      <div className="text-[10px] text-gray-400 shrink-0 self-end sm:self-start">
                        {log.timestamp}
                      </div>
                    </div>
                  ))}

                  {logs.length === 0 && (
                    <div className="border border-dashed border-gray-300 p-12 text-center rounded-xl bg-white">
                      <List className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-500">尚无任何执勤上传日志，待后续轮询开始或点击发布测试后此处会自动拉拽呈现。</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 6: LINUX AGENT DEPLOYMENT TUTORIAL */}
            {activeTab === "guide" && (
              <div className="bg-white p-6 rounded-xl border border-gray-200 flex flex-col gap-6 shadow-xs leading-relaxed">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                    <Settings className="w-5 h-5 text-gray-600" />
                    <span>Linux 云电脑自动化 Agent 部署向导</span>
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">跟着以下 4 步走，您轻松配置多账号定时切换并自动填充并上传到番茄平台作家助手。</p>
                </div>

                <div className="space-y-6">
                  {/* Step 1 */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-800 flex items-center space-x-2 border-b border-gray-100 pb-2">
                      <span className="w-5 h-5 bg-red-100 text-red-600 font-mono text-xs font-extrabold flex items-center justify-center rounded-full">1</span>
                      <span>获取并配置各账号的 Session Cookie</span>
                    </h3>
                    <p className="text-xs text-gray-600 mt-2">
                      使用 Chrome 等浏览器，打开番茄作家助手后台：<a href="https://cc.fanqie.novel.com" target="_blank" rel="noreferrer" className="text-red-600 underline font-semibold">https://cc.fanqie.novel.com</a> 并完成账密登录。
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      按下 <kbd className="bg-gray-100 border px-1 rounded font-mono text-[10px]">F12</kbd> (打开开发者工具)，在【Application (应用)】-&gt;【Cookies】下面，双击选中全套域名的 Key-value 或者是提取 `session_id` 和相关安全令牌，填入此自动控台的【番茄账号管理】相应框里。
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-800 flex items-center space-x-2 border-b border-gray-100 pb-2">
                      <span className="w-5 h-5 bg-red-100 text-red-600 font-mono text-xs font-extrabold flex items-center justify-center rounded-full">2</span>
                      <span>在您搭载 Agent 运行的 Linux 服务器中配置环境</span>
                    </h3>
                    <p className="text-xs text-gray-600 mt-2">运行一键 Node.js 框架并拉下 Playwright 全套无头浏览器支持（防止番茄防刷及模拟实体人类）：</p>
                    <div className="bg-gray-900 text-gray-200 p-4 rounded-lg font-mono text-[11px] mt-2 relative select-all leading-normal group">
                      <button 
                        onClick={() => copyScriptText("curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -\nsudo apt-get install -y nodejs\n\nmkdir -p fanqie-agent && cd fanqie-agent\nnpm init -y\nnpm install playwright typescript @types/node tsx\nnpx playwright install chromium")}
                        className="absolute right-3 top-3 text-[10px] bg-gray-800 text-gray-300 px-2 py-1 rounded hover:bg-gray-700 cursor-pointer"
                      >
                        复制段落
                      </button>
                      <pre>
{`# 1. 安装 Node.js 18 长期支持版
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 2. 定位部署文件夹并拉取 Playwright 防沙盒浏览器套件
mkdir -p fanqie-agent && cd fanqie-agent
npm init -y
npm install playwright typescript @types/node tsx
npx playwright install chromium`}
                      </pre>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-800 flex items-center space-x-2 border-b border-gray-100 pb-2">
                      <span className="w-5 h-5 bg-red-100 text-red-600 font-mono text-xs font-extrabold flex items-center justify-center rounded-full">3</span>
                      <span>放置并同步 Playwright 自动轮询执行脚本</span>
                    </h3>
                    <p className="text-xs text-gray-600 mt-2">
                      点击顶部的【导出 Linux 自动脚本】按钮，或复制以下您已完成 Cookie 配置的实存发布代理脚本，保存并在您 Linux 服务器根目录下建立 
                      <code className="bg-gray-100 px-1 rounded font-mono text-[11px] text-red-600 font-bold mx-1">publish-automator.ts</code>。
                    </p>
                    <p className="text-xs text-gray-600 mt-1">本脚本在执行时将自动切换加载特定 Cookie 从而达成自动轮替，完全避开手动切号的麻烦。</p>
                    
                    <div className="bg-gray-900 text-gray-200 p-4 rounded-lg font-mono text-[11px] mt-2 relative overflow-x-auto max-h-56 leading-normal">
                      <button 
                        onClick={() => copyScriptText(`npm run publish ...`)}
                        className="absolute right-3 top-3 text-[10px] bg-gray-800 text-gray-300 px-2 py-1 rounded hover:bg-gray-700"
                      >
                        一键复制脚本
                      </button>
                      <pre>
{`/**
 * publish-automator.ts
 * 运行方式: npx tsx publish-automator.ts <书籍标题> <章节标题> <本地草稿内容TXT文件路径> <账号索引号0_1_2>`}
                      </pre>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-800 flex items-center space-x-2 border-b border-gray-100 pb-2">
                      <span className="w-5 h-5 bg-red-100 text-red-600 font-mono text-xs font-extrabold flex items-center justify-center rounded-full">4</span>
                      <span>配置 Linux crontab 做到自动化脱手定时上传</span>
                    </h3>
                    <p className="text-xs text-gray-600 mt-2">在 Linux 终端中运行 <code className="bg-gray-100 px-1 rounded font-mono text-[11px]">crontab -e</code>，在最底下填入以下定时任务：</p>
                    <div className="bg-gray-900 text-gray-200 p-4 rounded-lg font-mono text-[11px] mt-2 leading-relaxed">
                      <pre>
{`# 每一天早晨 8点 自动发布 “神豪高反” 书籍的第 63 章节
00 08 * * * cd /path/to/fanqie-agent && npx tsx publish-automator.ts "神豪：开局消费返现十万倍" "第63章 这笔账，我要当面跟你算" "/path/to/chapter63.txt" 0 >> /var/log/fanqie-cron.log 2>&1

# 每一天早晨 9点 定时在都市老手签约号发新章，切换索引为1的账号
00 09 * * * cd /path/to/fanqie-agent && npx tsx publish-automator.ts "离婚后，前妻哭着求我复婚" "第163章 绝代战神，潜龙出渊！" "/path/to/chapter163.txt" 1 >> /var/log/fanqie-cron.log 2>&1`}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 7: SYSTEM BACKUP & GOOGLE DRIVE CLOUD SYNC */}
            {activeTab === "backup" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                {/* Left Card: Physical ZIP Downloader */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between shadow-xs gap-6">
                  <div>
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="p-2.5 bg-red-50 text-red-600 rounded-lg">
                        <HardDrive className="w-5 h-5 animate-pulse" />
                      </div>
                      <div>
                        <h2 className="text-md font-bold text-gray-900 font-sans">1. 一键物理打包下载 ZIP (打包给我)</h2>
                        <p className="text-[10px] text-gray-500 font-mono">Instant Local Raw Backup Package</p>
                      </div>
                    </div>
                    <div className="text-xs text-gray-600 space-y-3 leading-relaxed mt-4">
                      <p>
                        本功能会将您在控制台中托管的所有数据进行一次整机物理归档。生成的 ZIP 压缩档案中包含以下全部内容：
                      </p>
                      <ul className="list-disc pl-5 space-y-1.5 font-medium text-gray-700">
                        <li>🔑 <strong className="text-gray-950">全部番茄账号及登录 Session Cookie 凭证</strong> (db_backup.json)</li>
                        <li>📚 <strong className="text-gray-950">所有书籍的书籍档案详情、字数和阅读数据统计</strong></li>
                        <li>✍️ <strong className="text-gray-950">各书籍名下连载章节正文，按书名题材分类建立 TXT 文本存放</strong></li>
                        <li>🤖 <strong className="text-gray-950">专属 Playwright 云主机端多账号自动排版、定时轮换发布脚本</strong> (publish-automator.ts)</li>
                        <li>📖 <strong className="text-gray-950">完整的 Linux 私有云服务器一键环境搭建与运行 README 部署手册</strong></li>
                      </ul>
                      <p className="bg-amber-50 border border-amber-200 text-amber-800 p-2.5 rounded-lg font-medium text-[11px] mt-2 leading-relaxed">
                        ⚠️ 友情提示：备份包含有敏感的 Cookie 会话凭证，下载后请妥善密存，切勿泄露或分享给第三方！
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex flex-col gap-3">
                    <button
                      onClick={() => window.open("/api/backup/zip", "_blank")}
                      className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-bold flex items-center justify-center space-x-2 transition shadow-sm cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>立即打包并下载整机备份压缩包 (.zip)</span>
                    </button>
                    <p className="text-center text-[10px] text-gray-400">打包过程在服务器内存中瞬时完成，不会产生残留临时垃圾文件。</p>
                  </div>
                </div>

                {/* Right Card: Google Drive Auto Upload */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 flex flex-col justify-between shadow-xs gap-6">
                  <div>
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="p-2.5 bg-sky-50 text-sky-600 rounded-lg">
                        <Cloud className="w-5 h-5 animate-bounce" />
                      </div>
                      <div>
                        <h2 className="text-md font-bold text-gray-900 font-sans">2. 全自动同步到我的 Google 硬盘</h2>
                        <p className="text-[10px] text-gray-500 font-mono">Direct Export to Google Drive Space</p>
                      </div>
                    </div>
                    
                    <div className="text-xs text-gray-600 space-y-3 leading-relaxed mt-4">
                      <p>
                        支持将整合生成的全套备份包跨时空一键备份至您自己的 Google 云端硬盘中。
                      </p>
                      <div className="bg-sky-50/50 border border-sky-100 p-3 rounded-lg text-[11px]">
                        <p className="font-semibold text-sky-950 mb-1">💡 如何获取您的 Google OAuth AccessToken：</p>
                        <ol className="list-decimal pl-4 space-y-1 text-gray-600 leading-normal">
                          <li>您在页面外已同意并接受了 Google Drive 访问权限。</li>
                          <li>您可以点击下方授权按钮，或者直接使用您的 Google 开发者临时 Access Token 进行服务器 0 知识加密中转上传。</li>
                          <li>文件将直接存放在您的 Google Drive 根目录中。</li>
                        </ol>
                      </div>

                      {/* Access Token Input Fields */}
                      <div className="flex flex-col gap-1.5 mt-4">
                        <div className="flex items-center justify-between font-bold text-gray-700">
                          <span>Google Access Token 访问令牌:</span>
                          <button
                            type="button"
                            onClick={() => {
                              const client_id = "1041170669145-l9dnt487jggn9n8h022iv80s2ff9s8ke.apps.googleusercontent.com"; // General client ID for implicit flow
                              const redirect_uri = window.location.origin;
                              const scope = "https://www.googleapis.com/auth/drive.file";
                              const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${client_id}&redirect_uri=${encodeURIComponent(redirect_uri)}&response_type=token&scope=${encodeURIComponent(scope)}&state=gdrive_extract`;
                              
                              const popup = window.open(authUrl, "google_oauth_popup", "width=600,height=700,status=no,toolbar=no,menubar=no");
                              if (!popup) {
                                alert("弹出窗口被浏览器拦截，请允许弹窗，或者直接手动获取 Token。");
                              }
                            }}
                            className="text-[10px] text-sky-600 hover:underline font-semibold cursor-pointer"
                          >
                            ⚡️ 快捷授权登录
                          </button>
                        </div>
                        <input
                          type="password"
                          value={gdriveToken}
                          onChange={(e) => setGdriveToken(e.target.value)}
                          className="w-full border border-gray-300 rounded-lg p-2.5 font-mono text-xs focus:ring-1 focus:ring-sky-500 focus:border-sky-500 outline-none"
                          placeholder="例如: ya29.a0AcWov..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex flex-col gap-3">
                    {/* Status Feedback Banner */}
                    {gdriveStatus === "backing_up" && (
                      <div className="bg-sky-50 border border-sky-100 text-sky-800 p-3 rounded-lg flex items-center space-x-2 text-xs">
                        <RefreshCw className="w-4 h-4 animate-spin text-sky-600 shrink-0" />
                        <span className="font-medium animate-pulse">正在打包全量数据并极速分发给 Google Drive，请稍候...</span>
                      </div>
                    )}
                    {gdriveStatus === "success" && (
                      <div className="bg-green-50 border border-green-200 text-green-800 p-3 rounded-lg flex flex-col gap-1 text-xs">
                        <div className="flex items-center space-x-2">
                          <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                          <span className="font-bold">云存储归档成功！</span>
                        </div>
                        <p className="font-mono text-[10px] text-green-700 leading-normal pl-6 whitespace-pre-line">
                          {gdriveResultMessage || "已安全存放至您的 Google 云盘根目录。"}
                        </p>
                      </div>
                    )}
                    {gdriveStatus === "error" && (
                      <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-lg flex flex-col gap-1 text-xs">
                        <div className="flex items-center space-x-2">
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                          <span className="font-bold">上传云端出现错误：</span>
                        </div>
                        <p className="text-[10px] pl-6 text-red-700 font-medium">
                          {gdriveResultMessage}
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        if (!gdriveToken.trim()) {
                          alert("请先填写或快捷获取您的 Google API Access Token！");
                          return;
                        }
                        setGdriveStatus("backing_up");
                        setGdriveResultMessage("");
                        try {
                          const res = await fetch("/api/backup/gdrive", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ accessToken: gdriveToken })
                          });
                          const data = await res.json();
                          if (res.ok && data.success) {
                            setGdriveStatus("success");
                            setGdriveResultMessage(`备份已极速传输成功！\n文件名称: ${data.filename}\n云存储 Google 资源 ID: ${data.fileId}`);
                          } else {
                            throw new Error(data.error || "未通过 Google 链路鉴权");
                          }
                        } catch (err: any) {
                          setGdriveStatus("error");
                          setGdriveResultMessage(err.message || "上传云存储失败，请确保 Token 包含 drive.file 或 drive 读写权限，且尚未过期。");
                        }
                      }}
                      disabled={gdriveStatus === "backing_up"}
                      className={`w-full py-3 text-white rounded-lg text-sm font-bold flex items-center justify-center space-x-2 transition shadow-sm cursor-pointer ${gdriveStatus === "backing_up" ? "bg-sky-400 cursor-not-allowed" : "bg-sky-600 hover:bg-sky-700"}`}
                    >
                      <Cloud className="w-4 h-4" />
                      <span>一键自动同步至我的 Google 云盘</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-gray-200 py-6 mt-12 text-center text-xs text-gray-400">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 番茄智能多账号发布管理系统 • Linux Cloud Connected • Developed with Google Gemini</p>
          <p className="mt-1">本平台已为您通过 server-side 防向代理模式调用 Gemini，为多账号分发环境量身定制。</p>
        </div>
      </footer>

      {/* MODAL 1: ADD ACCOUNT MODAL */}
      {showAddAccountModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl border border-gray-200 p-6 max-w-md w-full flex flex-col gap-4 shadow-xl">
            <div>
              <h3 className="text-sm font-bold text-gray-900">绑定新的番茄作家助手账号</h3>
              <p className="text-xs text-gray-500 mt-1">设置一个便于记忆的账号名称，并提供 Cookie 会话凭证。</p>
            </div>

            <form onSubmit={handleAddAccount} className="flex flex-col gap-4 text-xs font-semibold">
              <div className="flex flex-col gap-1">
                <label className="text-gray-700">托管账号别名/名称</label>
                <input
                  type="text"
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                  className="border border-gray-300 rounded-lg p-2.5 outline-none font-sans"
                  placeholder="如: 番茄老号 - 都市爽文"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-gray-700">浏览器 Session Cookie 凭证串 (选填)</label>
                <textarea
                  value={newAccountCookie}
                  onChange={(e) => setNewAccountCookie(e.target.value)}
                  className="border border-gray-300 rounded-lg p-2.5 outline-none font-mono h-24  resize-none"
                  placeholder="可从 F12 的 Cookie 域名中选出 session_id 键值填入。不填则为未激活暂存。"
                />
              </div>

              <div className="flex items-center space-x-2 self-end mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddAccountModal(false)}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-100 rounded-lg text-gray-600 font-bold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-sm"
                >
                  确认绑定
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD BOOK MODAL */}
      {showAddBookModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl border border-gray-200 p-6 max-w-sm w-full flex flex-col gap-4 shadow-xl">
            <div>
              <h3 className="text-sm font-bold text-gray-900">创建新书存稿挂接</h3>
              <p className="text-xs text-gray-500 mt-1">给绑定账号增加一本新书，用于挂接章节和导出自动脚本。</p>
            </div>

            <form onSubmit={handleAddBook} className="flex flex-col gap-4 text-xs font-semibold">
              <div className="flex flex-col gap-1">
                <label className="text-gray-700">所属番茄托管账号</label>
                <select
                  value={newBookAccountId}
                  onChange={(e) => setNewBookAccountId(e.target.value)}
                  className="bg-gray-50 border border-gray-300 rounded-lg p-2 text-xs"
                >
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-gray-700">书籍标题 (必须跟番茄作家后台完全一致)</label>
                <input
                  type="text"
                  value={newBookTitle}
                  onChange={(e) => setNewBookTitle(e.target.value)}
                  className="border border-gray-300 rounded-lg p-2.5 outline-none font-sans"
                  placeholder="如: 我有神豪模拟器，万界仙女倒贴"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-gray-700">短篇题材</label>
                <select
                  value={newBookGenre}
                  onChange={(e) => setNewBookGenre(e.target.value)}
                  className="bg-gray-50 border border-gray-300 rounded-lg p-2 text-xs font-medium"
                >
                  <option value="知乎故事流">知乎故事流 (第一人称自述)</option>
                  <option value="极品家庭虐渣">极品家庭虐渣 (亲戚撕逼/反击)</option>
                  <option value="诡异规则怪谈">诡异规则怪谈 (脑洞/死人提示)</option>
                  <option value="重生复仇爽文">重生复仇爽文 (暴爽虐渣/黄金打脸)</option>
                  <option value="中式民俗悬疑">中式民俗悬疑 (悬疑惊悚/灵异民俗)</option>
                  <option value="神豪系统反利">神豪系统反利 (返利逆袭/无限金手指)</option>
                </select>
              </div>

              <div className="flex items-center space-x-2 self-end mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(false)}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-100 rounded-lg text-gray-600 font-bold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-sm"
                >
                  确定创建
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
