import React, { useState, useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  Key,
  Lock,
  Mail,
  Phone,
  Plus,
  Shield,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AdminRole, AdminUser } from '../types';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useToast } from '../context/ToastContext';
import { adminUsersApi } from '../services/api';

export const AdminUsersPage: React.FC = () => {
  const { allAdmins, currentAdmin } = useAdminAuth();
  const { success, error } = useToast();
  const [adminsList, setAdminsList] = useState<AdminUser[]>(allAdmins);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    if (allAdmins.length > 0) {
      setAdminsList(allAdmins);
    }
  }, [allAdmins]);

  // New admin form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<AdminRole>('OPERATIONS_MANAGER');

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;

    const payload = {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || '+20 100 000 0000',
      role,
      avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
      isActive: true,
      lastLoginAt: 'لم يسجل دخول بعد',
      permissions:
        role === 'SUPER_ADMIN'
          ? ['ALL']
          : role === 'OPERATIONS_MANAGER'
          ? ['MANAGE_ORDERS', 'MANAGE_CAPTAINS', 'APPROVE_KYC', 'VIEW_REPORTS']
          : ['VIEW_ORDERS', 'HANDLE_COMPLAINTS', 'REPLY_RATINGS'],
    };

    try {
      const created = await adminUsersApi.createAdmin(payload as any);
      setAdminsList((prev) => [...prev, created]);
      setIsAddModalOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
      success('تم إنشاء حساب المشرف وتعيين الصلاحيات بنجاح');
    } catch (err: any) {
      error('فشل إنشاء حساب المشرف', err?.message || String(err));
    }
  };

  const rolesCatalog: Array<{ role: AdminRole; label: string; desc: string; color: string }> = [
    {
      role: 'SUPER_ADMIN',
      label: 'مدير عام النظام (Super Admin)',
      desc: 'صلاحيات مطلقة للتحكم المالي، إعدادات التسعيرة، المشرفين، وحذف السجلات.',
      color: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    },
    {
      role: 'OPERATIONS_MANAGER',
      label: 'مدير العمليات والأسطول (Operations Manager)',
      desc: 'إدارة الطلبات، توزيع الكباتن، تدقيق وثائق الـ KYC واعتماد الحسابات.',
      color: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    },
    {
      role: 'FINANCE_MANAGER',
      label: 'المدير المالي (Finance Manager)',
      desc: 'اعتماد تسويات المطاعم، إدارة المحافظ، مراجعة التقارير المحاسبية.',
      color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    },
    {
      role: 'SUPPORT_AGENT',
      label: 'مسؤول خدمة العملاء (Support Agent)',
      desc: 'استقبال الشكاوى، الرد على التقييمات، ومساعدة العملاء والكباتن.',
      color: 'border-purple-500/40 bg-purple-500/10 text-purple-300',
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">إدارة المشرفين وصلاحيات الوصول (RBAC)</h2>
          <p className="text-xs text-slate-400">
            توزيع المسؤوليات الإدارية، التحكم في الوصول للبيانات الحساسة، وسجل نشاط المشرفين
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-lg shadow-amber-500/20 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة مشرف جديد</span>
        </button>
      </div>

      {/* Roles Matrix Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {rolesCatalog.map((r, i) => (
          <div key={i} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border inline-block ${r.color}`}>
              {r.role}
            </span>
            <h4 className="text-xs font-bold text-slate-100">{r.label}</h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">{r.desc}</p>
          </div>
        ))}
      </div>

      {/* Admins Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-bold">
                <th className="py-3.5 px-4">المشرف</th>
                <th className="py-3.5 px-4">الدور الوظيفي</th>
                <th className="py-3.5 px-4">البريد والهاتف</th>
                <th className="py-3.5 px-4">الصلاحيات الممنوحة</th>
                <th className="py-3.5 px-4">آخر تسجيل دخول</th>
                <th className="py-3.5 px-4">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {adminsList.map((adm) => (
                <tr key={adm.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={adm.avatarUrl}
                        alt={adm.fullName}
                        className="w-9 h-9 rounded-full object-cover border border-slate-700"
                      />
                      <div>
                        <p className="font-bold text-slate-200">{adm.fullName}</p>
                        {currentAdmin && adm.id === currentAdmin.id && (
                          <span className="text-[10px] text-amber-400 font-semibold">(أنت حالياً)</span>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-bold text-amber-400">{adm.role}</span>
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-mono text-slate-200">{adm.email}</p>
                    <span className="text-[10px] font-mono text-slate-400" dir="ltr">
                      {adm.phone}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1 max-w-[240px]">
                      {adm.permissions.map((p, i) => (
                        <span
                          key={i}
                          className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">{adm.lastLoginAt}</td>

                  <td className="py-3.5 px-4">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      نشط
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Admin Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-slate-100">إضافة مشرف جديد للمنصة</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddAdmin} className="p-5 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-300">الاسم الكامل للمشرف:</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: يوسف إبراهيم"
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">البريد الإلكتروني المهني:</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="youssef@drova.delivery"
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">رقم الهاتف:</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+20 100 123 4567"
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">الدور الوظيفي والصلاحيات:</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as AdminRole)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="OPERATIONS_MANAGER">مدير العمليات والأسطول (Operations Manager)</option>
                  <option value="FINANCE_MANAGER">المدير المالي والتسويات (Finance Manager)</option>
                  <option value="SUPPORT_AGENT">مسؤول الدعم والشكاوى (Support Agent)</option>
                  <option value="SUPER_ADMIN">مدير عام النظام (Super Admin)</option>
                </select>
              </div>

              <div className="p-4 px-6 bg-slate-950/80 -mx-5 -mb-5 mt-6 border-t border-slate-800 flex items-center justify-between">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
                >
                  إنشاء الحساب وتفعيل الصلاحيات
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-800 text-slate-300"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
