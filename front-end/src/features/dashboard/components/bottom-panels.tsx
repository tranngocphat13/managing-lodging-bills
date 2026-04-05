import React from "react";

export function BottomPanels() {
  return (
    <div className="px-8 grid grid-cols-12 gap-6">
      <div className="col-span-12 lg:col-span-4 bg-surface-container-lowest p-8 rounded-xl shadow-sm border border-outline-variant/10">
        <h4 className="text-lg font-bold font-headline mb-6 text-on-surface">Sales Distribution</h4>
        <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="96" cy="96" fill="none" r="80" stroke="#e6eeff" strokeWidth="12"></circle>
            <circle cx="96" cy="96" fill="none" r="80" stroke="#4648d4" strokeDasharray="502" strokeDashoffset="150" strokeLinecap="round" strokeWidth="12"></circle>
            <circle cx="96" cy="96" fill="none" r="80" stroke="#006b5f" strokeDasharray="502" strokeDashoffset="400" strokeLinecap="round" strokeWidth="12"></circle>
          </svg>
          <div className="absolute text-center">
            <p className="text-2xl font-black font-headline text-on-surface">100%</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase">Total</p>
          </div>
        </div>
        <div className="mt-8 space-y-3">
          <div className="flex justify-between items-center text-on-surface">
            <div className="flex items-center text-xs font-semibold"><span className="w-2 h-2 rounded-full bg-primary mr-2"></span>North America</div>
            <span className="text-xs font-bold">54%</span>
          </div>
          <div className="flex justify-between items-center text-on-surface">
            <div className="flex items-center text-xs font-semibold"><span className="w-2 h-2 rounded-full bg-secondary mr-2"></span>Europe</div>
            <span className="text-xs font-bold">28%</span>
          </div>
          <div className="flex justify-between items-center text-on-surface">
            <div className="flex items-center text-xs font-semibold"><span className="w-2 h-2 rounded-full bg-slate-200 mr-2"></span>Others</div>
            <span className="text-xs font-bold">18%</span>
          </div>
        </div>
      </div>

      <div className="col-span-12 lg:col-span-8 bg-surface-container-lowest p-8 rounded-xl shadow-sm border border-outline-variant/10 text-on-surface">
        <div className="flex justify-between items-center mb-8">
          <h4 className="text-lg font-bold font-headline">List of Integration</h4>
          <button className="text-primary text-xs font-bold flex items-center hover:underline">
            View All <span className="material-symbols-outlined text-sm ml-1">chevron_right</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-widest font-headline">Application</th>
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-widest font-headline">Type</th>
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-widest font-headline text-center">Rate</th>
                <th className="pb-4 text-xs font-bold text-slate-400 uppercase tracking-widest font-headline text-right">Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              <tr className="hover:bg-slate-50 transition-colors">
                <td className="py-4">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center mr-3">
                      <span className="material-symbols-outlined text-indigo-600">account_balance</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold font-headline">Stripe</p>
                      <p className="text-[10px] text-slate-400">Connected since Feb 2023</p>
                    </div>
                  </div>
                </td>
                <td className="py-4">
                  <span className="text-xs font-semibold px-2 py-1 bg-secondary-container/20 text-on-secondary-container rounded-md">Payment Gateway</span>
                </td>
                <td className="py-4 text-center">
                  <div className="flex items-center justify-center space-x-1 text-yellow-500">
                    <span className="material-symbols-outlined text-sm" style={{fontVariationSettings: "'FILL' 1"}}>star</span>
                    <span className="text-xs font-bold text-on-surface">4.8</span>
                  </div>
                </td>
                <td className="py-4 text-right">
                  <p className="text-sm font-bold font-headline text-primary">$42,500.00</p>
                </td>
              </tr>
              {/* ... other rows */}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
