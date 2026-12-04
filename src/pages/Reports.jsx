import { FileText, Download, CalendarDays, Users, Clock, Printer } from "lucide-react";

const reports = [
  { title:"Monthly Attendance Summary", description:"Student attendance by lecture and subject.", date:"Generated 04 Dec 2026", icon:Users, color:"bg-blue-100 text-blue-600" },
  { title:"Lecture Activity Report", description:"Completed, delayed and cancelled sessions.", date:"Generated 02 Dec 2026", icon:Clock, color:"bg-orange-100 text-orange-600" },
  { title:"Student Performance Report", description:"Attendance and engagement summary.", date:"Generated 28 Nov 2026", icon:FileText, color:"bg-purple-100 text-purple-600" },
  { title:"Semester Summary", description:"Department-wide semester overview.", date:"Generated 20 Nov 2026", icon:CalendarDays, color:"bg-green-100 text-green-600" },
];

function Reports() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h2 className="text-2xl font-bold text-slate-800">Reports</h2><p className="mt-1 text-sm text-slate-500">Generate and download lecture monitoring reports.</p></div><button onClick={() => window.print()} className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Printer size={17}/> Print Reports</button></div>
      <div className="grid gap-5 md:grid-cols-2">
        {reports.map(({title,description,date,icon:Icon,color}) => (
          <div key={title} className="rounded-xl border border-slate-200 bg-white p-6"><div className="flex items-start gap-4"><div className={`rounded-xl p-3 ${color}`}><Icon size={22}/></div><div className="min-w-0 flex-1"><h3 className="font-bold text-slate-800">{title}</h3><p className="mt-2 text-sm text-slate-500">{description}</p><p className="mt-3 text-xs text-slate-400">{date}</p></div></div><button onClick={() => window.print()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download size={17}/> Download Report</button></div>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6"><h3 className="font-bold text-slate-800">Generate Custom Report</h3><div className="mt-5 grid gap-4 sm:grid-cols-3"><div><label className="mb-2 block text-sm font-medium text-slate-600">Report Type</label><select className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"><option>Attendance Summary</option><option>Lecture Activity</option><option>Student Performance</option></select></div><div><label className="mb-2 block text-sm font-medium text-slate-600">From</label><input type="date" className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"/></div><div><label className="mb-2 block text-sm font-medium text-slate-600">To</label><input type="date" className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"/></div></div><button onClick={() => window.print()} className="mt-5 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">Generate Report</button></div>
    </div>
  );
}

export default Reports;