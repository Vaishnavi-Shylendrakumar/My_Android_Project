import React, { useState, useEffect } from 'react';
import { 
  getDocs, 
  collection, 
  query, 
  where, 
  orderBy, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot 
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User
} from 'firebase/auth';
import { db, auth } from './lib/firebase';
import { Cow, MilkSlip, Expense, Category, OperationType } from './types';
import { handleFirestoreError, cn } from './lib/firestoreUtils';
import { 
  LayoutDashboard, 
  FileText, 
  Receipt, 
  Settings as CowIcon, 
  Lightbulb, 
  LogOut,
  Plus,
  Trash2,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  PieChart as PieChartIcon,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { getAI } from './lib/gemini';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

// --- Components ---

const Login = () => {
  const login = () => {
    const provider = new GoogleAuthProvider();
    signInWithPopup(auth, provider);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-app-bg">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg p-12 bg-surface editorial-border rounded-sm text-left flex flex-col gap-8"
      >
        <div className="flex justify-between items-baseline border-b border-white/10 pb-6">
          <div className="text-2xl font-bold tracking-tighter uppercase">Ksheera / <span className=" editorial-serif lowercase">Sagara</span></div>
        </div>
        
        <div>
          <h1 className="editorial-heading mb-6">
            Dairy<br/>
            <span className="editorial-serif">Intelligence</span>
          </h1>
          <p className="text-lg leading-relaxed text-secondary max-w-[300px]">
            A next-generation management framework for modern dairy agriculture.
          </p>
        </div>

        <button 
          id="google-login-btn"
          onClick={login}
          className="w-fit px-8 py-3 bg-white text-black text-[12px] uppercase tracking-[0.2em] font-bold hover:bg-white/90 transition-all cursor-pointer"
        >
          Initialize Access
        </button>

        <div className="pt-8 border-t border-white/10 text-[10px] uppercase tracking-[0.3em] opacity-40">
          Secure Link / Livestock Systems / 2026
        </div>
      </motion.div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'milk' | 'expenses' | 'cows' | 'ai'>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-app-bg text-primary">
      <motion.div 
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
      >
        <LayoutDashboard size={40} />
      </motion.div>
    </div>
  );

  if (!user) return <Login />;

  const logout = () => signOut(auth);

  const tabs = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'milk', label: 'Milk', icon: FileText },
    { id: 'expenses', label: 'Bills', icon: Receipt },
    { id: 'cows', label: 'Cows', icon: CowIcon },
    { id: 'ai', label: 'AI', icon: Lightbulb },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-app-bg text-[#E0E0E0]">
      <header className="fixed top-0 left-0 right-0 h-16 bg-app-bg border-b border-white/10 flex items-center justify-between px-6 z-40">
        <h1 className="text-sm font-bold tracking-[0.2em] uppercase flex items-center gap-2">
          Ksheera / <span className="editorial-serif lowercase font-normal">{activeTab}</span>
        </h1>
        <button onClick={logout} className="text-secondary hover:text-white transition-colors">
          <LogOut size={18} />
        </button>
      </header>

      <main className="flex-1 mt-16 mb-20 p-6 max-w-6xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && <div key="dashboard"><Dashboard user={user} /></div>}
          {activeTab === 'milk' && <div key="milk"><MilkLog user={user} /></div>}
          {activeTab === 'expenses' && <div key="expenses"><ExpenseLog user={user} /></div>}
          {activeTab === 'cows' && <div key="cows"><CowManagement user={user} /></div>}
          {activeTab === 'ai' && <div key="ai"><AISuggestions user={user} /></div>}
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 h-20 bg-app-bg border-t border-white/10 flex items-center justify-around px-4 z-40">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex flex-col items-center gap-1.5 transition-all duration-300 relative px-4",
                isActive ? "text-white" : "text-secondary opacity-50 hover:opacity-100"
              )}
            >
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[9px] uppercase tracking-[0.2em] font-bold">{tab.label}</span>
              {isActive && (
                <motion.div 
                  layoutId="tab-underline"
                  className="absolute -top-[1px] left-0 right-0 h-[2px] bg-white"
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

// --- Sub-screens ---

function Dashboard({ user }: { user: User }) {
  const [slips, setSlips] = useState<MilkSlip[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const slipsQuery = query(collection(db, 'milkSlips'), where('userId', '==', user.uid));
    const expensesQuery = query(collection(db, 'expenses'), where('userId', '==', user.uid));

    const unsubSlips = onSnapshot(slipsQuery, (snap) => {
      setSlips(snap.docs.map(d => ({ id: d.id, ...d.data() } as MilkSlip)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'milkSlips'));

    const unsubExpenses = onSnapshot(expensesQuery, (snap) => {
      setExpenses(snap.docs.map(d => ({ id: d.id, ...d.data() } as Expense)));
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'expenses'));

    return () => { unsubSlips(); unsubExpenses(); };
  }, [user.uid]);

  const currentMonthSlips = slips.filter(s => {
    const d = new Date(s.date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const currentMonthExpenses = expenses.filter(e => {
    const d = new Date(e.date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const totalIncome = currentMonthSlips.reduce((acc, s) => acc + s.calculated_income, 0);
  const totalExpense = currentMonthExpenses.reduce((acc, e) => acc + e.amount, 0);
  const netProfit = totalIncome - totalExpense;
  const isHealthy = netProfit >= 0;

  const expenseByCategory = Object.values(Category).map(cat => ({
    name: cat,
    value: currentMonthExpenses.filter(e => e.category === cat).reduce((acc, e) => acc + e.amount, 0)
  })).filter(c => c.value > 0);

  const COLORS = ['#1B5E20', '#388E3C', '#2ECC71', '#C62828', '#FFBB28'];

  const exportPDF = async () => {
    const element = document.getElementById('dashboard-content');
    if (!element) return;
    const canvas = await html2canvas(element);
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF();
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Dairy_Report_${format(new Date(), 'MMM_yyyy')}.pdf`);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-12"
      id="dashboard-content"
    >
      <div className="grid grid-cols-12 gap-10">
        {/* Left Column: High-Level Info */}
        <div className="col-span-12 lg:col-span-12 flex flex-col gap-10">
          <div>
            <h1 className="editorial-heading uppercase">
              Financial<br/>
              <span className="editorial-serif lowercase font-normal">analysis</span>
            </h1>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-px bg-white/10 editorial-border">
            <div className="bg-surface p-10 flex flex-col justify-between">
              <div>
                <span className="editorial-meta">01 / Volume</span>
                <h3 className="text-5xl mt-4 font-light tracking-tighter">
                  {currentMonthSlips.reduce((acc, s) => acc + s.liters, 0).toFixed(1)}<span className="text-xl">L</span>
                </h3>
              </div>
            </div>
            <div className="bg-surface p-10 flex flex-col justify-between">
              <div>
                <span className="editorial-meta">02 / Quality</span>
                <h3 className="text-5xl mt-4 font-light tracking-tighter">
                  {(currentMonthSlips.reduce((acc, s) => acc + s.fat_percent, 0) / (currentMonthSlips.length || 1)).toFixed(1)}<span className="text-xl">%</span>
                </h3>
              </div>
            </div>
            <div className="bg-surface p-10 flex flex-col justify-between border-l border-white/5">
              <div>
                <span className="editorial-meta">03 / Yield</span>
                <h3 className="text-5xl mt-4 font-light tracking-tighter text-white">
                  ₹{totalIncome.toLocaleString()}
                </h3>
              </div>
            </div>
            <div className={cn(
              "p-10 flex flex-col justify-between border-l border-white/5",
              isHealthy ? "bg-white text-black" : "bg-loss text-white"
            )}>
              <div>
                <span className={cn("editorial-meta", isHealthy ? "text-black/60" : "text-white/60")}>04 / Net Margin</span>
                <h3 className="text-5xl mt-4 font-serif italic tracking-tighter">
                  ₹{netProfit.toLocaleString()}
                </h3>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="bg-surface p-8 editorial-border rounded-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="editorial-meta">Distributive / <span className="editorial-serif lowercase">Expenses</span></h3>
            <button onClick={exportPDF} className="editorial-meta hover:text-white transition-all underline underline-offset-4">Export PDF</button>
          </div>
          <div className="h-72">
            {expenseByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                  >
                    {expenseByCategory.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#141414', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                    itemStyle={{ color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-secondary opacity-30">
                <p className="editorial-meta">No activity recorded</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between p-8 border-l-4 border-white bg-surface">
          <div>
            <h4 className="editorial-meta mb-4">Market Outlook</h4>
            <p className="text-2xl font-serif italic mb-6">
              "System stability is currently optimal. Maintain current fodder protocols for maximized snf yield."
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between text-[11px] uppercase tracking-widest opacity-60 px-2">
              <span>Operational Efficiency</span>
              <span>{Math.min(100, Math.max(0, Math.floor((totalIncome / (totalExpense || 1)) * 50)))}%</span>
            </div>
            <div className="w-full bg-white/10 h-[2px]">
              <div 
                className="bg-white h-full transition-all duration-1000" 
                style={{ width: `${Math.min(100, Math.max(0, Math.floor((totalIncome / (totalExpense || 1)) * 50)))}%` }} 
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function MilkLog({ user }: { user: User }) {
  const [records, setRecords] = useState<MilkSlip[]>([]);
  const [cows, setCows] = useState<Cow[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    liters: '',
    fat_percent: '',
    snf_percent: '',
    rate_per_liter: '',
    cow_id: 'general'
  });

  useEffect(() => {
    const q = query(collection(db, 'milkSlips'), where('userId', '==', user.uid), orderBy('date', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setRecords(snap.docs.map(d => ({ id: d.id, ...d.data() } as MilkSlip)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'milkSlips'));

    const qc = query(collection(db, 'cows'), where('userId', '==', user.uid));
    const unsubC = onSnapshot(qc, (snap) => {
      setCows(snap.docs.map(d => ({ id: d.id, ...d.data() } as Cow)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'cows'));

    return () => { unsub(); unsubC(); };
  }, [user.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const l = parseFloat(formData.liters);
    const r = parseFloat(formData.rate_per_liter);
    if (isNaN(l) || isNaN(r)) return;

    try {
      await addDoc(collection(db, 'milkSlips'), {
        ...formData,
        liters: l,
        fat_percent: parseFloat(formData.fat_percent) || 0,
        snf_percent: parseFloat(formData.snf_percent) || 0,
        rate_per_liter: r,
        calculated_income: l * r,
        userId: user.uid,
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      setFormData({
        date: format(new Date(), 'yyyy-MM-dd'),
        liters: '',
        fat_percent: '',
        snf_percent: '',
        rate_per_liter: '',
        cow_id: 'general'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'milkSlips');
    }
  };

  const deleteRecord = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    try {
      await deleteDoc(doc(db, 'milkSlips', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'milkSlips');
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <h2 className="editorial-heading tracking-tight text-3xl font-bold uppercase">Journal / <span className="editorial-serif lowercase font-normal">records</span></h2>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="px-6 py-2 bg-white text-black text-[10px] uppercase tracking-widest font-bold hover:scale-105 transition-all"
        >
          {isAdding ? 'Close' : 'Entry +'}
        </button>
      </div>

      {isAdding && (
        <motion.form 
          initial={{ height: 0, opacity: 0 }} 
          animate={{ height: 'auto', opacity: 1 }}
          onSubmit={handleSubmit}
          className="bg-surface p-10 editorial-border rounded-sm space-y-8 overflow-hidden"
        >
          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="editorial-meta">Temporal / Date</label>
              <input 
                type="date" required 
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="w-full p-0 bg-transparent border-b border-white/20 focus:border-white outline-none rounded-none text-xl transition-colors py-2" 
              />
            </div>
            <div className="space-y-2">
              <label className="editorial-meta">Subject / Cow</label>
              <select 
                value={formData.cow_id}
                onChange={e => setFormData({ ...formData, cow_id: e.target.value })}
                className="w-full p-0 bg-transparent border-b border-white/20 focus:border-white outline-none rounded-none text-xl transition-colors py-2"
              >
                <option value="general" className="bg-surface">General Herd</option>
                {cows.map(c => <option key={c.id} value={c.id} className="bg-surface">{c.name_tag}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="editorial-meta">Volume / Liters</label>
              <input 
                type="number" step="0.1" required placeholder="0.00"
                value={formData.liters}
                onChange={e => setFormData({ ...formData, liters: e.target.value })}
                className="w-full p-0 bg-transparent border-b border-white/20 focus:border-white outline-none rounded-none text-3xl font-light py-2" 
              />
            </div>
            <div className="space-y-2">
              <label className="editorial-meta">Current / Rate</label>
              <input 
                type="number" step="0.1" required placeholder="0.00"
                value={formData.rate_per_liter}
                onChange={e => setFormData({ ...formData, rate_per_liter: e.target.value })}
                className="w-full p-0 bg-transparent border-b border-white/20 focus:border-white outline-none rounded-none text-3xl font-light py-2" 
              />
            </div>
          </div>

          <button type="submit" className="w-full py-4 bg-white text-black text-xs uppercase tracking-[0.3em] font-bold hover:bg-white/90 transition-all">
            Commit Record
          </button>
        </motion.form>
      )}

      <div className="space-y-0 editorial-border bg-white/5">
        {records.map((r, i) => (
          <motion.div 
            layout
            key={r.id} 
            className={cn(
              "p-6 flex items-center justify-between group hover:bg-white/5 transition-colors",
              i !== records.length - 1 && "border-b border-white/10"
            )}
          >
            <div className="flex items-center gap-10">
              <div className="editorial-meta w-12 opacity-40">
                {format(new Date(r.date), 'MM / dd')}
              </div>
              <div className="font-serif italic text-2xl lowercase">
                {r.liters} Liters
              </div>
              <div className="editorial-meta hidden md:block">
                Rate / ₹{r.rate_per_liter}
              </div>
            </div>
            <div className="flex items-center gap-8">
              <p className="text-xl font-light tracking-tight">₹{r.calculated_income}</p>
              <button 
                onClick={() => deleteRecord(r.id)}
                className="editorial-meta opacity-20 hover:opacity-100 hover:text-loss transition-all"
              >
                Remove
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function ExpenseLog({ user }: { user: User }) {
  const [records, setRecords] = useState<Expense[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    amount: '',
    category: Category.Fodder,
    description: ''
  });

  useEffect(() => {
    const q = query(collection(db, 'expenses'), where('userId', '==', user.uid), orderBy('date', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setRecords(snap.docs.map(d => ({ id: d.id, ...d.data() } as Expense)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'expenses'));
    return unsub;
  }, [user.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amnt = parseFloat(formData.amount);
    if (isNaN(amnt)) return;

    try {
      await addDoc(collection(db, 'expenses'), {
        ...formData,
        amount: amnt,
        userId: user.uid,
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      setFormData({
        date: format(new Date(), 'yyyy-MM-dd'),
        amount: '',
        category: Category.Fodder,
        description: ''
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'expenses');
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <h2 className="editorial-heading tracking-tight text-3xl font-bold uppercase">Ledger / <span className="editorial-serif lowercase font-normal">expenses</span></h2>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="px-6 py-2 bg-loss text-white text-[10px] uppercase tracking-widest font-bold hover:scale-105 transition-all"
        >
          {isAdding ? 'Close' : 'Debit +'}
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="bg-surface p-10 editorial-border rounded-sm space-y-8">
          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="editorial-meta">Temporal / Date</label>
              <input type="date" required value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} className="w-full p-0 bg-transparent border-b border-white/20 focus:border-white outline-none rounded-none text-xl transition-colors py-2" />
            </div>
            <div className="space-y-2">
              <label className="editorial-meta">Value / Amount</label>
              <input type="number" required placeholder="0.00" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} className="w-full p-0 bg-transparent border-b border-white/20 focus:border-white outline-none rounded-none text-3xl font-light py-2" />
            </div>
          </div>
          <div className="space-y-4">
            <label className="editorial-meta text-secondary">Classification / Category</label>
            <div className="flex flex-wrap gap-3">
              {Object.values(Category).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFormData({ ...formData, category: cat })}
                  className={cn(
                    "px-4 py-1.5 border transition-all text-[10px] uppercase tracking-widest font-bold",
                    formData.category === cat ? "bg-white text-black border-white" : "border-white/20 text-secondary hover:border-white/40"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="editorial-meta">Narration / Notes</label>
            <input placeholder="Transaction details..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="w-full p-0 bg-transparent border-b border-white/20 focus:border-white outline-none rounded-none text-lg py-2" />
          </div>
          <button type="submit" className="w-full py-4 bg-white text-black text-xs uppercase tracking-[0.3em] font-bold hover:bg-white/90">
            Post Transaction
          </button>
        </form>
      )}

      <div className="space-y-0 editorial-border bg-white/5">
        {records.map((r, i) => (
          <div key={r.id} className={cn(
            "p-6 flex items-center justify-between group hover:bg-white/5 transition-colors",
            i !== records.length - 1 && "border-b border-white/10"
          )}>
            <div className="flex items-center gap-10">
              <div className="editorial-meta w-12 opacity-40">
                {format(new Date(r.date), 'MM / dd')}
              </div>
              <div className="font-serif italic text-2xl lowercase">
                {r.category}
              </div>
              <div className="editorial-meta hidden md:block opacity-40 lowercase">
                {r.description || 'no narration'}
              </div>
            </div>
            <p className="text-xl font-light text-loss tracking-tighter">-₹{r.amount}</p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function CowManagement({ user }: { user: User }) {
  const [cows, setCows] = useState<Cow[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    name_tag: '',
    breed: '',
    date_of_birth: format(new Date(), 'yyyy-MM-dd'),
    is_active: true
  });

  useEffect(() => {
    const q = query(collection(db, 'cows'), where('userId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setCows(snap.docs.map(d => ({ id: d.id, ...d.data() } as Cow)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'cows'));
    return unsub;
  }, [user.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'cows'), {
        ...formData,
        userId: user.uid,
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      setFormData({ name_tag: '', breed: '', date_of_birth: format(new Date(), 'yyyy-MM-dd'), is_active: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'cows');
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <h2 className="editorial-heading tracking-tight text-3xl font-bold uppercase">Herd / <span className="editorial-serif lowercase font-normal">livestock</span></h2>
        <button 
          onClick={() => setIsAdding(!isAdding)} 
          className="px-6 py-2 bg-secondary text-white text-[10px] uppercase tracking-widest font-bold hover:scale-105 transition-all"
        >
          {isAdding ? 'Close' : 'Registry +'}
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="bg-surface p-10 editorial-border rounded-sm space-y-8">
          <div className="space-y-2">
            <label className="editorial-meta">Identifier / Tag</label>
            <input required placeholder="Enter designation..." value={formData.name_tag} onChange={e => setFormData({ ...formData, name_tag: e.target.value })} className="w-full p-0 bg-transparent border-b border-white/20 focus:border-white outline-none rounded-none text-2xl py-2" />
          </div>
          <div className="space-y-2">
            <label className="editorial-meta">Genetics / Breed</label>
            <input placeholder="Specify lineage..." value={formData.breed} onChange={e => setFormData({ ...formData, breed: e.target.value })} className="w-full p-0 bg-transparent border-b border-white/20 focus:border-white outline-none rounded-none text-lg py-2 italic font-serif" />
          </div>
          <button type="submit" className="w-full py-4 bg-white text-black text-xs uppercase tracking-[0.3em] font-bold">
            Formalize Entry
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/10 editorial-border">
        {cows.map(c => (
          <div key={c.id} className="bg-surface p-8 flex flex-col justify-between group">
            <div className="flex flex-col gap-6">
              <div className="flex justify-between items-start">
                <span className="editorial-meta opacity-40">System / ID: {c.id.slice(0, 4)}</span>
                <div className={cn(
                  "px-3 py-1 border text-[9px] font-bold uppercase tracking-widest",
                  c.is_active ? "border-profit text-profit" : "border-secondary/20 text-secondary/40"
                )}>
                  {c.is_active ? 'In Protocol' : 'Deregistered'}
                </div>
              </div>
              <h4 className="text-5xl font-bold tracking-tighter uppercase">{c.name_tag}</h4>
            </div>
            <p className="mt-10 editorial-meta lowercase font-serif italic text-white opacity-60">
              {c.breed || 'designation unknown'}
            </p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function AISuggestions({ user }: { user: User }) {
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tip, setTip] = useState<string | null>(null);

  const fetchInsights = async () => {
    setLoading(true);
    try {
      const slips = await getDocs(query(collection(db, 'milkSlips'), where('userId', '==', user.uid)));
      const expenses = await getDocs(query(collection(db, 'expenses'), where('userId', '==', user.uid)));
      
      const slipData = slips.docs.map(d => d.data());
      const expenseData = expenses.docs.map(d => d.data());

      const ai = getAI();
      const prompt = `
        As a dairy farming expert, analyze these records for a farmer:
        Milk Revenue Total: ${slipData.reduce((acc, s) => acc + s.calculated_income, 0)}
        Expense Total: ${expenseData.reduce((acc, e) => acc + e.amount, 0)}
        Expenses by Category: ${JSON.stringify(expenseData.reduce((acc, e) => {
          acc[e.category] = (acc[e.category] || 0) + e.amount;
          return acc;
        }, {} as any))}
        
        Provide 3-4 bulleted, actionable cost-reduction suggestions in simple language.
        Focus on high-impact areas like fodder or medical costs.
      `;

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt
      });
      setSuggestion(result.text || "No suggestions available.");
    } catch (error) {
      console.error(error);
      setSuggestion("Suggestions unavailable. Please check your data or connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchTip = async () => {
      try {
        const ai = getAI();
        const result = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: "Give a one-sentence daily tip for a dairy farmer (e.g. hygiene, nutrition, deworming). Keep it short."
        });
        setTip(result.text || null);
      } catch (e) {
        setTip("Clean drinking water is essential for consistent milk yield.");
      }
    };
    fetchTip();
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-white text-black p-10 rounded-sm overflow-hidden relative">
        <div className="relative z-10">
          <p className="editorial-meta text-black/60 mb-4 tracking-[0.4em]">Chronicle / Daily Insight</p>
          <p className="text-3xl font-serif italic leading-tight">"{tip || 'Scanning livestock conditions...'}"</p>
        </div>
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-black/5 rounded-full blur-3xl" />
      </div>

      <div className="bg-surface p-10 editorial-border rounded-sm flex flex-col md:flex-row gap-12">
        <div className="flex-1">
          <h3 className="editorial-heading text-4xl mb-6 uppercase tracking-tighter">Strategic / <span className="editorial-serif lowercase font-normal">protocol</span></h3>
          <p className="editorial-meta mb-10">Advanced machine synthesis of current production data</p>

          {loading ? (
            <div className="flex items-center gap-4 text-white editorial-meta">
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
              </motion.div>
              System synthesis in progress
            </div>
          ) : suggestion ? (
            <div className="space-y-8">
              <div className="text-lg leading-relaxed text-secondary editorial-serif lowercase opacity-80">
                {suggestion.split('\n').map((line, i) => (
                  <p key={i} className="mb-4">{line}</p>
                ))}
              </div>
              <button 
                onClick={fetchInsights}
                className="editorial-meta hover:text-white transition-all underline underline-offset-4"
              >
                Recalibrate Analysis
              </button>
            </div>
          ) : (
            <button 
              onClick={fetchInsights}
              className="px-10 py-4 bg-white text-black text-[10px] uppercase tracking-[0.3em] font-extrabold hover:bg-white/90 transition-all"
            >
              Initialize Generation
            </button>
          )}
        </div>
        
        <div className="w-full md:w-64 space-y-6">
          <div className="p-6 bg-white/5 editorial-border">
            <span className="editorial-meta block mb-2 opacity-30">Status</span>
            <div className="flex items-center gap-2 text-profit uppercase text-[10px] tracking-widest font-bold">
              <div className="w-1.5 h-1.5 rounded-full bg-profit animate-pulse" />
              Intelligence Active
            </div>
          </div>
          <div className="p-6 bg-white/5 editorial-border">
            <span className="editorial-meta block mb-2 opacity-30">Engine</span>
            <div className="text-[10px] uppercase tracking-widest font-bold">
              Gemini / Flash v1.5
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
