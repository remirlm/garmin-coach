import React, { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, Heart, TrendingUp, Calendar, Target, Zap, LogIn, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

const RunningCoachDashboard = () => {
  const [garminData, setGarminData] = useState([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [goal, setGoal] = useState({ distance: 10, weeks: 12, targetTime: 50 });
  const [trainingPlan, setTrainingPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('setup');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const syncFromGarmin = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/sync-garmin');
      const data = await response.json();
      
      if (data.success && data.activities) {
        setGarminData(data.activities);
        setIsAuthenticated(true);
        setSuccess(`✓ Synced ${data.activities.length} activities from Garmin Connect`);
        setActiveTab('overview');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        throw new Error(data.error || 'Failed to sync activities');
      }
    } catch (err) {
      console.error('Sync error:', err);
      setError('Failed to sync with Garmin Connect. Make sure your credentials are set in Vercel environment variables.');
    } finally {
      setLoading(false);
    }
  };

  const loadDemoData = () => {
    const demoData = [
      { date: '2026-01-04', distance: 5.2, duration: 28, avgHR: 152, avgPace: 5.38, calories: 420, elevationGain: 45 },
      { date: '2026-01-06', distance: 8.0, duration: 46, avgHR: 158, avgPace: 5.75, calories: 640, elevationGain: 78 },
      { date: '2026-01-08', distance: 6.5, duration: 34, avgHR: 155, avgPace: 5.23, calories: 520, elevationGain: 52 },
      { date: '2026-01-10', distance: 10.0, duration: 56, avgHR: 162, avgPace: 5.60, calories: 780, elevationGain: 105 },
      { date: '2026-01-02', distance: 4.8, duration: 26, avgHR: 148, avgPace: 5.42, calories: 390, elevationGain: 35 },
      { date: '2025-12-30', distance: 7.2, duration: 40, avgHR: 156, avgPace: 5.56, calories: 580, elevationGain: 62 },
    ];
    setGarminData(demoData);
    setIsAuthenticated(true);
    setSuccess('✓ Demo data loaded');
    setActiveTab('overview');
    setTimeout(() => setSuccess(''), 3000);
  };

  const generateTrainingPlan = async () => {
    if (garminData.length === 0) {
      setError('Please load demo data first');
      return;
    }

    setLoading(true);
    setError('');

    const currentStats = {
      avgDistance: (garminData.reduce((sum, d) => sum + parseFloat(d.distance), 0) / garminData.length).toFixed(1),
      avgPace: (garminData.reduce((sum, d) => sum + parseFloat(d.avgPace), 0) / garminData.length).toFixed(2),
      avgHR: Math.round(garminData.reduce((sum, d) => sum + d.avgHR, 0) / garminData.length),
      weeklyMileage: garminData.reduce((sum, d) => sum + parseFloat(d.distance), 0).toFixed(1),
    };

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: `You are an expert running coach. Create a detailed ${goal.weeks}-week training plan for a ${goal.distance}km race with target time ${goal.targetTime} minutes.

Current Performance: Average distance ${currentStats.avgDistance}km, pace ${currentStats.avgPace} min/km, HR ${currentStats.avgHR} bpm.
Target race pace: ${(goal.targetTime / goal.distance).toFixed(2)} min/km

Respond ONLY with valid JSON (no markdown):
{
  "weeks": [
    {
      "week": 1,
      "focus": "Base Building",
      "totalDistance": 25,
      "sessions": [
        {"day": "Monday", "type": "Easy Run", "distance": 5, "pace": "easy", "notes": "Recovery pace"},
        {"day": "Wednesday", "type": "Tempo Run", "distance": 7, "pace": "moderate", "notes": "20min threshold"},
        {"day": "Friday", "type": "Intervals", "distance": 6, "pace": "hard", "notes": "6x800m"},
        {"day": "Sunday", "type": "Long Run", "distance": 10, "pace": "easy", "notes": "Build endurance"}
      ]
    }
  ],
  "keyAdvice": ["Increase weekly mileage by 10%", "Include rest days", "Stay consistent"]
}`
          }]
        })
      });

      const data = await response.json();
      const aiResponse = data.content.find(c => c.type === 'text')?.text || '';
      const cleanedResponse = aiResponse.replace(/```json|```/g, '').trim();
      const plan = JSON.parse(cleanedResponse);
      
      setTrainingPlan(plan);
      setSuccess('✓ Training plan generated!');
      setActiveTab('training');
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error generating plan:', error);
      setError('Failed to generate training plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ icon: Icon, title, value, subtitle, color }) => (
    <div style={{ 
      backgroundColor: 'white', 
      borderRadius: '8px', 
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
      padding: '24px',
      borderLeft: `4px solid ${color}`
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <Icon style={{ width: '20px', height: '20px', color }} />
        <h3 style={{ fontSize: '14px', fontWeight: '500', color: '#4b5563' }}>{title}</h3>
      </div>
      <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827' }}>{value}</p>
      {subtitle && <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>{subtitle}</p>}
    </div>
  );

  const currentWeekStats = garminData.length > 0 ? {
    totalDistance: garminData.reduce((sum, d) => sum + parseFloat(d.distance), 0).toFixed(1),
    avgPace: (garminData.reduce((sum, d) => sum + parseFloat(d.avgPace), 0) / garminData.length).toFixed(2),
    avgHR: Math.round(garminData.reduce((sum, d) => sum + d.avgHR, 0) / garminData.length),
    totalCalories: garminData.reduce((sum, d) => sum + d.calories, 0)
  } : { totalDistance: 0, avgPace: 0, avgHR: 0, totalCalories: 0 };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', padding: '24px' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h1 style={{ fontSize: '30px', fontWeight: 'bold', color: '#111827', marginBottom: '8px' }}>
                AI Running Coach
              </h1>
              <p style={{ color: '#6b7280' }}>Powered by your Garmin data</p>
            </div>
            {isAuthenticated && (
              <button
                onClick={syncFromGarmin}
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#2563eb',
                  color: 'white',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontWeight: '500',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.6 : 1
                }}
              >
                <RefreshCw style={{ width: '16px', height: '16px' }} className={loading ? 'animate-spin' : ''} />
                {loading ? 'Syncing...' : 'Sync Now'}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div style={{ 
            marginBottom: '24px', 
            backgroundColor: '#fef2f2', 
            border: '1px solid #fecaca', 
            borderRadius: '8px', 
            padding: '16px',
            display: 'flex',
            gap: '12px'
          }}>
            <AlertCircle style={{ width: '20px', height: '20px', color: '#dc2626', flexShrink: 0 }} />
            <p style={{ fontSize: '14px', color: '#991b1b' }}>{error}</p>
          </div>
        )}

        {success && (
          <div style={{ 
            marginBottom: '24px', 
            backgroundColor: '#f0fdf4', 
            border: '1px solid #bbf7d0', 
            borderRadius: '8px', 
            padding: '16px',
            display: 'flex',
            gap: '12px'
          }}>
            <CheckCircle style={{ width: '20px', height: '20px', color: '#16a34a' }} />
            <p style={{ fontSize: '14px', color: '#166534' }}>{success}</p>
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid #e5e7eb' }}>
          {['setup', 'overview', 'training', 'analytics'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '8px 16px',
                fontWeight: '500',
                textTransform: 'capitalize',
                backgroundColor: 'transparent',
                border: 'none',
                color: activeTab === tab ? '#2563eb' : '#6b7280',
                borderBottom: activeTab === tab ? '2px solid #2563eb' : 'none',
                cursor: 'pointer'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'setup' && (
          <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
              <LogIn style={{ width: '24px', height: '24px', color: '#2563eb' }} />
              <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827' }}>Sync with Garmin Connect</h2>
            </div>
            
            <div style={{ 
              backgroundColor: '#eff6ff', 
              border: '1px solid #bfdbfe', 
              borderRadius: '8px', 
              padding: '24px',
              marginBottom: '24px'
            }}>
              <h3 style={{ fontWeight: 'bold', color: '#1e3a8a', marginBottom: '12px' }}>🔐 One-Time Setup Required</h3>
              <p style={{ fontSize: '14px', color: '#1e40af', marginBottom: '12px' }}>
                To enable automatic sync, add your Garmin credentials to Vercel (one time only):
              </p>
              <ol style={{ fontSize: '14px', color: '#1e40af', paddingLeft: '20px', margin: 0 }}>
                <li style={{ marginBottom: '8px' }}>Go to your Vercel dashboard</li>
                <li style={{ marginBottom: '8px' }}>Open your project → Settings → Environment Variables</li>
                <li style={{ marginBottom: '8px' }}>Add: <code style={{ backgroundColor: '#dbeafe', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>GARMIN_EMAIL</code> = your Garmin email</li>
                <li style={{ marginBottom: '8px' }}>Add: <code style={{ backgroundColor: '#dbeafe', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>GARMIN_PASSWORD</code> = your Garmin password</li>
                <li>Click "Redeploy" in the Deployments tab</li>
              </ol>
            </div>

            <button
              onClick={syncFromGarmin}
              disabled={loading}
              style={{
                width: '100%',
                backgroundColor: loading ? '#9ca3af' : '#2563eb',
                color: 'white',
                padding: '12px',
                borderRadius: '6px',
                fontWeight: '500',
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontSize: '16px',
                marginBottom: '16px'
              }}
            >
              {loading ? 'Syncing with Garmin Connect...' : '🔄 Sync My Activities Now'}
            </button>

            <div style={{ position: 'relative', marginBottom: '24px' }}>
              <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', backgroundColor: '#e5e7eb' }} />
              <div style={{ position: 'relative', textAlign: 'center' }}>
                <span style={{ backgroundColor: 'white', padding: '0 16px', color: '#6b7280', fontSize: '14px' }}>
                  or try demo first
                </span>
              </div>
            </div>

            <button
              onClick={loadDemoData}
              style={{
                width: '100%',
                backgroundColor: '#16a34a',
                color: 'white',
                padding: '12px',
                borderRadius: '6px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              Try with Demo Data
            </button>
          </div>
        )}

        {activeTab === 'overview' && garminData.length > 0 && (
          <>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
              gap: '24px', 
              marginBottom: '32px' 
            }}>
              <StatCard
                icon={Activity}
                title="Total Distance"
                value={`${currentWeekStats.totalDistance} km`}
                subtitle={`${garminData.length} runs`}
                color="#3b82f6"
              />
              <StatCard
                icon={Zap}
                title="Avg Pace"
                value={`${currentWeekStats.avgPace}`}
                subtitle="min/km"
                color="#10b981"
              />
              <StatCard
                icon={Heart}
                title="Avg Heart Rate"
                value={`${currentWeekStats.avgHR}`}
                subtitle="bpm"
                color="#ef4444"
              />
              <StatCard
                icon={TrendingUp}
                title="Calories Burned"
                value={currentWeekStats.totalCalories}
                subtitle="Total"
                color="#f59e0b"
              />
            </div>

            <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '24px', marginBottom: '32px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Target style={{ width: '20px', height: '20px', color: '#2563eb' }} />
                <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827' }}>Race Goal</h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '4px' }}>
                    Distance (km)
                  </label>
                  <input
                    type="number"
                    value={goal.distance}
                    onChange={(e) => setGoal({ ...goal, distance: parseInt(e.target.value) })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '4px' }}>
                    Weeks to Train
                  </label>
                  <input
                    type="number"
                    value={goal.weeks}
                    onChange={(e) => setGoal({ ...goal, weeks: parseInt(e.target.value) })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '4px' }}>
                    Target Time (min)
                  </label>
                  <input
                    type="number"
                    value={goal.targetTime}
                    onChange={(e) => setGoal({ ...goal, targetTime: parseInt(e.target.value) })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                  />
                </div>
              </div>
              <button
                onClick={generateTrainingPlan}
                disabled={loading}
                style={{
                  width: '100%',
                  backgroundColor: loading ? '#9ca3af' : '#2563eb',
                  color: 'white',
                  padding: '12px',
                  borderRadius: '6px',
                  fontWeight: '500',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '16px'
                }}
              >
                {loading ? 'Generating AI Training Plan...' : 'Generate Personalized Training Plan'}
              </button>
            </div>

            <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '24px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', marginBottom: '16px' }}>Recent Activity</h2>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={garminData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="distance" stroke="#3b82f6" name="Distance (km)" strokeWidth={2} />
                  <Line type="monotone" dataKey="avgPace" stroke="#10b981" name="Pace (min/km)" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}

        {activeTab === 'overview' && garminData.length === 0 && (
          <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '48px', textAlign: 'center' }}>
            <Activity style={{ width: '64px', height: '64px', color: '#9ca3af', margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', marginBottom: '8px' }}>No Data Yet</h3>
            <p style={{ color: '#6b7280', marginBottom: '24px' }}>Sync your Garmin data in the Setup tab to get started</p>
            <button
              onClick={() => setActiveTab('setup')}
              style={{
                backgroundColor: '#2563eb',
                color: 'white',
                padding: '8px 24px',
                borderRadius: '6px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Go to Setup
            </button>
          </div>
        )}

        {activeTab === 'training' && trainingPlan && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ 
              background: 'linear-gradient(to right, #2563eb, #1d4ed8)', 
              borderRadius: '8px', 
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
              padding: '24px', 
              color: 'white' 
            }}>
              <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>
                Your {goal.weeks}-Week Training Plan
              </h2>
              <p style={{ color: '#dbeafe' }}>
                Goal: {goal.distance}km in {goal.targetTime} minutes ({(goal.targetTime / goal.distance).toFixed(2)} min/km pace)
              </p>
            </div>

            {trainingPlan.keyAdvice && (
              <div style={{ backgroundColor: '#fefce8', border: '1px solid #fef08a', borderRadius: '8px', padding: '24px' }}>
                <h3 style={{ fontWeight: 'bold', color: '#713f12', marginBottom: '12px' }}>🎯 Coach's Advice</h3>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  {trainingPlan.keyAdvice.map((advice, idx) => (
                    <li key={idx} style={{ color: '#854d0e', marginBottom: '8px' }}>{advice}</li>
                  ))}
                </ul>
              </div>
            )}

            {trainingPlan.weeks.map((week) => (
              <div key={week.week} style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#111827' }}>Week {week.week}</h3>
                  <span style={{ 
                    padding: '4px 12px', 
                    backgroundColor: '#dbeafe', 
                    color: '#1e40af', 
                    borderRadius: '999px', 
                    fontSize: '14px', 
                    fontWeight: '500' 
                  }}>
                    {week.focus}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
                  {week.sessions.map((session, idx) => (
                    <div key={idx} style={{ 
                      border: '1px solid #e5e7eb', 
                      borderRadius: '8px', 
                      padding: '16px',
                      transition: 'border-color 0.2s'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontWeight: '500', color: '#111827' }}>{session.day}</span>
                        <span style={{ fontSize: '14px', color: '#6b7280' }}>{session.distance}km</span>
                      </div>
                      <p style={{ color: '#2563eb', fontWeight: '500', marginBottom: '4px' }}>{session.type}</p>
                      {session.pace && <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Pace: {session.pace}</p>}
                      <p style={{ fontSize: '14px', color: '#6b7280' }}>{session.notes}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'training' && !trainingPlan && (
          <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '48px', textAlign: 'center' }}>
            <Calendar style={{ width: '64px', height: '64px', color: '#9ca3af', margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', marginBottom: '8px' }}>No Training Plan Yet</h3>
            <p style={{ color: '#6b7280', marginBottom: '24px' }}>
              Set your race goal in the Overview tab and generate your AI training plan
            </p>
            <button
              onClick={() => setActiveTab('overview')}
              style={{
                backgroundColor: '#2563eb',
                color: 'white',
                padding: '8px 24px',
                borderRadius: '6px',
                fontWeight: '500',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Go to Overview
            </button>
          </div>
        )}

        {activeTab === 'analytics' && garminData.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '24px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', marginBottom: '16px' }}>Heart Rate Analysis</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={garminData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="avgHR" fill="#ef4444" name="Avg Heart Rate (bpm)" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '24px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', marginBottom: '16px' }}>Training Load</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={garminData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="calories" fill="#f59e0b" name="Calories Burned" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RunningCoachDashboard;