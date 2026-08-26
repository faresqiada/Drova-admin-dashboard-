import React from 'react';
import { OrderStatus } from '../../types';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md' | 'lg';
  type?: 'order' | 'kyc' | 'complaint' | 'settlement' | 'shift' | 'severity' | 'customer';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', type = 'order' }) => {
  const getBadgeStyle = () => {
    // 1. Order Statuses
    switch (status as OrderStatus | string) {
      case 'pending':
        return { label: 'قيد الانتظار', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
      case 'accepted':
        return { label: 'مقبول من المطعم', bg: 'bg-sky-500/10 text-sky-400 border-sky-500/30' };
      case 'preparing':
        return { label: 'جاري التحضير', bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' };
      case 'ready_for_pickup':
        return { label: 'جاهز للاستلام', bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' };
      case 'assigned':
        return { label: 'تم إسناد الكابتن', bg: 'bg-purple-500/10 text-purple-400 border-purple-500/30' };
      case 'picked_up':
        return { label: 'تم الاستلام', bg: 'bg-blue-500/10 text-blue-400 border-blue-500/30' };
      case 'on_the_way':
        return { label: 'في الطريق للعميل', bg: 'bg-amber-500/10 text-amber-300 border-amber-500/40 animate-pulse' };
      case 'delivered':
        return { label: 'تم التوصيل', bg: 'bg-teal-500/10 text-teal-400 border-teal-500/30' };
      case 'completed':
        return { label: 'مكتمل ومغلق', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      case 'cancelled':
        return { label: 'ملغي', bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
      case 'rejected':
        return { label: 'مرفوض', bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };

      // 2. KYC / Captain Statuses
      case 'APPROVED':
        return { label: 'معتمد ونشط', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      case 'PENDING':
        return { label: 'قيد التدقيق (KYC)', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
      case 'REJECTED':
        return { label: 'مرفوض التوثيق', bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
      case 'SUSPENDED':
        return { label: 'موقوف مؤقتاً', bg: 'bg-orange-500/10 text-orange-400 border-orange-500/30' };

      // 3. Complaint Statuses
      case 'OPEN':
        return { label: 'تذكرة مفتوحة', bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30 animate-pulse' };
      case 'IN_REVIEW':
        return { label: 'قيد المتابعة', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
      case 'RESOLVED':
        return { label: 'تم الحل بنجاح', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      case 'CLOSED':
        return { label: 'مغلقة', bg: 'bg-slate-700/40 text-slate-400 border-slate-700' };

      // 4. Settlement Statuses
      case 'PENDING_APPROVAL':
        return { label: 'بانتظار الموافقة', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
      case 'PROCESSING':
        return { label: 'جاري التحويل البنكي', bg: 'bg-sky-500/10 text-sky-400 border-sky-500/30' };
      case 'PAID':
        return { label: 'تم الصرف والإيداع', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };

      // 5. Shift Modes
      case 'SHIFT':
        return { label: 'دوام / شيفت', bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' };
      case 'FREE':
        return { label: 'عمل حر', bg: 'bg-teal-500/10 text-teal-400 border-teal-500/30' };

      // 6. Audit / Severity
      case 'CRITICAL':
        return { label: 'حرج جداً', bg: 'bg-rose-500/20 text-rose-300 border-rose-500/50' };
      case 'WARNING':
        return { label: 'تحذير', bg: 'bg-amber-500/20 text-amber-300 border-amber-500/50' };
      case 'INFO':
        return { label: 'معلومة', bg: 'bg-slate-800 text-slate-300 border-slate-700' };

      // 7. Customer Status
      case 'ACTIVE':
        return { label: 'نشط', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      case 'BLOCKED':
        return { label: 'محظور', bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
      case 'WARNED':
        return { label: 'منذر', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };

      default:
        return { label: status, bg: 'bg-slate-800 text-slate-300 border-slate-700' };
    }
  };

  const { label, bg } = getBadgeStyle();

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 font-medium',
    md: 'text-xs px-2.5 py-1 font-semibold',
    lg: 'text-sm px-3 py-1.5 font-bold',
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border whitespace-nowrap shrink-0 transition-colors ${sizeClasses[size]} ${bg}`}
    >
      <span className="truncate max-w-[140px]">{label}</span>
    </span>
  );
};
