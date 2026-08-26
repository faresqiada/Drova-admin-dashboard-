import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  Clock,
  Download,
  Eye,
  FileCode,
  Filter,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { AuditLogEntry } from '../types';
import { useToast } from '../context/ToastContext';
import { auditApi } from '../services/api';

export const AuditLogsPage: React.FC = () => {
  const { info } = useToast();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const list = await auditApi.getLogs({ severity: severityFilter, search: searchQuery });
      setLogs(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [severityFilter]);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">سجل العمليات الرقابي الصارم (Audit Trail)</h2>
          <p className="text-xs text-slate-400">
            توثيق كامل لكافة التعديلات الإدارية، العمليات المالية، والقرارات الرقابية لضمان النزاهة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => info('تم تصدير سجل التدقيق الرقابي')}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>تصدير السجل الأمني</span>
          </button>
          <button
            onClick={loadLogs}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث باسم المشرف، نوع الإجراء، معرف المورد (مثال: CPT-1042)..."
            className="w-full px-4 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="w-full md:w-48">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="w-full px-3 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200"
          >
            <option value="ALL">جميع مستويات الخطورة</option>
            <option value="INFO">عادي (INFO)</option>
            <option value="WARNING">تنبيه (WARNING)</option>
            <option value="FINANCIAL">مالي (FINANCIAL)</option>
            <option value="CRITICAL">حرج وحساس (CRITICAL)</option>
          </select>
        </div>

        <button
          onClick={loadLogs}
          className="px-5 py-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-colors shrink-0"
        >
          بحث
        </button>
      </div>

      {/* Logs Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-bold">
                <th className="py-3.5 px-4">التوقيت والـ IP</th>
                <th className="py-3.5 px-4">المشرف المنفّذ</th>
                <th className="py-3.5 px-4">الإجراء والعملية</th>
                <th className="py-3.5 px-4">المورد المستهدف</th>
                <th className="py-3.5 px-4">السبب / التوثيق</th>
                <th className="py-3.5 px-4">مستوى الخطورة</th>
                <th className="py-3.5 px-4 text-center">الفحص</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {logs.map((log) => (
                <tr
                  key={log.id}
                  onClick={() => setSelectedLog(log)}
                  className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-slate-200 block">{log.timestamp}</span>
                    <span className="text-[10px] font-mono text-slate-500">{log.ipAddress}</span>
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-200">{log.adminName}</p>
                    <span className="text-[10px] text-amber-400">{log.adminRole}</span>
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-slate-100">{log.action}</td>

                  <td className="py-3.5 px-4">
                    <span className="font-mono text-xs text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                      {log.resourceType}: {log.resourceId}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-slate-400 truncate max-w-[200px]">
                    {log.reason || <span className="text-slate-600">-</span>}
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        log.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                          : log.severity === 'FINANCIAL'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : log.severity === 'WARNING'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {log.severity}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLog(log);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold"
                    >
                      معاينة الـ Diff
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Diff Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-slate-100">تفاصيل العملية وتغييرات البيانات (Diff)</h3>
              </div>
              <button onClick={() => setSelectedLog(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                <div>
                  <span className="text-slate-500 block">المشرف:</span>
                  <span className="font-bold text-slate-200">
                    {selectedLog.adminName} ({selectedLog.adminRole})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">عنوان الـ IP:</span>
                  <span className="font-mono text-slate-200">{selectedLog.ipAddress}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">الإجراء:</span>
                  <span className="font-bold text-amber-400">{selectedLog.action}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">التوقيت:</span>
                  <span className="font-mono text-slate-200">{selectedLog.timestamp}</span>
                </div>
              </div>

              {selectedLog.reason && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <span className="font-bold text-amber-400 block mb-1">السبب الموثّق:</span>
                  <p className="text-slate-200">{selectedLog.reason}</p>
                </div>
              )}

              {/* Diff Viewers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="font-bold text-rose-400">القيمة السابقة (Previous Value):</span>
                  <pre className="p-3 rounded-xl bg-slate-950 border border-rose-950 font-mono text-[11px] text-rose-300 overflow-x-auto">
                    {JSON.stringify(selectedLog.previousValue, null, 2)}
                  </pre>
                </div>

                <div className="space-y-1.5">
                  <span className="font-bold text-emerald-400">القيمة الجديدة (New Value):</span>
                  <pre className="p-3 rounded-xl bg-slate-950 border border-emerald-950 font-mono text-[11px] text-emerald-300 overflow-x-auto">
                    {JSON.stringify(selectedLog.newValue, null, 2)}
                  </pre>
                </div>
              </div>
            </div>

            <div className="p-4 px-6 bg-slate-950/80 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
