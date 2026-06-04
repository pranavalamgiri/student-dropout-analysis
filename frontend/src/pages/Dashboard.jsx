import React, { useState, useEffect } from 'react';
import { 
  Users, AlertTriangle, CheckCircle, TrendingUp, 
  Search, Upload, ArrowRight, LogOut
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend
} from 'recharts';
import { useAuth } from '../context/AuthContext';

const mockData = [
  { name: 'Week 1', risk: 20 },
  { name: 'Week 2', risk: 25 },
  { name: 'Week 3', risk: 35 },
  { name: 'Week 4', risk: 30 },
  { name: 'Week 5', risk: 45 },
  { name: 'Week 6', risk: 60 },
];

const mockStudents = [
  { id: 1, name: 'Alex Johnson', gpa: 2.1, attendance: '65%', risk: 'High', score: 85 },
  { id: 2, name: 'Sarah Williams', gpa: 2.8, attendance: '82%', risk: 'Medium', score: 45 },
  { id: 3, name: 'Michael Chen', gpa: 3.5, attendance: '95%', risk: 'Low', score: 12 },
  { id: 4, name: 'Emily Davis', gpa: 2.4, attendance: '70%', risk: 'High', score: 78 },
];

export default function Dashboard() {
  const { logout } = useAuth();
  const [students, setStudents] = useState(mockStudents);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);


  const fetchStudents = async () => {
    try {
      const res = await fetch('http://localhost:8000/students');
      if (res.ok) {
        const data = await res.json();
        if (data) {
          const formatted = data.map(s => ({
            id: s.id,
            name: s.name,
            gpa: s.gpa,
            attendance: `${s.attendance}%`,
            score: Math.round(s.risk_score),
            risk: s.risk_score > 70 ? 'High' : s.risk_score > 40 ? 'Medium' : 'Low'
          }));
          setStudents(formatted);
        } else {
          setStudents([]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const res = await fetch('http://localhost:8000/upload-csv', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        await fetchStudents();
      } else {
        alert('Upload failed');
      }
    } catch (err) {
      console.error(err);
      alert('Error uploading file');
    } finally {
      setIsUploading(false);
      e.target.value = null;
    }
  };

  const totalStudents = students.length;
  const highRiskStudents = students.filter(s => s.score > 70).length;
  const interventionCount = students.filter(s => s.score > 50).length;
  const averageAttendance = totalStudents > 0
    ? Math.round(students.reduce((acc, s) => acc + parseFloat(s.attendance || 0), 0) / totalStudents)
    : 0;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
            Dropout Analysis System
          </h1>
          <p className="text-slate-400 mt-1">AI-powered early warning and intervention platform</p>
        </div>
        <div className="flex gap-3">
          <label className="cursor-pointer glass-panel px-4 py-2 flex items-center gap-2 hover:bg-surface/80 transition-colors">
            <Upload size={18} className="text-primary" />
            <span>{isUploading ? 'Uploading...' : 'Upload CSV'}</span>
            <input type="file" accept=".csv" className="hidden" onChange={handleUpload} id="csv-upload" />
          </label>

          <button 
            onClick={logout}
            className="p-2 border border-slate-700 hover:border-danger hover:bg-danger/10 text-slate-300 hover:text-danger rounded-lg transition-all duration-300 flex items-center justify-center"
            title="Log Out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <KpiCard title="Total Students" value={totalStudents.toLocaleString()} icon={<Users size={24} className="text-primary" />} trend="Active enrolled" />
        <KpiCard title="High Risk" value={highRiskStudents.toString()} icon={<AlertTriangle size={24} className="text-danger" />} trend="Requires action" />
        <KpiCard title="Interventions" value={interventionCount.toString()} icon={<CheckCircle size={24} className="text-success" />} trend="Under review" />
        <KpiCard title="Avg Attendance" value={`${averageAttendance}%`} icon={<TrendingUp size={24} className="text-secondary" />} trend="Target: >90%" />
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Charts Section */}
        <div className="lg:col-span-2 space-y-8">
          <div className="glass-panel p-6">
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <TrendingUp className="text-primary" />
              Aggregate Risk Trend
            </h2>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockData}>
                  <defs>
                    <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }}
                    itemStyle={{ color: '#e2e8f0' }}
                  />
                  <Area type="monotone" dataKey="risk" stroke="#f43f5e" fillOpacity={1} fill="url(#colorRisk)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* At-Risk List */}
        <div className="lg:col-span-1">
          <div className="glass-panel p-6 h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Priority Interventions</h2>
              <button className="p-2 hover:bg-surface rounded-lg transition-colors text-slate-400">
                <Search size={18} />
              </button>
            </div>
            
            <div className="space-y-4 flex-grow overflow-y-auto pr-2">
              {[...students].sort((a,b) => b.score - a.score).map((student) => (
                <div key={student.id} className="p-4 rounded-xl bg-surface/50 border border-slate-700/50 hover:bg-surface/80 transition-all cursor-pointer group">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-medium text-slate-200 group-hover:text-primary transition-colors">{student.name}</h3>
                      <p className="text-sm text-slate-400">GPA: {student.gpa} • Att: {student.attendance}</p>
                    </div>
                    <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                      student.score > 70 ? 'bg-danger/20 text-danger border border-danger/20' : 
                      student.score > 40 ? 'bg-warning/20 text-warning border border-warning/20' : 
                      'bg-success/20 text-success border border-success/20'
                    }`}>
                      {student.score}% Risk
                    </span>
                  </div>
                  <div className="flex items-center text-sm text-primary font-medium mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    View Profile & SHAP <ArrowRight size={14} className="ml-1" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon, trend }) {
  return (
    <div className="glass-panel p-6 group hover:-translate-y-1 transition-transform duration-300">
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 bg-surface rounded-xl group-hover:scale-110 transition-transform shadow-inner">
          {icon}
        </div>
        <span className="text-xs font-medium text-slate-400 bg-surface/50 px-2 py-1 rounded-md">
          {trend}
        </span>
      </div>
      <div>
        <h3 className="text-slate-400 text-sm font-medium mb-1">{title}</h3>
        <p className="text-3xl font-bold text-white">{value}</p>
      </div>
    </div>
  );
}
