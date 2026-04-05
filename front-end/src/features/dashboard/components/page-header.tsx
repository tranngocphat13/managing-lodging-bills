import React from "react";

export function PageHeader() {
  return (
    <div className="pt-24 px-8 mb-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-extrabold font-headline tracking-tight text-on-surface">Dashboard</h2>
          <p className="text-on-surface-variant mt-1 font-body">Your operational performance at a glance.</p>
        </div>
        <div className="flex space-x-3">
          <button className="flex items-center px-4 py-2 bg-surface-container-low text-primary font-semibold rounded-lg hover:bg-surface-container-high transition-all font-body text-sm">
            <span className="material-symbols-outlined mr-2 text-lg">filter_list</span>
            Filter
          </button>
          <button className="flex items-center px-5 py-2 bg-gradient-to-r from-primary to-primary-container text-white font-bold rounded-lg shadow-lg shadow-indigo-200 transition-all scale-100 hover:scale-105 active:scale-95 font-body text-sm">
            <span className="material-symbols-outlined mr-2 text-lg">ios_share</span>
            Export
          </button>
        </div>
      </div>
    </div>
  );
}
