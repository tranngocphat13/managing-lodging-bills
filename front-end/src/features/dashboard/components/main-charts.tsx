import React from "react";

export function MainCharts() {
  return (
    <div className="px-8 grid grid-cols-12 gap-6 mb-10">
      <div className="col-span-12 lg:col-span-7 bg-surface-container-lowest p-8 rounded-xl shadow-sm relative overflow-hidden text-on-surface border border-outline-variant/10">
        <div className="flex justify-between items-center mb-10">
          <div>
            <h4 className="text-xl font-bold font-headline">Sales Overview</h4>
            <p className="text-xs text-slate-400 font-medium">Monthly performance analysis</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center text-xs font-semibold"><span className="w-3 h-3 rounded-full bg-primary mr-2"></span>Direct</div>
            <div className="flex items-center text-xs font-semibold"><span className="w-3 h-3 rounded-full bg-secondary mr-2"></span>Organic</div>
          </div>
        </div>
        <div className="h-64 flex items-end justify-between space-x-3 px-2">
          {[
            { label: 'JAN', p: 'h-24', s: 'h-12' },
            { label: 'FEB', p: 'h-32', s: 'h-16' },
            { label: 'MAR', p: 'h-28', s: 'h-8' },
            { label: 'APR', p: 'h-40', s: 'h-20' },
            { label: 'MAY', p: 'h-36', s: 'h-14' },
            { label: 'JUN', p: 'h-44', s: 'h-18' },
          ].map((m) => (
            <div key={m.label} className="flex flex-col flex-1 space-y-1 group relative">
              <div className={`w-full bg-secondary group-hover:brightness-110 ${m.s} rounded-t-sm opacity-80 transition-all`}></div>
              <div className={`w-full bg-primary group-hover:brightness-110 ${m.p} rounded-b-sm transition-all`}></div>
              <span className="text-[10px] text-center font-bold text-slate-400 mt-2">{m.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-12 lg:col-span-5 bg-gradient-to-br from-indigo-700 to-indigo-900 p-8 rounded-xl shadow-xl text-white relative overflow-hidden">
        <div className="relative z-10">
          <h4 className="text-xl font-bold font-headline">Total Subscriber</h4>
          <p className="text-indigo-200 text-xs font-medium mb-4">Growth over last 6 months</p>
          <div className="flex items-baseline space-x-2">
            <span className="text-4xl font-extrabold font-headline">84,231</span>
            <span className="text-sm font-bold text-secondary-fixed">+15.2%</span>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 w-full opacity-30">
          <svg className="w-full h-40" viewBox="0 0 400 150">
            <path d="M0,150 L0,80 C50,100 80,40 130,60 C180,80 220,10 280,30 C340,50 370,10 400,0 L400,150 Z" fill="rgba(255,255,255,0.2)"></path>
          </svg>
        </div>
      </div>
    </div>
  );
}
