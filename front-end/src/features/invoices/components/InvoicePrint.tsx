'use client'

import type { Invoice } from './InvoiceList'
import { useLanguage } from '@/hooks/useLanguage'
import { useEffect, useState, useRef } from 'react'
import { settingsService, type Settings } from '@/features/settings/services/settingsService'

type Props = {
  invoice: Invoice
  onClose?: () => void
  onPrint?: () => void
}

export function InvoicePrint({ invoice, onClose, onPrint }: Props) {
  const { language } = useLanguage()
  const isVi = language === 'vi'
  const day = new Date().getDate()
  const month = new Date().getMonth() + 1
  const year = new Date().getFullYear()
  
  const isPaid = invoice.trang_thai === 'paid'
  const [settings, setSettings] = useState<Settings | null>(null)
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    settingsService.getSettings().then(setSettings)
  }, [])

  const tenantName = invoice.rooms?.tenants?.find(t => !t.da_roi_di)?.ho_ten || 
                     (isVi ? `Khách thuê ${invoice.rooms?.ma_phong}` : `Tenant ${invoice.rooms?.ma_phong}`)

  const don_gia_dien = (invoice as any).don_gia_dien || 3500
  const don_gia_nuoc = (invoice as any).don_gia_nuoc || 15000

  // Dictionary for dynamic language switching
  const t = {
    title: isVi ? 'HOÁ ĐƠN DỊCH VỤ' : 'SERVICE INVOICE',
    no: isVi ? 'Số' : 'No',
    phone: isVi ? 'SĐT' : 'Tel',
    address: isVi ? 'Địa chỉ' : 'Addr',
    deposit: isVi ? 'Tiền cọc' : 'Security Deposit',
    room_no: isVi ? 'Phòng số' : 'Room No',
    rent_period: isVi ? 'Kỳ thanh toán từ ngày' : 'Billing period from',
    to_date: isVi ? 'đến ngày' : 'to',
    elec_box: isVi ? 'ĐIỆN' : 'ELEC',
    water_box: isVi ? 'NƯỚC' : 'WATER',
    old_val: isVi ? 'Số cũ' : 'Old val',
    new_val: isVi ? 'Số mới' : 'New val',
    usage_kw: isVi ? 'Số tiêu thụ (KW)' : 'Usage (KW)',
    usage_cbm: isVi ? 'Số tiêu thụ (M3)' : 'Usage (M3)',
    rate: isVi ? 'Đơn giá' : 'Rate',
    amount: isVi ? 'Thành tiền' : 'Amount',
    extra_fees: isVi ? 'PHỤ PHÍ' : 'EXTRA FEES',
    total_payment: isVi ? 'TỔNG CỘNG' : 'GRAND TOTAL',
    rules: [
      isVi ? 'Thanh toán định kỳ trước ngày 05 hằng tháng.' : 'Monthly payment due by the 5th.',
      isVi ? 'Báo trước ít nhất 2 tuần khi trả phòng.' : 'Notify 2 weeks before move-out.',
    ]
  }

  // REFINED PRINT LOGIC FOR SINGLE PAGE FIT
  const handlePrint = () => {
    if (!printRef.current) return
    const content = printRef.current.innerHTML
    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Invoice - ${invoice.rooms?.ma_phong}</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap" rel="stylesheet">
            <style>
              body { font-family: 'Inter', sans-serif; background: white !important; -webkit-print-color-adjust: exact; padding: 0 !important; margin: 0 !important; }
              #print-container { width: 21cm; margin: 0 auto; min-height: 29.7cm; padding: 1.5cm; }
              @page { margin: 0; size: A4; }
              .invoice-body { scale: 0.91; transform-origin: top center; page-break-after: always; }
              table, th, td { border: 2px solid #e11d48 !important; }
              .dotted-info { border-bottom: 2px dotted #e11d48; flex-grow: 1; margin-bottom: 3px; opacity: 0.4; }
            </style>
          </head>
          <body>
            <div id="print-container" class="invoice-body">
              ${content}
            </div>
            <script>
              window.onload = function() {
                setTimeout(() => {
                  window.print();
                  window.close();
                }, 500);
              };
            </script>
          </body>
        </html>
      `)
      printWindow.document.close()
    }
  }

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-md flex flex-col items-center py-6 overflow-y-auto">
      
      {/* TOOLBAR */}
      <div className="w-full max-w-[21cm] mb-4 flex justify-between px-4">
        <button onClick={onClose} className="flex items-center gap-2 text-white/50 hover:text-white transition-all font-black text-xs uppercase tracking-widest">
           <span className="material-symbols-outlined text-sm">arrow_back</span>
           QUAY LẠI
        </button>
        <button 
           onClick={handlePrint}
           className="flex items-center gap-2 px-6 py-2.5 bg-rose-600 text-white rounded-xl font-black shadow-2xl hover:bg-rose-700 transition-all text-xs uppercase"
         >
           <span className="material-symbols-outlined text-lg">print</span>
           {isVi ? 'Xác nhận In (1 Trang)' : 'Confirm Print (1 Page)'}
        </button>
      </div>

      {/* COMPACT UI REDESIGN FOR SINGLE PAGE COMPLIANCE */}
      <div ref={printRef} className="bg-white p-10 w-full max-w-[21cm] shadow-2xl text-slate-800 flex flex-col h-fit overflow-hidden">
          
          <div className="flex justify-between items-start mb-8">
            <div className="text-rose-600">
               <div className="flex items-center gap-3">
                  <div className="border-2 border-rose-600 p-1.5 rounded-xl">
                    <span className="material-symbols-outlined text-3xl leading-none">home_work</span>
                  </div>
                  <h1 className="text-3xl font-black uppercase tracking-tighter leading-none">
                    {settings?.brand_name || 'NEXUS HOME'}
                  </h1>
               </div>
            </div>
            <div className="text-right text-rose-600">
               <h2 className="text-2xl font-black uppercase tracking-tight mb-1 underline decoration-2 underline-offset-4">
                 {t.title}
               </h2>
               <div className="text-[10px] font-bold">
                  <p>{t.no}: <span className="font-black italic text-base tracking-[3px]">#{invoice.id.slice(-5).toUpperCase()}</span></p>
                  <div className="opacity-80 pt-1 flex flex-col items-end">
                    <p>{t.phone}: {settings?.phone || '000 000 000'}</p>
                    <p className="max-w-[200px] text-right">{t.address}: {settings?.address || 'Admin Address'}</p>
                  </div>
               </div>
            </div>
          </div>

          <div className="space-y-4 mb-8 text-[11px] font-black text-rose-600 uppercase italic">
             <div className="flex items-center gap-2">
                <span>{isVi ? 'Khách hàng' : 'Tenant'}:</span>
                <span className="text-lg font-black text-slate-900 not-italic uppercase">{tenantName}</span>
                <div className="dotted-info"></div>
             </div>
             
             <div className="flex gap-8">
                <div className="flex grow items-center gap-2">
                   <span>{t.deposit}:</span>
                   <span className="text-slate-900 not-italic">0 <span className="text-[9px]">đ</span></span>
                   <div className="dotted-info"></div>
                </div>
                <div className="flex grow items-center gap-2">
                   <span>{t.room_no}:</span>
                   <span className="text-lg text-slate-900 not-italic italic underline">{invoice.rooms?.ma_phong}</span>
                   <div className="dotted-info"></div>
                </div>
             </div>

             <div className="flex items-center gap-2">
                <span>{t.rent_period}:</span>
                <span className="text-slate-900 not-italic">01/{month}/{year}</span>
                <div className="dotted-info"></div>
                <span>{t.to_date}:</span>
                <span className="text-slate-900 not-italic">30/{month}/{year}</span>
                <div className="dotted-info"></div>
             </div>
          </div>

          <div className="space-y-8 mb-8">
             {/* COMPACT ELECTRICITY */}
             <div>
                <div className="inline-block px-6 py-1 bg-white border-2 border-rose-600 border-b-0 rounded-t-xl font-black text-rose-600 ml-4 text-[11px] italic z-10 relative">
                  {t.elec_box}
                </div>
                <table className="w-full border-2 border-rose-600 -mt-[2px]">
                   <thead>
                      <tr className="bg-rose-50 text-rose-600 font-black text-[9px] uppercase text-center">
                         <th className="py-2 px-3 border-2 border-rose-600">{t.old_val}</th>
                         <th className="py-2 px-3 border-2 border-rose-600">{t.new_val}</th>
                         <th className="py-2 px-3 border-2 border-rose-600">{t.usage_kw}</th>
                         <th className="py-2 px-3 border-2 border-rose-600">{t.rate}</th>
                         <th className="py-2 px-3 border-2 border-rose-600 bg-rose-600 text-white">{t.amount}</th>
                      </tr>
                   </thead>
                   <tbody className="text-center font-black text-slate-900 text-sm">
                      <tr>
                         <td className="py-3 border-2 border-rose-600 text-slate-900">{(invoice.chi_so_dien_cu || 0)}</td>
                         <td className="py-3 border-2 border-rose-600 text-slate-900">{(invoice.chi_so_dien_moi || 0)}</td>
                         <td className="py-3 border-2 border-rose-600 text-xl font-black">{(invoice.so_dien_dung || 0)}</td>
                         <td className="py-3 border-2 border-rose-600 font-mono italic">{(don_gia_dien).toLocaleString()}</td>
                         <td className="py-3 border-2 border-rose-600 text-2xl font-black">{(invoice.tien_dien || 0).toLocaleString()}</td>
                      </tr>
                   </tbody>
                </table>
             </div>

             {/* COMPACT WATER */}
             <div>
                <div className="inline-block px-6 py-1 bg-white border-2 border-rose-600 border-b-0 rounded-t-xl font-black text-rose-600 ml-4 text-[11px] italic z-10 relative">
                  {t.water_box}
                </div>
                <table className="w-full border-2 border-rose-600 -mt-[2px]">
                   <thead>
                      <tr className="bg-rose-50 text-rose-600 font-black text-[9px] uppercase text-center">
                         <th className="py-2 px-3 border-2 border-rose-600">{t.old_val}</th>
                         <th className="py-2 px-3 border-2 border-rose-600">{t.new_val}</th>
                         <th className="py-2 px-3 border-2 border-rose-600">{t.usage_cbm}</th>
                         <th className="py-2 px-3 border-2 border-rose-600">{t.rate}</th>
                         <th className="py-2 px-3 border-2 border-rose-600 bg-rose-600 text-white">{t.amount}</th>
                      </tr>
                   </thead>
                   <tbody className="text-center font-black text-slate-900 text-sm">
                      <tr>
                         <td className="py-3 border-2 border-rose-600 text-slate-900">{(invoice.chi_so_nuoc_cu || 0)}</td>
                         <td className="py-3 border-2 border-rose-600 text-slate-900">{(invoice.chi_so_nuoc_moi || 0)}</td>
                         <td className="py-3 border-2 border-rose-600 text-xl font-black">{(invoice.so_nuoc_dung || 0)}</td>
                         <td className="py-3 border-2 border-rose-600 font-mono italic">{(don_gia_nuoc).toLocaleString()}</td>
                         <td className="py-3 border-2 border-rose-600 text-2xl font-black">{(invoice.tien_nuoc || 0).toLocaleString()}</td>
                      </tr>
                   </tbody>
                </table>
             </div>
          </div>

          <div className="flex justify-between items-start gap-10 mt-auto">
             <div className="w-[45%]">
                <div className="inline-block px-4 py-1 bg-white border-2 border-rose-600 border-b-0 rounded-t-lg font-black text-rose-600 ml-2 text-[10px] italic z-10 relative">
                  {t.extra_fees}
                </div>
                <table className="w-full border-2 border-rose-600 font-black text-[10px] uppercase -mt-[1px]">
                   <tbody>
                      <tr className="border-2 border-rose-600">
                         <td className="p-2 bg-rose-50 text-rose-600">{isVi ? 'Rác' : 'Garbage'}</td>
                         <td className="p-2 text-right">{(invoice.tien_rac || 0).toLocaleString()}</td>
                      </tr>
                      <tr className="border-2 border-rose-600">
                         <td className="p-2 bg-rose-50 text-rose-600">Wifi / Net</td>
                         <td className="p-2 text-right">{(invoice.tien_internet || 0).toLocaleString()}</td>
                      </tr>
                      <tr className="border-2 border-rose-600">
                         <td className="p-2 bg-rose-50 text-rose-600">{isVi ? 'Phí khác' : 'Fees'}</td>
                         <td className="p-2 text-right">{(invoice.tien_dich_vu_khac || 0).toLocaleString()}</td>
                      </tr>
                      <tr className="border-2 border-rose-600">
                         <td className="p-2 bg-rose-600 text-white italic">{isVi ? 'TIỀN PHÒNG' : 'RENT'}</td>
                         <td className="p-2 text-right font-black text-rose-600 bg-rose-50 italic">{(invoice.tien_phong || 0).toLocaleString()}</td>
                      </tr>
                   </tbody>
                </table>
             </div>

             <div className="w-[50%] pt-2">
                <div className="flex items-center gap-4 justify-between border-4 border-rose-600 p-4 rounded-3xl bg-rose-50">
                   <span className="text-base font-black text-rose-600 uppercase italic tracking-tighter leading-none">{t.total_payment}</span>
                   <span className="text-4xl font-black tracking-tighter text-slate-900 tabular-nums leading-none italic">
                     {(invoice.tong_tien || 0).toLocaleString()} <span className="text-xs font-bold">đ</span>
                   </span>
                </div>
                
                <div className="text-[8px] font-black italic space-y-0.5 text-rose-400 uppercase tracking-widest text-right mt-4 opacity-70">
                   {t.rules.map((rule, idx) => (
                     <p key={idx}>• {rule}</p>
                   ))}
                </div>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-10 mt-8 text-center text-rose-600 border-t border-rose-100 pt-6 mb-2">
             <div className="flex flex-col gap-10">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] block">{isVi ? 'Khách thuê ký' : 'Tenant'}</span>
                <p className="text-[10px] font-black opacity-20 tracking-widest">( Ký tên )</p>
             </div>
             <div className="flex flex-col gap-10">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] block">{isVi ? 'Đại diện chủ trọ' : 'Landlord'}</span>
                <p className="text-xl font-black text-slate-900 uppercase not-italic underline decoration-rose-600 decoration-4 underline-offset-4">
                  {settings?.brand_name || 'ADMIN'}
                </p>
             </div>
          </div>
      </div>
    </div>
  )
}
