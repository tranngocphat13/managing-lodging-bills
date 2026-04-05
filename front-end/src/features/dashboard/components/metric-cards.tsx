import React from "react";

export function MetricCards() {
  return (
    <div className="px-8 grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-outline-variant/10">
        <div className="flex justify-between items-start mb-4">
          <div className="p-2 bg-primary/10 rounded-lg">
            <span className="material-symbols-outlined text-primary">visibility</span>
          </div>
          <div className="flex items-center text-secondary font-bold text-sm bg-secondary-container/20 px-2 py-1 rounded-full">
            <span className="material-symbols-outlined text-xs mr-1">trending_up</span>
            12.4%
          </div>
        </div>
        <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider font-headline">Page Views</p>
        <h3 className="text-3xl font-extrabold font-headline mt-1">428.1k</h3>
      </div>
      
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-outline-variant/10">
        <div className="flex justify-between items-start mb-4">
          <div className="p-2 bg-secondary/10 rounded-lg">
            <span className="material-symbols-outlined text-secondary">payments</span>
          </div>
          <div className="flex items-center text-secondary font-bold text-sm bg-secondary-container/20 px-2 py-1 rounded-full">
            <span className="material-symbols-outlined text-xs mr-1">trending_up</span>
            8.2%
          </div>
        </div>
        <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider font-headline">Total Revenue</p>
        <h3 className="text-3xl font-extrabold font-headline mt-1">$1.2M</h3>
      </div>
      
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-outline-variant/10">
        <div className="flex justify-between items-start mb-4">
          <div className="p-2 bg-tertiary/10 rounded-lg">
            <span className="material-symbols-outlined text-tertiary">timer</span>
          </div>
          <div className="flex items-center text-error font-bold text-sm bg-error-container/20 px-2 py-1 rounded-full">
            <span className="material-symbols-outlined text-xs mr-1">trending_down</span>
            4.3%
          </div>
        </div>
        <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider font-headline">Bounce Rate</p>
        <h3 className="text-3xl font-extrabold font-headline mt-1">24.8%</h3>
      </div>
    </div>
  );
}
