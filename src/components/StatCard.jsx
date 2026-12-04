
function StatCard({ title, value, description, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5">

      <div className="flex items-start justify-between gap-2">

        <p className="pt-1 text-xs font-medium leading-5 text-slate-500 sm:text-sm">
          {title}
        </p>

        <div className={`shrink-0 rounded-xl p-2.5 sm:p-3 ${color}`}>
          <Icon size={20} className="sm:h-[22px] sm:w-[22px]" />
        </div>

      </div>

      <h2 className="mt-3 text-2xl font-bold text-slate-800 sm:mt-4 sm:text-3xl">
        {value}
      </h2>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>

    </div>
  );
}

export default StatCard;

