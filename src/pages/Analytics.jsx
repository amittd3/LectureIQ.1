import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, Users, Clock, Target } from "lucide-react";

const monthly = [
  { month: "Jul", attendance: 78 }, { month: "Aug", attendance: 82 }, { month: "Sep", attendance: 80 },
  { month: "Oct", attendance: 88 }, { month: "Nov", attendance: 84 }, { month: "Dec", attendance: 86 },
];
const subjects = [
  { name: "Data Structures", value: 92 }, { name: "Web Tech", value: 88 }, { name: "DBMS", value: 84 },
  { name: "OS", value: 79 }, { name: "Networks", value: 86 },
];
const distribution = [{ name: "Present", value: 86 }, { name: "Absent", value: 8 }, { name: "Late", value: 6 }];
const colors = ["#16a34a", "#ef4444", "#f97316"];

function Analytics() {
  return (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-bold text-slate-800">Lecture Analytics</h2><p className="mt-1 text-sm text-slate-500">Track attendance trends and lecture performance.</p></div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[["Overall Attendance","86%",TrendingUp,"bg-blue-100 text-blue-600"],["Active Students","248",Users,"bg-purple-100 text-purple-600"],["Avg. Duration","52 min",Clock,"bg-orange-100 text-orange-600"],["Completion Rate","92%",Target,"bg-green-100 text-green-600"]].map(([label,value,Icon,color]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><div className={`rounded-lg p-2.5 ${color}`}><Icon size={20}/></div></div><h3 className="mt-3 text-3xl font-bold text-slate-800">{value}</h3></div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2"><h3 className="font-bold text-slate-800">Monthly Attendance Trend</h3><p className="mt-1 text-sm text-slate-500">Average attendance percentage</p><div className="mt-5 h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={monthly}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false}/><YAxis domain={[60,100]} axisLine={false} tickLine={false}/><Tooltip/><Line type="monotone" dataKey="attendance" stroke="#2563eb" strokeWidth={3} dot={{r:4}}/></LineChart></ResponsiveContainer></div></div>
        <div className="rounded-xl border border-slate-200 bg-white p-6"><h3 className="font-bold text-slate-800">Attendance Distribution</h3><div className="mt-4 h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>{distribution.map((entry,i) => <Cell key={entry.name} fill={colors[i]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div><div className="flex justify-center gap-4 text-xs text-slate-500">{distribution.map((item,i) => <span key={item.name} className="flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{background:colors[i]}}/>{item.name}</span>)}</div></div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6"><h3 className="font-bold text-slate-800">Subject-wise Attendance</h3><p className="mt-1 text-sm text-slate-500">Attendance comparison across subjects</p><div className="mt-5 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={subjects} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number" domain={[0,100]} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="name" width={100} axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="value" fill="#2563eb" radius={[0,6,6,0]} barSize={18}/></BarChart></ResponsiveContainer></div></div>
    </div>
  );
}

export default Analytics;