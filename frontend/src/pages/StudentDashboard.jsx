import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, GraduationCap, Award, Calendar, BarChart2, Info, AlertTriangle, CheckCircle, Flame } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';

export default function StudentDashboard() {
  const { user, token, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/student/my-risk-analysis', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.detail || 'Failed to fetch risk analysis');
        }
        setData(json);
      } catch (err) {
        setError(err.message || 'Error fetching analysis details');
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchAnalysis();
    }
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="h-10 w-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-md mx-auto mt-12 p-6 glass-panel text-center">
        <AlertTriangle size={48} className="text-danger mx-auto mb-4" />
        <h3 className="text-xl font-bold text-white mb-2">Access Error</h3>
        <p className="text-slate-400 mb-6">{error || 'No analysis data found.'}</p>
        <button onClick={logout} className="btn-primary w-full flex items-center justify-center gap-2">
          <LogOut size={16} />
          <span>Back to Login</span>
        </button>
      </div>
    );
  }

  // Format SHAP data for chart
  // Positive SHAP increases dropout risk (draw as red, right side/positive)
  // Negative SHAP decreases dropout risk (draw as green, left side/negative)
  const shapChartData = [
    {
      factor: 'GPA Standing',
      value: data.shap_values.gpa_impact * 100, // Scale for display
      raw: data.shap_values.gpa_impact,
      description: data.shap_values.gpa_impact > 0 
        ? 'Current GPA is below optimal levels, increasing risk.'
        : 'Strong GPA is contributing positively to academic stability.'
    },
    {
      factor: 'Class Attendance',
      value: data.shap_values.attendance_impact * 100,
      raw: data.shap_values.attendance_impact,
      description: data.shap_values.attendance_impact > 0
        ? 'Missed classes are increasing risk.'
        : 'Regular attendance is supporting academic progress.'
    },
    {
      factor: 'Online Engagement',
      value: data.shap_values.engagement_impact * 100,
      raw: data.shap_values.engagement_impact,
      description: data.shap_values.engagement_impact > 0
        ? 'Interaction with learning platform is low.'
        : 'Active platform engagement is supporting stability.'
    }
  ];

  // Custom tooltips
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload;
      return (
        <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl shadow-xl max-w-xs text-sm">
          <p className="font-bold text-white mb-1">{d.factor}</p>
          <p className={`${d.raw > 0 ? 'text-danger' : 'text-success'} mb-2 font-medium`}>
            {d.raw > 0 ? 'Adds Academic Pressure' : 'Provides Academic Stability'}
          </p>
          <p className="text-slate-300 text-xs leading-relaxed">{d.description}</p>
        </div>
      );
    }
    return null;
  };

  // Generate dynamic recommendations
  const getRecommendations = () => {
    const recs = [];
    if (data.attendance < 75) {
      recs.push({
        id: 'attendance',
        title: 'Attend Mentoring/Office Hours',
        text: `Your attendance is currently ${data.attendance}%. Make an appointment with your course tutor to catch up on missed material.`,
        type: 'high'
      });
    }
    if (data.gpa < 2.5) {
      recs.push({
        id: 'gpa',
        title: 'Schedule a Peer Tutoring Session',
        text: `With a GPA of ${data.gpa}, attending the academic study center could significantly boost your grades.`,
        type: 'high'
      });
    }
    if (data.engagement_score < 50) {
      recs.push({
        id: 'engagement',
        title: 'Increase LMS Activities',
        text: 'Try to check into the online portal daily and complete the self-assessment quizzes to boost engagement.',
        type: 'medium'
      });
    }
    if (recs.length === 0) {
      recs.push({
        id: 'excellent',
        title: 'Keep Up the Excellent Work!',
        text: 'You are performing exceptionally well across all tracked key metrics. Continue with your current study patterns!',
        type: 'low'
      });
    }
    return recs;
  };

  const riskScoreRounded = Math.round(data.risk_score);
  const riskCategory = riskScoreRounded > 70 ? 'High' : riskScoreRounded > 40 ? 'Medium' : 'Low';
  const riskColor = riskCategory === 'High' ? 'text-danger bg-danger/10 border-danger/20' :
                    riskCategory === 'Medium' ? 'text-warning bg-warning/10 border-warning/20' :
                    'text-success bg-success/10 border-success/20';

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-r from-primary to-secondary rounded-2xl shadow-lg">
            <GraduationCap size={28} className="text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-white">Hello, {data.name}</h1>
            <p className="text-slate-400 text-sm mt-0.5">Student ID: {data.student_id} • Personal Academic Hub</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="px-4 py-2 border border-slate-700 hover:border-danger hover:bg-danger/10 text-slate-300 hover:text-danger rounded-xl flex items-center gap-2 transition-all duration-300 font-semibold text-sm"
        >
          <LogOut size={16} />
          <span>Log Out</span>
        </button>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-panel p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700/50">
              <Award size={20} className="text-primary" />
            </div>
            <span className="text-xs font-semibold text-slate-400">Current Standing</span>
          </div>
          <p className="text-slate-400 text-sm font-medium">GPA</p>
          <p className="text-3xl font-bold text-white mt-1">{data.gpa}</p>
        </div>

        <div className="glass-panel p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700/50">
              <Calendar size={20} className="text-secondary" />
            </div>
            <span className="text-xs font-semibold text-slate-400">Term Attendance</span>
          </div>
          <p className="text-slate-400 text-sm font-medium">Attendance Rate</p>
          <p className="text-3xl font-bold text-white mt-1">{data.attendance}%</p>
        </div>

        <div className="glass-panel p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700/50">
              <Flame size={20} className="text-accent" />
            </div>
            <span className="text-xs font-semibold text-slate-400">Portal Activities</span>
          </div>
          <p className="text-slate-400 text-sm font-medium">Engagement Score</p>
          <p className="text-3xl font-bold text-white mt-1">{data.engagement_score}%</p>
        </div>

        <div className="glass-panel p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700/50">
              <BarChart2 size={20} className={riskCategory === 'High' ? 'text-danger' : riskCategory === 'Medium' ? 'text-warning' : 'text-success'} />
            </div>
            <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${riskColor}`}>
              {riskCategory} Risk
            </span>
          </div>
          <p className="text-slate-400 text-sm font-medium">Dropout Prediction Probability</p>
          <p className="text-3xl font-bold text-white mt-1">{riskScoreRounded}%</p>
        </div>
      </div>

      {/* Analytics & Guidelines */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        
        {/* SHAP Visualization Chart */}
        <div className="lg:col-span-3">
          <div className="glass-panel p-6 h-full">
            <div className="flex items-center gap-2 mb-6">
              <BarChart2 className="text-primary" />
              <h2 className="text-xl font-bold text-white">Factors Impacting My Academic Journey</h2>
            </div>
            
            <p className="text-slate-400 text-sm mb-6">
              This chart uses AI calculations (SHAP values) to show which areas are actively supporting your progress (green bars) versus areas that might need attention (red bars).
            </p>

            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={shapChartData}
                  layout="vertical"
                  margin={{ top: 10, right: 30, left: 40, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                  <XAxis type="number" stroke="#94a3b8" />
                  <YAxis dataKey="factor" type="category" stroke="#94a3b8" />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine x={0} stroke="#475569" strokeWidth={1.5} />
                  <Bar dataKey="value" name="Factor Contribution" radius={[4, 4, 4, 4]}>
                    {shapChartData.map((entry, index) => {
                      const color = entry.raw > 0 ? '#ef4444' : '#10b981';
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div className="flex justify-between items-center text-xs text-slate-400 mt-4 border-t border-slate-800 pt-4">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-success rounded"></span> Supports Stability</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-danger rounded"></span> Adds Academic Risk</span>
            </div>
          </div>
        </div>

        {/* Dynamic Recommendations */}
        <div className="lg:col-span-2">
          <div className="glass-panel p-6 h-full flex flex-col">
            <h2 className="text-xl font-bold text-white mb-4">Recommended Support Activities</h2>
            <p className="text-slate-400 text-sm mb-6">
              Based on your metrics, here are personalized, supportive actions you can take to strengthen your academic success:
            </p>
            
            <div className="space-y-4 flex-grow overflow-y-auto pr-1">
              {getRecommendations().map((rec) => (
                <div 
                  key={rec.id} 
                  className={`p-4 rounded-xl border ${
                    rec.type === 'high' 
                      ? 'bg-danger/5 border-danger/25' 
                      : rec.type === 'medium' 
                      ? 'bg-warning/5 border-warning/25' 
                      : 'bg-success/5 border-success/25'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    {rec.type === 'high' ? (
                      <AlertTriangle size={16} className="text-danger shrink-0" />
                    ) : rec.type === 'medium' ? (
                      <Info size={16} className="text-warning shrink-0" />
                    ) : (
                      <CheckCircle size={16} className="text-success shrink-0" />
                    )}
                    <h3 className="font-bold text-sm text-slate-200">{rec.title}</h3>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{rec.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
