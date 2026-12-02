import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Palette,
  Calendar,
  Users,
  CreditCard,
  FileText,
  Plus,
  Check,
  X,
  Search,
  Trash2,
  Edit3,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Upload,
  Database,
  Share2,
  Ban,
  ArrowRight,
  Phone,
  User,
  SlidersHorizontal,
} from 'lucide-react';

const STORAGE_KEYS = {
  STUDIO_NAME: 'klyaksa_journal_studio_name_v1',
  GROUPS: 'klyaksa_journal_groups_v1',
  STUDENTS: 'klyaksa_journal_students_v1',
  LESSONS: 'klyaksa_journal_lessons_v1',
  PAYMENTS: 'klyaksa_journal_payments_v1',
  ATTENDANCE: 'klyaksa_journal_attendance_v1',
};

const ATTENDANCE_STATUS = {
  present: {
    code: 'present',
    symbol: '✓',
    label: 'Был на занятии',
    shortLabel: 'Был',
    effect: 'Списывается 1 занятие',
    deducts: true,
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    cellClass: 'bg-emerald-500 text-white border-emerald-600 shadow-xs',
  },
  absent: {
    code: 'absent',
    symbol: '×',
    label: 'Пропустил без справки',
    shortLabel: 'Пропуск',
    effect: 'Занятие сгорает',
    deducts: true,
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    cellClass: 'bg-rose-500 text-white border-rose-600 shadow-xs',
  },
  sick: {
    code: 'sick',
    symbol: 'Б',
    label: 'Болезнь (есть справка)',
    shortLabel: 'Болезнь',
    effect: 'Занятие сохраняется',
    deducts: false,
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    cellClass: 'bg-amber-400 text-stone-900 border-amber-500 shadow-xs',
  },
  cancelled: {
    code: 'cancelled',
    symbol: 'О',
    label: 'Отмена преподавателем',
    shortLabel: 'Отмена',
    effect: 'Ничего не списывается',
    deducts: false,
    badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
    cellClass: 'bg-slate-400 text-white border-slate-500',
  },
};

function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateRu(isoDate) {
  if (!isoDate) return '—';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function formatShortDateRu(isoDate) {
  if (!isoDate) return '—';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}`;
}

function formatMoney(amount) {
  const num = Number(amount) || 0;
  return `${num.toLocaleString('ru-RU')} сум`;
}

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('journal');

  const [studioName, setStudioName] = useState(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.STUDIO_NAME) || 'Клякса';
    } catch {
      return 'Клякса';
    }
  });
  const [isEditingStudio, setIsEditingStudio] = useState(false);
  const [studioDraft, setStudioDraft] = useState(studioName);

  const [groups, setGroups] = useState(() => readStorage(STORAGE_KEYS.GROUPS, []));
  const [students, setStudents] = useState(() => readStorage(STORAGE_KEYS.STUDENTS, []));
  const [lessons, setLessons] = useState(() => readStorage(STORAGE_KEYS.LESSONS, []));
  const [payments, setPayments] = useState(() => readStorage(STORAGE_KEYS.PAYMENTS, []));
  const [attendance, setAttendance] = useState(() => readStorage(STORAGE_KEYS.ATTENDANCE, {}));

  const [toastMessage, setToastMessage] = useState('');

  // Модальные окна
  const [lessonModal, setLessonModal] = useState({ open: false, lesson: null });
  const [lessonDetailsModal, setLessonDetailsModal] = useState(null);
  const [cancelLessonModal, setCancelLessonModal] = useState(null);
  const [studentModal, setStudentModal] = useState({ open: false, student: null });
  const [groupModal, setGroupModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState({ open: false, preselectedStudentId: '' });
  const [backupModal, setBackupModal] = useState(false);
  const [activeCellPopover, setActiveCellPopover] = useState(null);
  const [selectedHistoryStudentId, setSelectedHistoryStudentId] = useState('');
  const [reportModal, setReportModal] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    title: '',
    description: '',
    onConfirm: null,
  });

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(''), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Обновление заголовка вкладки браузера
  useEffect(() => {
    document.title = `Студия «${studioName}» — Электронный журнал`;
    try {
      window.localStorage.setItem(STORAGE_KEYS.STUDIO_NAME, studioName);
    } catch {
      // ignore
    }
  }, [studioName]);

  // Автоматическое сохранение в localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups));
    } catch {
      // ignore
    }
  }, [groups]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
    } catch {
      // ignore
    }
  }, [students]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.LESSONS, JSON.stringify(lessons));
    } catch {
      // ignore
    }
  }, [lessons]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
    } catch {
      // ignore
    }
  }, [payments]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(attendance));
    } catch {
      // ignore
    }
  }, [attendance]);

  // Безопасная попытка скрыть плавающий ярлык Netlify, если доступен в DOM
  useEffect(() => {
    const hideNetlifyBadge = () => {
      try {
        const rootEl = document.getElementById('root');
        Array.from(document.body.children).forEach((el) => {
          if (!el || el === rootEl || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') {
            return;
          }
          const text = (el.textContent || '').trim();
          const id = (el.id || '').toLowerCase();
          if (text.includes('Powered by Netlify') || id.includes('netlify')) {
            el.style.setProperty('display', 'none', 'important');
          }
        });
      } catch {
        // ignore cross-origin or DOM errors
      }
    };

    hideNetlifyBadge();
    const timer = setInterval(hideNetlifyBadge, 1200);
    return () => clearInterval(timer);
  }, []);

  // Расчёт статистики по каждому ученику по строгой формуле:
  // Остаток = все оплаченные занятия - посещения (✓) - пропуски без справки (×)
  const studentStatsMap = useMemo(() => {
    const map = {};
    students.forEach((st) => {
      const stPayments = payments
        .filter((p) => p.studentId === st.id)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

      const paidLessons = stPayments.reduce((sum, p) => sum + (Number(p.lessonsCount) || 0), 0);
      const totalPaidMoney = stPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const lastPaymentDate = stPayments.length > 0 ? stPayments[0].date : null;

      let attendedCount = 0;
      let unexcusedCount = 0;
      let sickCount = 0;
      let cancelledCount = 0;

      lessons.forEach((lesson) => {
        const key = `${lesson.id}_${st.id}`;
        const status = attendance[key];
        if (status === 'present') attendedCount += 1;
        else if (status === 'absent') unexcusedCount += 1;
        else if (status === 'sick') sickCount += 1;
        else if (status === 'cancelled') cancelledCount += 1;
      });

      const usedLessons = attendedCount + unexcusedCount;
      const remainingLessons = paidLessons - usedLessons;

      map[st.id] = {
        paidLessons,
        totalPaidMoney,
        lastPaymentDate,
        attendedCount,
        unexcusedCount,
        sickCount,
        cancelledCount,
        usedLessons,
        remainingLessons,
        paymentsList: stPayments,
      };
    });
    return map;
  }, [students, payments, lessons, attendance]);

  // Обработчики названия студии
  const handleSaveStudioName = () => {
    const trimmed = studioDraft.trim();
    if (trimmed) {
      setStudioName(trimmed);
      showToast(`Название изменено на «${trimmed}»`);
    } else {
      setStudioDraft(studioName);
    }
    setIsEditingStudio(false);
  };

  // Обработчики групп
  const handleAddGroup = (name, description) => {
    const newGroup = {
      id: generateId('grp'),
      name: name.trim(),
      description: description.trim(),
    };
    setGroups((prev) => [...prev, newGroup]);
    showToast(`Группа «${newGroup.name}» создана`);
  };

  const handleDeleteGroup = (group) => {
    const count = students.filter((s) => s.groupId === group.id).length;
    if (count > 0) {
      showToast(`В группе есть ученики (${count} чел.). Сначала переведите их.`);
      return;
    }
    setConfirmDialog({
      open: true,
      title: `Удалить группу «${group.name}»?`,
      description: 'Это действие нельзя отменить.',
      onConfirm: () => {
        setGroups((prev) => prev.filter((g) => g.id !== group.id));
        setConfirmDialog({ open: false, title: '', description: '', onConfirm: null });
        showToast('Группа удалена');
      },
    });
  };

  // Обработчики учеников
  const handleSaveStudent = (data) => {
    if (data.id) {
      setStudents((prev) => prev.map((s) => (s.id === data.id ? { ...s, ...data } : s)));
      showToast('Данные ученика обновлены');
    } else {
      const created = {
        ...data,
        id: generateId('stu'),
        createdAt: getTodayISO(),
      };
      setStudents((prev) => [...prev, created]);
      if (!selectedHistoryStudentId) {
        setSelectedHistoryStudentId(created.id);
      }
      showToast(`Ученик ${created.lastName} ${created.firstName} добавлен`);
    }
    setStudentModal({ open: false, student: null });
  };

  const handleDeleteStudent = (student) => {
    setConfirmDialog({
      open: true,
      title: `Удалить ученика ${student.lastName} ${student.firstName}?`,
      description: 'Будут также удалены его отметки посещаемости и история оплат.',
      onConfirm: () => {
        setStudents((prev) => prev.filter((s) => s.id !== student.id));
        setPayments((prev) => prev.filter((p) => p.studentId !== student.id));
        setAttendance((prev) => {
          const next = { ...prev };
          Object.keys(next).forEach((k) => {
            if (k.endsWith(`_${student.id}`)) delete next[k];
          });
          return next;
        });
        if (selectedHistoryStudentId === student.id) {
          setSelectedHistoryStudentId('');
        }
        setConfirmDialog({ open: false, title: '', description: '', onConfirm: null });
        showToast('Ученик удалён');
      },
    });
  };

  // Обработчики занятий
  const handleSaveLesson = (data) => {
    if (data.id) {
      setLessons((prev) => prev.map((l) => (l.id === data.id ? { ...l, ...data } : l)));
      showToast('Занятие обновлено');
    } else {
      const created = {
        ...data,
        id: generateId('les'),
        status: 'scheduled',
        cancelReason: '',
      };
      setLessons((prev) => [...prev, created]);
      showToast(`Добавлено занятие от ${formatDateRu(created.date)}`);
    }
    setLessonModal({ open: false, lesson: null });
  };

  const handleDeleteLesson = (lesson) => {
    setConfirmDialog({
      open: true,
      title: `Удалить занятие от ${formatDateRu(lesson.date)}?`,
      description: 'Все отметки посещаемости за эту дату будут удалены, а остатки пересчитаются.',
      onConfirm: () => {
        setLessons((prev) => prev.filter((l) => l.id !== lesson.id));
        setAttendance((prev) => {
          const next = { ...prev };
          Object.keys(next).forEach((k) => {
            if (k.startsWith(`${lesson.id}_`)) delete next[k];
          });
          return next;
        });
        setConfirmDialog({ open: false, title: '', description: '', onConfirm: null });
        setLessonDetailsModal(null);
        showToast('Занятие удалено');
      },
    });
  };

  // Отмена занятия преподавателем для всей группы + опциональный перенос
  const handleCancelLessonByTeacher = ({ lesson, reason, rescheduleDate, newTopic }) => {
    const groupStudents = students.filter((s) => s.groupId === lesson.groupId);

    setLessons((prev) => {
      const updated = prev.map((l) =>
        l.id === lesson.id
          ? {
              ...l,
              status: 'cancelled',
              cancelReason: reason.trim() || 'Отмена по инициативе преподавателя',
            }
          : l
      );
      if (rescheduleDate) {
        updated.push({
          id: generateId('les'),
          date: rescheduleDate,
          groupId: lesson.groupId,
          topic: (newTopic || lesson.topic).trim(),
          materials: lesson.materials || '',
          technique: lesson.technique || '',
          notes: `Перенос занятия с ${formatDateRu(lesson.date)}`,
          status: 'scheduled',
          cancelReason: '',
        });
      }
      return updated;
    });

    // Проставляем «О» всем ученикам группы — ничего не списывается
    setAttendance((prev) => {
      const next = { ...prev };
      groupStudents.forEach((st) => {
        next[`${lesson.id}_${st.id}`] = 'cancelled';
      });
      return next;
    });

    setCancelLessonModal(null);
    setLessonDetailsModal(null);
    showToast(
      rescheduleDate
        ? `Занятие отменено (О) и перенесено на ${formatDateRu(rescheduleDate)}`
        : 'Занятие отменено преподавателем, занятия сохранены'
    );
  };

  // Установка / исправление отметки посещаемости
  const handleSetAttendance = (lessonId, studentId, statusCode) => {
    const key = `${lessonId}_${studentId}`;
    setAttendance((prev) => {
      const next = { ...prev };
      if (!statusCode) {
        delete next[key];
      } else {
        next[key] = statusCode;
      }
      return next;
    });
  };

  // Оформление оплаты / абонемента
  const handleAddPayment = (paymentData) => {
    const created = {
      id: generateId('pay'),
      studentId: paymentData.studentId,
      date: paymentData.date,
      lessonsCount: Number(paymentData.lessonsCount),
      amount: Number(paymentData.amount) || 0,
      comment: (paymentData.comment || '').trim(),
    };
    setPayments((prev) => [created, ...prev]);
    setPaymentModal({ open: false, preselectedStudentId: '' });
    showToast(`Зачислено ${created.lessonsCount} зан.`);
  };

  const handleDeletePayment = (payment) => {
    setConfirmDialog({
      open: true,
      title: 'Удалить запись об оплате?',
      description: `Оплата от ${formatDateRu(payment.date)} на ${payment.lessonsCount} зан. будет удалена, остаток пересчитается.`,
      onConfirm: () => {
        setPayments((prev) => prev.filter((p) => p.id !== payment.id));
        setConfirmDialog({ open: false, title: '', description: '', onConfirm: null });
        showToast('Оплата удалена');
      },
    });
  };

  // Резервное копирование JSON
  const handleExportBackup = () => {
    const payload = {
      app: 'KlyaksaJournal',
      version: 1,
      exportedAt: new Date().toISOString(),
      studioName,
      groups,
      students,
      lessons,
      payments,
      attendance,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zhurnal_${studioName.replace(/[^a-zA-Zа-яА-Я0-9_-]/g, '_')}_${getTodayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Резервная копия скачана');
  };

  const handleImportBackup = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(String(ev.target?.result || '{}'));
        if (!Array.isArray(data.students) || !Array.isArray(data.groups)) {
          showToast('Неверный формат файла резервной копии');
          return;
        }
        if (data.studioName) setStudioName(String(data.studioName));
        setGroups(data.groups || []);
        setStudents(data.students || []);
        setLessons(data.lessons || []);
        setPayments(data.payments || []);
        setAttendance(data.attendance || {});
        setBackupModal(false);
        showToast('Данные успешно восстановлены');
      } catch {
        showToast('Ошибка при чтении файла');
      }
    };
    reader.readAsText(file);
  };

  const handleResetAllData = () => {
    setConfirmDialog({
      open: true,
      title: 'Очистить весь журнал?',
      description: 'Все группы, ученики, занятия, отметки и оплаты будут полностью удалены.',
      onConfirm: () => {
        setGroups([]);
        setStudents([]);
        setLessons([]);
        setPayments([]);
        setAttendance({});
        setSelectedHistoryStudentId('');
        setBackupModal(false);
        setConfirmDialog({ open: false, title: '', description: '', onConfirm: null });
        showToast('Журнал полностью очищен');
      },
    });
  };

  const navItems = [
    { id: 'journal', label: 'Журнал', fullLabel: 'Посещаемость', icon: Calendar },
    { id: 'lessons', label: 'Темы', fullLabel: 'Занятия и темы', icon: BookOpen },
    { id: 'students', label: 'Ученики', fullLabel: 'Ученики', icon: Users },
    { id: 'payments', label: 'Оплаты', fullLabel: 'Оплаты и абонементы', icon: CreditCard },
    { id: 'history', label: 'Карточка', fullLabel: 'История ученика', icon: FileText },
  ];

  const openStudentHistory = (studentId) => {
    setSelectedHistoryStudentId(studentId);
    setActiveTab('history');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-800 flex flex-col pb-28 sm:pb-12 selection:bg-amber-200">
      <style>{`
        @keyframes sheetSlideUp {
          from { transform: translateY(24px); opacity: 0.4; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-sheet-up {
          animation: sheetSlideUp 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        @media (max-width: 639px) {
          input[type="text"],
          input[type="number"],
          input[type="date"],
          input[type="tel"],
          select,
          textarea {
            font-size: 16px !important;
          }
        }
      `}</style>

      {/* ВЕРХНЯЯ ЗАКРЕПЛЁННАЯ ШАПКА + НАВИГАЦИЯ (НА СМАРТФОНЕ СВЕРХУ, ЧТОБЫ НИЗ НЕ ПЕРЕКРЫВАЛСЯ) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200/90 pt-[env(safe-area-inset-top)] shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="h-14 sm:h-16 flex items-center justify-between gap-2">
            {/* Логотип и редактируемое название студии */}
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-xs shrink-0">
                <Palette className="w-5 h-5" />
              </div>

              {isEditingStudio ? (
                <div className="flex items-center gap-1.5 min-w-0 flex-1 max-w-xs">
                  <input
                    type="text"
                    value={studioDraft}
                    onChange={(e) => setStudioDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveStudioName();
                      if (e.key === 'Escape') {
                        setStudioDraft(studioName);
                        setIsEditingStudio(false);
                      }
                    }}
                    autoFocus
                    className="w-full px-2.5 py-1 rounded-lg border border-amber-400 bg-amber-50/40 text-stone-900 font-bold text-base focus:outline-none"
                    placeholder="Название студии"
                  />
                  <button
                    type="button"
                    onClick={handleSaveStudioName}
                    className="p-2 rounded-lg bg-emerald-600 text-white shrink-0"
                    title="Сохранить"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudioDraft(studioName);
                      setIsEditingStudio(false);
                    }}
                    className="p-2 rounded-lg bg-stone-100 text-stone-600 shrink-0"
                    title="Отмена"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStudioDraft(studioName);
                    setIsEditingStudio(true);
                  }}
                  className="text-left min-w-0 group flex flex-col justify-center"
                  title="Нажмите, чтобы изменить название студии"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-base sm:text-lg text-stone-900 truncate">
                      «{studioName}»
                    </span>
                    <Edit3 className="w-3.5 h-3.5 text-stone-400 group-hover:text-amber-600 shrink-0" />
                  </div>
                  <span className="text-[11px] text-stone-500 leading-tight truncate">
                    Журнал преподавателя
                  </span>
                </button>
              )}
            </div>

            {/* Быстрые кнопки действий в шапке */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setBackupModal(true)}
                className="min-h-[40px] min-w-[40px] p-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center transition"
                title="Резервная копия и сохранение данных"
              >
                <Database className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setPaymentModal({ open: true, preselectedStudentId: '' })}
                className="min-h-[40px] px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-xs sm:text-sm flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Оплата</span>
              </button>

              <button
                type="button"
                onClick={() => setLessonModal({ open: true, lesson: null })}
                className="min-h-[40px] px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs sm:text-sm flex items-center gap-1 shadow-xs transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Урок</span>
              </button>
            </div>
          </div>

          {/* ПАНЕЛЬ РАЗДЕЛОВ В ШАПКЕ */}
          <nav className="grid grid-cols-5 gap-1 pb-2 pt-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[42px] px-1.5 py-1.5 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 text-[11px] sm:text-sm font-semibold transition ${
                    isActive
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="sm:hidden truncate max-w-full">{item.label}</span>
                  <span className="hidden sm:inline truncate">{item.fullLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* ОСНОВНОЕ СОДЕРЖИМОЕ */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-3 sm:pt-6">
        {activeTab === 'journal' && (
          <AttendanceJournalSection
            groups={groups}
            students={students}
            lessons={lessons}
            attendance={attendance}
            studentStatsMap={studentStatsMap}
            onOpenNewLesson={() => setLessonModal({ open: true, lesson: null })}
            onOpenLessonDetails={(lesson) => setLessonDetailsModal(lesson)}
            onOpenCellPopover={(payload) => setActiveCellPopover(payload)}
            onOpenStudentHistory={openStudentHistory}
            onQuickCreateSetup={() => setActiveTab('students')}
          />
        )}

        {activeTab === 'lessons' && (
          <LessonsSection
            groups={groups}
            students={students}
            lessons={lessons}
            attendance={attendance}
            onOpenNewLesson={() => setLessonModal({ open: true, lesson: null })}
            onEditLesson={(lesson) => setLessonModal({ open: true, lesson })}
            onOpenLessonDetails={(lesson) => setLessonDetailsModal(lesson)}
            onOpenCancelLesson={(lesson) => setCancelLessonModal(lesson)}
            onDeleteLesson={handleDeleteLesson}
          />
        )}

        {activeTab === 'students' && (
          <StudentsSection
            groups={groups}
            students={students}
            studentStatsMap={studentStatsMap}
            onOpenGroupModal={() => setGroupModal(true)}
            onDeleteGroup={handleDeleteGroup}
            onOpenNewStudent={() => setStudentModal({ open: true, student: null })}
            onEditStudent={(student) => setStudentModal({ open: true, student })}
            onDeleteStudent={handleDeleteStudent}
            onOpenPaymentForStudent={(studentId) =>
              setPaymentModal({ open: true, preselectedStudentId: studentId })
            }
            onOpenStudentHistory={openStudentHistory}
          />
        )}

        {activeTab === 'payments' && (
          <PaymentsSection
            groups={groups}
            students={students}
            payments={payments}
            studentStatsMap={studentStatsMap}
            onOpenPaymentModal={(studentId = '') =>
              setPaymentModal({ open: true, preselectedStudentId: studentId })
            }
            onDeletePayment={handleDeletePayment}
            onOpenStudentHistory={openStudentHistory}
          />
        )}

        {activeTab === 'history' && (
          <StudentHistorySection
            studioName={studioName}
            groups={groups}
            students={students}
            lessons={lessons}
            attendance={attendance}
            studentStatsMap={studentStatsMap}
            selectedStudentId={selectedHistoryStudentId}
            onSelectStudent={setSelectedHistoryStudentId}
            onOpenPaymentForStudent={(studentId) =>
              setPaymentModal({ open: true, preselectedStudentId: studentId })
            }
            onOpenReportModal={(reportData) => setReportModal(reportData)}
            onGoToStudents={() => setActiveTab('students')}
          />
        )}
      </main>

      {/* ВСПЛЫВАЮЩЕЕ УВЕДОМЛЕНИЕ */}
      {toastMessage && (
        <div className="fixed bottom-24 sm:bottom-6 right-3 left-3 sm:left-auto z-50 bg-stone-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs sm:text-sm font-medium border border-stone-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* НИЖНЯЯ ШТОРКА ВЫБОРА ОТМЕТКИ ПОСЕЩАЕМОСТИ */}
      {activeCellPopover && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveCellPopover(null)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl max-w-sm w-full p-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 space-y-3.5 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto sm:hidden" />
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-stone-100">
              <div>
                <p className="text-xs text-stone-500">
                  {formatDateRu(activeCellPopover.lesson.date)} ·{' '}
                  {activeCellPopover.lesson.topic || 'Занятие'}
                </p>
                <h3 className="text-base font-bold text-stone-900 mt-0.5">
                  {activeCellPopover.student.lastName} {activeCellPopover.student.firstName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCellPopover(null)}
                className="p-2 rounded-xl text-stone-400 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {Object.values(ATTENDANCE_STATUS).map((st) => {
                const isSelected = activeCellPopover.currentStatus === st.code;
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => {
                      handleSetAttendance(
                        activeCellPopover.lesson.id,
                        activeCellPopover.student.id,
                        st.code
                      );
                      setActiveCellPopover(null);
                    }}
                    className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between text-left transition ${
                      isSelected
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 hover:bg-stone-50 text-stone-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm border ${st.cellClass}`}
                      >
                        {st.symbol}
                      </span>
                      <div>
                        <div className="text-sm font-semibold">{st.label}</div>
                        <div
                          className={`text-xs ${
                            isSelected ? 'text-stone-300' : 'text-stone-500'
                          }`}
                        >
                          {st.effect}
                        </div>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                  </button>
                );
              })}

              {activeCellPopover.currentStatus && (
                <button
                  type="button"
                  onClick={() => {
                    handleSetAttendance(
                      activeCellPopover.lesson.id,
                      activeCellPopover.student.id,
                      null
                    );
                    setActiveCellPopover(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-dashed border-stone-300 text-stone-500 hover:text-stone-800 hover:bg-stone-50 text-xs font-medium transition"
                >
                  Очистить отметку
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* МОДАЛЬНОЕ ОКНО: СОЗДАНИЕ / РЕДАКТИРОВАНИЕ ЗАНЯТИЯ */}
      {lessonModal.open && (
        <LessonFormModal
          groups={groups}
          lesson={lessonModal.lesson}
          onClose={() => setLessonModal({ open: false, lesson: null })}
          onSave={handleSaveLesson}
          onGoToGroups={() => {
            setLessonModal({ open: false, lesson: null });
            setActiveTab('students');
            setGroupModal(true);
          }}
        />
      )}

      {/* МОДАЛЬНОЕ ОКНО: ДЕТАЛИ ЗАНЯТИЯ И ОТМЕТКИ ГРУППЫ */}
      {lessonDetailsModal && (
        <LessonDetailsModal
          lesson={lessonDetailsModal}
          group={groups.find((g) => g.id === lessonDetailsModal.groupId)}
          students={students.filter((s) => s.groupId === lessonDetailsModal.groupId)}
          attendance={attendance}
          studentStatsMap={studentStatsMap}
          onSetAttendance={handleSetAttendance}
          onEdit={() => {
            const target = lessonDetailsModal;
            setLessonDetailsModal(null);
            setLessonModal({ open: true, lesson: target });
          }}
          onOpenCancel={() => {
            const target = lessonDetailsModal;
            setLessonDetailsModal(null);
            setCancelLessonModal(target);
          }}
          onDelete={() => handleDeleteLesson(lessonDetailsModal)}
          onClose={() => setLessonDetailsModal(null)}
        />
      )}

      {/* МОДАЛЬНОЕ ОКНО: ОТМЕНА ЗАНЯТИЯ ПРЕПОДАВАТЕЛЕМ */}
      {cancelLessonModal && (
        <CancelLessonModal
          lesson={cancelLessonModal}
          group={groups.find((g) => g.id === cancelLessonModal.groupId)}
          onClose={() => setCancelLessonModal(null)}
          onConfirm={handleCancelLessonByTeacher}
        />
      )}

      {/* МОДАЛЬНОЕ ОКНО: ДОБАВЛЕНИЕ / РЕДАКТИРОВАНИЕ УЧЕНИКА */}
      {studentModal.open && (
        <StudentFormModal
          groups={groups}
          student={studentModal.student}
          onClose={() => setStudentModal({ open: false, student: null })}
          onSave={handleSaveStudent}
        />
      )}

      {/* МОДАЛЬНОЕ ОКНО: ДОБАВЛЕНИЕ ГРУППЫ */}
      {groupModal && (
        <GroupFormModal
          onClose={() => setGroupModal(false)}
          onSave={(name, desc) => {
            handleAddGroup(name, desc);
            setGroupModal(false);
          }}
        />
      )}

      {/* МОДАЛЬНОЕ ОКНО: ОФОРМЛЕНИЕ ОПЛАТЫ / АБОНЕМЕНТА */}
      {paymentModal.open && (
        <PaymentFormModal
          students={students}
          groups={groups}
          preselectedStudentId={paymentModal.preselectedStudentId}
          onClose={() => setPaymentModal({ open: false, preselectedStudentId: '' })}
          onSave={handleAddPayment}
        />
      )}

      {/* МОДАЛЬНОЕ ОКНО: РЕЗЕРВНАЯ КОПИЯ И СОХРАНЕНИЕ ДАННЫХ */}
      {backupModal && (
        <BackupModal
          counts={{
            groups: groups.length,
            students: students.length,
            lessons: lessons.length,
            payments: payments.length,
          }}
          onExport={handleExportBackup}
          onImport={handleImportBackup}
          onReset={handleResetAllData}
          onClose={() => setBackupModal(false)}
        />
      )}

      {/* МОДАЛЬНОЕ ОКНО: ПРЕДПРОСМОТР И СКАЧИВАНИЕ JPG-ОТЧЁТА */}
      {reportModal && (
        <ReportPreviewModal
          report={reportModal}
          onClose={() => setReportModal(null)}
          onNotify={showToast}
        />
      )}

      {/* МОДАЛЬНОЕ ОКНО ПОДТВЕРЖДЕНИЯ */}
      {confirmDialog.open && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 space-y-4 animate-sheet-up">
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto sm:hidden" />
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">{confirmDialog.title}</h3>
                <p className="text-sm text-stone-600 mt-1">{confirmDialog.description}</p>
              </div>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() =>
                  setConfirmDialog({ open: false, title: '', description: '', onConfirm: null })
                }
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm hover:bg-stone-50"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm"
              >
                Удалить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   1. ГЛАВНЫЙ ЭКРАН — ТАБЛИЧНЫЙ ЖУРНАЛ ПОСЕЩАЕМОСТИ
   ============================================================================ */
function AttendanceJournalSection({
  groups,
  students,
  lessons,
  attendance,
  studentStatsMap,
  onOpenNewLesson,
  onOpenLessonDetails,
  onOpenCellPopover,
  onOpenStudentHistory,
  onQuickCreateSetup,
}) {
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const filteredStudents = useMemo(() => {
    return students
      .filter((st) => (selectedGroupId === 'all' ? true : st.groupId === selectedGroupId))
      .filter((st) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          `${st.lastName} ${st.firstName}`.toLowerCase().includes(q) ||
          (st.parentName || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'ru')
      );
  }, [students, selectedGroupId, searchQuery]);

  const filteredLessons = useMemo(() => {
    return lessons
      .filter((l) => (selectedGroupId === 'all' ? true : l.groupId === selectedGroupId))
      .filter((l) => (dateFrom ? l.date >= dateFrom : true))
      .filter((l) => (dateTo ? l.date <= dateTo : true))
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }, [lessons, selectedGroupId, dateFrom, dateTo]);

  const groupMap = useMemo(() => {
    const m = {};
    groups.forEach((g) => {
      m[g.id] = g;
    });
    return m;
  }, [groups]);

  if (groups.length === 0 || students.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-10 text-center max-w-lg mx-auto mt-4 shadow-2xs space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <Palette className="w-7 h-7" />
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-stone-900">Журнал готов к работе</h2>
        <p className="text-sm text-stone-600">
          Создайте учебные группы, добавьте учеников и начинайте отмечать посещаемость и абонементы.
          Все изменения сохраняются автоматически.
        </p>
        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={onQuickCreateSetup}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-stone-900 text-white font-semibold text-sm hover:bg-stone-800 transition"
          >
            1. Создать группы и учеников
          </button>
          <button
            type="button"
            onClick={onOpenNewLesson}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-amber-600 text-white font-semibold text-sm hover:bg-amber-700 transition"
          >
            2. Добавить дату занятия
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Фильтр групп */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedGroupId('all')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
            selectedGroupId === 'all'
              ? 'bg-stone-900 text-white'
              : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
          }`}
        >
          Все ({students.length})
        </button>
        {groups.map((grp) => {
          const count = students.filter((s) => s.groupId === grp.id).length;
          return (
            <button
              key={grp.id}
              type="button"
              onClick={() => setSelectedGroupId(grp.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                selectedGroupId === grp.id
                  ? 'bg-stone-900 text-white'
                  : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
              }`}
            >
              {grp.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Панель действий и фильтров */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenNewLesson}
          className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-2xs transition"
        >
          <Plus className="w-4 h-4" />
          <span>Добавить дату занятия</span>
        </button>

        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          className={`min-h-[44px] px-3.5 py-2 rounded-2xl border text-sm font-semibold flex items-center gap-1.5 transition ${
            showFilters || searchQuery || dateFrom || dateTo
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Фильтры</span>
        </button>
      </div>

      {showFilters && (
        <div className="bg-white p-3.5 rounded-2xl border border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5 shadow-2xs">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск ученика..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-amber-500"
            />
          </div>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
            title="Дата с"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              title="Дата по"
            />
            {(searchQuery || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="px-3 rounded-xl bg-stone-100 text-stone-600 text-xs font-semibold"
              >
                Сброс
              </button>
            )}
          </div>
        </div>
      )}

      {/* Легенда обозначений */}
      <div className="grid grid-cols-4 gap-1.5 bg-white p-2 rounded-2xl border border-stone-200/80 text-[11px] sm:text-xs">
        {Object.values(ATTENDANCE_STATUS).map((st) => (
          <div key={st.code} className="flex items-center justify-center gap-1.5 py-0.5">
            <span
              className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs border ${st.cellClass}`}
            >
              {st.symbol}
            </span>
            <span className="font-medium text-stone-700 truncate">{st.shortLabel}</span>
          </div>
        ))}
      </div>

      {/* ТАБЛИЦА ПОСЕЩАЕМОСТИ */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-xs text-stone-600">
                <th className="sticky left-0 z-20 bg-stone-50 min-w-[138px] max-w-[138px] sm:min-w-[210px] sm:max-w-[210px] px-2.5 sm:px-3.5 py-2.5 font-bold text-stone-800 border-r border-stone-200">
                  Ученик / Остаток
                </th>

                {filteredLessons.map((lesson) => {
                  const grp = groupMap[lesson.groupId];
                  const isCancelled = lesson.status === 'cancelled';
                  return (
                    <th
                      key={lesson.id}
                      className="min-w-[56px] sm:min-w-[68px] px-1 py-2 text-center border-r border-stone-100 align-top"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenLessonDetails(lesson)}
                        className={`w-full rounded-xl p-1 transition flex flex-col items-center ${
                          isCancelled
                            ? 'bg-slate-100 text-slate-500'
                            : 'hover:bg-amber-50 text-stone-800'
                        }`}
                        title={`${formatDateRu(lesson.date)} — ${lesson.topic || 'Без темы'}`}
                      >
                        <span className="font-bold text-xs">{formatShortDateRu(lesson.date)}</span>
                        {selectedGroupId === 'all' && grp && (
                          <span className="text-[10px] text-stone-500 truncate max-w-[52px]">
                            {grp.name}
                          </span>
                        )}
                        {isCancelled ? (
                          <span className="text-[9px] font-bold text-slate-500 uppercase">Отм.</span>
                        ) : (
                          <span className="text-[10px] text-amber-700 truncate max-w-[52px]">
                            {lesson.topic || 'Тема'}
                          </span>
                        )}
                      </button>
                    </th>
                  );
                })}

                <th className="min-w-[64px] px-2 py-2.5 text-center font-semibold border-r border-stone-100">
                  Опл.
                </th>
                <th className="min-w-[64px] px-2 py-2.5 text-center font-semibold border-r border-stone-100">
                  Остаток
                </th>
                <th className="min-w-[92px] px-2.5 py-2.5 text-center font-semibold">
                  Посл. оплата
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-stone-100 text-sm">
              {filteredStudents.map((st) => {
                const stats = studentStatsMap[st.id] || {
                  paidLessons: 0,
                  remainingLessons: 0,
                  lastPaymentDate: null,
                };
                const grp = groupMap[st.groupId];
                const rem = stats.remainingLessons;
                const remBadgeColor =
                  rem <= 0
                    ? 'bg-rose-100 text-rose-800 border-rose-200'
                    : rem <= 2
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-200';

                return (
                  <tr key={st.id} className="hover:bg-stone-50/70">
                    {/* Закреплённый столбец с именем и остатком */}
                    <td className="sticky left-0 z-10 bg-white min-w-[138px] max-w-[138px] sm:min-w-[210px] sm:max-w-[210px] px-2.5 sm:px-3.5 py-2 border-r border-stone-200">
                      <button
                        type="button"
                        onClick={() => onOpenStudentHistory(st.id)}
                        className="text-left w-full group"
                      >
                        <div className="font-semibold text-xs sm:text-sm text-stone-900 group-hover:text-amber-700 truncate">
                          {st.lastName} {st.firstName}
                        </div>
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          {grp && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-600 truncate max-w-[64px]">
                              {grp.name}
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${remBadgeColor}`}
                          >
                            ост: {rem}
                          </span>
                        </div>
                      </button>
                    </td>

                    {/* Ячейки посещаемости по датам */}
                    {filteredLessons.map((lesson) => {
                      const belongsToGroup = lesson.groupId === st.groupId;
                      const statusCode = attendance[`${lesson.id}_${st.id}`];
                      const statusInfo = statusCode ? ATTENDANCE_STATUS[statusCode] : null;

                      if (!belongsToGroup) {
                        return (
                          <td
                            key={lesson.id}
                            className="p-1 text-center border-r border-stone-100 bg-stone-50/50"
                          >
                            <span className="text-stone-300 text-xs">—</span>
                          </td>
                        );
                      }

                      return (
                        <td key={lesson.id} className="p-1 text-center border-r border-stone-100">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCellPopover({
                                lesson,
                                student: st,
                                currentStatus: statusCode || null,
                              })
                            }
                            className={`w-11 h-11 rounded-xl mx-auto flex items-center justify-center font-bold text-base border transition active:scale-95 ${
                              statusInfo
                                ? statusInfo.cellClass
                                : 'bg-stone-50 hover:bg-amber-50 border-stone-200 text-stone-300'
                            }`}
                          >
                            {statusInfo ? statusInfo.symbol : '·'}
                          </button>
                        </td>
                      );
                    })}

                    <td className="px-2 py-2 text-center font-semibold text-stone-700 border-r border-stone-100">
                      {stats.paidLessons}
                    </td>
                    <td className="px-2 py-2 text-center border-r border-stone-100">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-lg text-xs font-bold border ${remBadgeColor}`}
                      >
                        {rem}
                      </span>
                    </td>
                    <td className="px-2.5 py-2 text-center text-xs text-stone-600 whitespace-nowrap">
                      {formatDateRu(stats.lastPaymentDate)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredLessons.length === 0 && (
          <div className="p-6 text-center text-sm text-stone-500">
            Для выбранного фильтра пока нет дат занятий. Нажмите «+ Добавить дату занятия».
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   2. РАЗДЕЛ «ЗАНЯТИЯ И ТЕМЫ»
   ============================================================================ */
function LessonsSection({
  groups,
  students,
  lessons,
  attendance,
  onOpenNewLesson,
  onEditLesson,
  onOpenLessonDetails,
  onOpenCancelLesson,
  onDeleteLesson,
}) {
  const [groupFilter, setGroupFilter] = useState('all');

  const groupMap = useMemo(() => {
    const m = {};
    groups.forEach((g) => {
      m[g.id] = g;
    });
    return m;
  }, [groups]);

  const sortedLessons = useMemo(() => {
    return lessons
      .filter((l) => (groupFilter === 'all' ? true : l.groupId === groupFilter))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [lessons, groupFilter]);

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setGroupFilter('all')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap ${
              groupFilter === 'all'
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-700 border border-stone-200'
            }`}
          >
            Все группы ({lessons.length})
          </button>
          {groups.map((grp) => (
            <button
              key={grp.id}
              type="button"
              onClick={() => setGroupFilter(grp.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap ${
                groupFilter === grp.id
                  ? 'bg-stone-900 text-white'
                  : 'bg-white text-stone-700 border border-stone-200'
              }`}
            >
              {grp.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenNewLesson}
          className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Новое занятие</span>
        </button>
      </div>

      {sortedLessons.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-8 text-center text-sm text-stone-500">
          Занятия ещё не добавлены. Нажмите «Новое занятие», чтобы указать дату и тему урока.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sortedLessons.map((lesson) => {
            const grp = groupMap[lesson.groupId];
            const grpStudents = students.filter((s) => s.groupId === lesson.groupId);
            const isCancelled = lesson.status === 'cancelled';

            let presentCount = 0;
            let absentCount = 0;
            let sickCount = 0;
            grpStudents.forEach((st) => {
              const code = attendance[`${lesson.id}_${st.id}`];
              if (code === 'present') presentCount += 1;
              else if (code === 'absent') absentCount += 1;
              else if (code === 'sick') sickCount += 1;
            });

            return (
              <div
                key={lesson.id}
                className={`bg-white rounded-2xl border p-4 shadow-2xs flex flex-col justify-between gap-3 ${
                  isCancelled ? 'border-slate-300 bg-slate-50/70' : 'border-stone-200'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-stone-900">
                        {formatDateRu(lesson.date)}
                      </span>
                      {grp && (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-semibold">
                          {grp.name}
                        </span>
                      )}
                    </div>
                    {isCancelled ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-xs font-semibold">
                        Отменено преподавателем
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                        По расписанию
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-base text-stone-900">
                    {lesson.topic || 'Тема не указана'}
                  </h3>

                  {isCancelled && lesson.cancelReason && (
                    <p className="text-xs text-slate-600 bg-slate-100 px-3 py-2 rounded-xl">
                      Причина отмены: {lesson.cancelReason}
                    </p>
                  )}

                  {(lesson.materials || lesson.technique) && (
                    <div className="text-xs text-stone-600 space-y-1">
                      {lesson.materials && (
                        <div>
                          <span className="font-semibold text-stone-700">Материалы:</span>{' '}
                          {lesson.materials}
                        </div>
                      )}
                      {lesson.technique && (
                        <div>
                          <span className="font-semibold text-stone-700">Техника:</span>{' '}
                          {lesson.technique}
                        </div>
                      )}
                    </div>
                  )}

                  {lesson.notes && (
                    <p className="text-xs text-stone-500 italic bg-stone-50 px-2.5 py-1.5 rounded-lg">
                      {lesson.notes}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-stone-100 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs text-stone-600">
                    <span>В группе: {grpStudents.length}</span>
                    <span>·</span>
                    <span className="text-emerald-700 font-semibold">✓ {presentCount}</span>
                    <span className="text-rose-700 font-semibold">× {absentCount}</span>
                    <span className="text-amber-700 font-semibold">Б {sickCount}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenLessonDetails(lesson)}
                      className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-semibold"
                    >
                      Список и отметки
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditLesson(lesson)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 text-stone-700 text-xs font-semibold hover:bg-stone-50"
                    >
                      Изм.
                    </button>
                    {!isCancelled && (
                      <button
                        type="button"
                        onClick={() => onOpenCancelLesson(lesson)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                      >
                        Отменить урок
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteLesson(lesson)}
                      className="min-h-[40px] p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                      title="Удалить занятие"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   3. РАЗДЕЛ «УЧЕНИКИ И ГРУППЫ»
   ============================================================================ */
function StudentsSection({
  groups,
  students,
  studentStatsMap,
  onOpenGroupModal,
  onDeleteGroup,
  onOpenNewStudent,
  onEditStudent,
  onDeleteStudent,
  onOpenPaymentForStudent,
  onOpenStudentHistory,
}) {
  const [groupFilter, setGroupFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortByBalance, setSortByBalance] = useState(true);

  const groupMap = useMemo(() => {
    const m = {};
    groups.forEach((g) => {
      m[g.id] = g;
    });
    return m;
  }, [groups]);

  const filteredStudents = useMemo(() => {
    return students
      .filter((s) => (groupFilter === 'all' ? true : s.groupId === groupFilter))
      .filter((s) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) ||
          (s.parentName || '').toLowerCase().includes(q) ||
          (s.phone || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortByBalance) {
          const remA = studentStatsMap[a.id]?.remainingLessons ?? 0;
          const remB = studentStatsMap[b.id]?.remainingLessons ?? 0;
          if (remA !== remB) return remA - remB;
        }
        return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'ru');
      });
  }, [students, groupFilter, search, sortByBalance, studentStatsMap]);

  return (
    <div className="space-y-4">
      {/* Блок групп */}
      <div className="bg-white rounded-2xl border border-stone-200 p-3.5 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-800">Учебные группы ({groups.length})</h2>
          <button
            type="button"
            onClick={onOpenGroupModal}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Группа</span>
          </button>
        </div>

        {groups.length === 0 ? (
          <p className="text-xs text-stone-500">
            Создайте хотя бы одну группу (например, «Младшая 4–6 лет» или «Старшая»), чтобы
            добавлять учеников.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {groups.map((grp) => {
              const count = students.filter((s) => s.groupId === grp.id).length;
              return (
                <div
                  key={grp.id}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs"
                >
                  <div>
                    <span className="font-bold text-stone-800">{grp.name}</span>
                    {grp.description && (
                      <span className="text-stone-500 ml-1">({grp.description})</span>
                    )}
                    <span className="ml-1.5 text-amber-700 font-semibold">· {count} уч.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteGroup(grp)}
                    className="text-stone-400 hover:text-rose-600 p-0.5"
                    title="Удалить группу"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Панель учеников */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по фамилии, имени, родителю..."
            className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-2xl border border-stone-200 bg-white text-sm"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSortByBalance((v) => !v)}
            className="min-h-[44px] px-3.5 py-2 rounded-2xl border border-stone-200 bg-white text-xs sm:text-sm font-semibold text-stone-700"
          >
            {sortByBalance ? 'Сначала с малым остатком' : 'По алфавиту'}
          </button>

          <button
            type="button"
            onClick={onOpenNewStudent}
            disabled={groups.length === 0}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-semibold text-sm flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Ученик</span>
          </button>
        </div>
      </div>

      {/* Фильтр групп */}
      {groups.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setGroupFilter('all')}
            className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
              groupFilter === 'all'
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-700 border border-stone-200'
            }`}
          >
            Все ({students.length})
          </button>
          {groups.map((grp) => (
            <button
              key={grp.id}
              type="button"
              onClick={() => setGroupFilter(grp.id)}
              className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                groupFilter === grp.id
                  ? 'bg-stone-900 text-white'
                  : 'bg-white text-stone-700 border border-stone-200'
              }`}
            >
              {grp.name}
            </button>
          ))}
        </div>
      )}

      {/* Список карточек учеников */}
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-8 text-center text-sm text-stone-500">
          {groups.length === 0
            ? 'Сначала создайте группу выше, а затем добавьте учеников.'
            : 'Ученики не найдены. Нажмите «+ Ученик», чтобы добавить ребёнка.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredStudents.map((st) => {
            const grp = groupMap[st.groupId];
            const stats = studentStatsMap[st.id] || {
              paidLessons: 0,
              usedLessons: 0,
              remainingLessons: 0,
            };
            const rem = stats.remainingLessons;
            const remClass =
              rem <= 0
                ? 'bg-rose-100 text-rose-800 border-rose-200'
                : rem <= 2
                ? 'bg-amber-100 text-amber-800 border-amber-200'
                : 'bg-emerald-100 text-emerald-800 border-emerald-200';

            return (
              <div
                key={st.id}
                className="bg-white rounded-2xl border border-stone-200 p-4 shadow-2xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base text-stone-900">
                        {st.lastName} {st.firstName}
                      </h3>
                      {grp && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-xs font-medium">
                          {grp.name}
                        </span>
                      )}
                    </div>
                    <div className={`px-2.5 py-1 rounded-xl border text-center ${remClass}`}>
                      <div className="text-[10px] uppercase font-bold">Остаток</div>
                      <div className="text-base font-extrabold leading-tight">{rem}</div>
                    </div>
                  </div>

                  {(st.parentName || st.phone) && (
                    <div className="text-xs text-stone-600 flex items-center gap-2 flex-wrap">
                      {st.parentName && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-stone-400" />
                          {st.parentName}
                        </span>
                      )}
                      {st.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-stone-400" />
                          {st.phone}
                        </span>
                      )}
                    </div>
                  )}

                  {st.notes && <p className="text-xs text-stone-500">{st.notes}</p>}

                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                    <div className="bg-stone-50 px-2.5 py-1.5 rounded-xl">
                      <span className="text-stone-500">Оплачено:</span>{' '}
                      <span className="font-bold text-stone-800">{stats.paidLessons} зан.</span>
                    </div>
                    <div className="bg-stone-50 px-2.5 py-1.5 rounded-xl">
                      <span className="text-stone-500">Использовано:</span>{' '}
                      <span className="font-bold text-stone-800">{stats.usedLessons} зан.</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => onOpenPaymentForStudent(st.id)}
                    className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    + Оплата
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenStudentHistory(st.id)}
                    className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-semibold"
                  >
                    Карточка
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditStudent(st)}
                    className="min-h-[40px] p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"
                    title="Редактировать"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteStudent(st)}
                    className="min-h-[40px] p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                    title="Удалить"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   4. РАЗДЕЛ «ОПЛАТЫ И АБОНЕМЕНТЫ»
   ============================================================================ */
function PaymentsSection({
  groups,
  students,
  payments,
  studentStatsMap,
  onOpenPaymentModal,
  onDeletePayment,
  onOpenStudentHistory,
}) {
  const [studentFilter, setStudentFilter] = useState('all');

  const studentMap = useMemo(() => {
    const m = {};
    students.forEach((s) => {
      m[s.id] = s;
    });
    return m;
  }, [students]);

  const groupMap = useMemo(() => {
    const m = {};
    groups.forEach((g) => {
      m[g.id] = g;
    });
    return m;
  }, [groups]);

  const sortedPayments = useMemo(() => {
    return payments
      .filter((p) => (studentFilter === 'all' ? true : p.studentId === studentFilter))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [payments, studentFilter]);

  const totalAmount = useMemo(() => {
    return sortedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  }, [sortedPayments]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs">
        <div>
          <div className="text-xs text-stone-500">Общая сумма по выбранным оплатам</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-0.5">
            {formatMoney(totalAmount)}
          </div>
          <div className="text-[11px] text-stone-500 mt-0.5">
            Все абонементы бессрочные и действуют до полного использования занятий
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenPaymentModal('')}
          disabled={students.length === 0}
          className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Оформить абонемент</span>
        </button>
      </div>

      {students.length > 0 && (
        <div>
          <select
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
            className="w-full sm:max-w-xs min-h-[44px] px-3.5 py-2 rounded-2xl border border-stone-200 bg-white text-sm font-medium"
          >
            <option value="all">Все ученики ({payments.length} оплат)</option>
            {students.map((st) => (
              <option key={st.id} value={st.id}>
                {st.lastName} {st.firstName}
              </option>
            ))}
          </select>
        </div>
      )}

      {sortedPayments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-8 text-center text-sm text-stone-500">
          Записей об оплатах пока нет. Нажмите «+ Оформить абонемент».
        </div>
      ) : (
        <>
          {/* Мобильный карточный вид */}
          <div className="space-y-2.5 sm:hidden">
            {sortedPayments.map((pay) => {
              const st = studentMap[pay.studentId];
              const grp = st ? groupMap[st.groupId] : null;
              const rem = st ? studentStatsMap[st.id]?.remainingLessons ?? 0 : 0;

              return (
                <div
                  key={pay.id}
                  className="bg-white rounded-2xl border border-stone-200 p-3.5 shadow-2xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => st && onOpenStudentHistory(st.id)}
                        className="font-bold text-sm text-stone-900 text-left"
                      >
                        {st ? `${st.lastName} ${st.firstName}` : 'Удалённый ученик'}
                      </button>
                      <div className="text-xs text-stone-500 mt-0.5">
                        {formatDateRu(pay.date)} {grp ? `· ${grp.name}` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-sm text-emerald-700">
                        {formatMoney(pay.amount)}
                      </div>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                        +{pay.lessonsCount} зан.
                      </span>
                    </div>
                  </div>

                  {pay.comment && (
                    <p className="text-xs text-stone-600 bg-stone-50 px-2.5 py-1.5 rounded-lg">
                      {pay.comment}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-stone-100 text-xs">
                    <span className="text-stone-500">
                      Текущий остаток ученика: <strong className="text-stone-800">{rem} зан.</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeletePayment(pay)}
                      className="text-rose-600 font-semibold px-2 py-1"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Таблица для компьютера */}
          <div className="hidden sm:block bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-2xs">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs text-stone-600">
                  <th className="px-4 py-3 font-bold">Дата оплаты</th>
                  <th className="px-4 py-3 font-bold">Ученик</th>
                  <th className="px-4 py-3 font-bold">Занятий</th>
                  <th className="px-4 py-3 font-bold">Сумма</th>
                  <th className="px-4 py-3 font-bold">Комментарий</th>
                  <th className="px-4 py-3 text-right font-bold">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {sortedPayments.map((pay) => {
                  const st = studentMap[pay.studentId];
                  const grp = st ? groupMap[st.groupId] : null;
                  return (
                    <tr key={pay.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 whitespace-nowrap">{formatDateRu(pay.date)}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => st && onOpenStudentHistory(st.id)}
                          className="font-semibold text-stone-900 hover:text-amber-700"
                        >
                          {st ? `${st.lastName} ${st.firstName}` : 'Удалённый ученик'}
                        </button>
                        {grp && <span className="ml-2 text-xs text-stone-500">({grp.name})</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs">
                          +{pay.lessonsCount} зан.
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700 whitespace-nowrap">
                        {formatMoney(pay.amount)}
                      </td>
                      <td className="px-4 py-3 text-stone-600">{pay.comment || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeletePayment(pay)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Удалить оплату"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

/* ============================================================================
   5. РАЗДЕЛ «ИСТОРИЯ УЧЕНИКА» + ГЕНЕРАЦИЯ ОТЧЁТА В JPG
   ============================================================================ */
function StudentHistorySection({
  studioName,
  groups,
  students,
  lessons,
  attendance,
  studentStatsMap,
  selectedStudentId,
  onSelectStudent,
  onOpenPaymentForStudent,
  onOpenReportModal,
  onGoToStudents,
}) {
  const [statusFilter, setStatusFilter] = useState('all');

  const activeStudent = useMemo(() => {
    if (students.length === 0) return null;
    return students.find((s) => s.id === selectedStudentId) || students[0];
  }, [students, selectedStudentId]);

  const groupMap = useMemo(() => {
    const m = {};
    groups.forEach((g) => {
      m[g.id] = g;
    });
    return m;
  }, [groups]);

  const timelineItems = useMemo(() => {
    if (!activeStudent) return [];
    return lessons
      .filter((l) => l.groupId === activeStudent.groupId)
      .map((l) => {
        const statusCode = attendance[`${l.id}_${activeStudent.id}`] || null;
        return {
          lesson: l,
          statusCode,
          statusInfo: statusCode ? ATTENDANCE_STATUS[statusCode] : null,
        };
      })
      .filter((item) => {
        if (statusFilter === 'all') return true;
        return item.statusCode === statusFilter;
      })
      .sort((a, b) => (b.lesson.date || '').localeCompare(a.lesson.date || ''));
  }, [activeStudent, lessons, attendance, statusFilter]);

  if (!activeStudent) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200 p-8 text-center space-y-3 max-w-md mx-auto">
        <p className="text-sm text-stone-600">Пока нет ни одного ученика в журнале.</p>
        <button
          type="button"
          onClick={onGoToStudents}
          className="min-h-[44px] px-4 py-2 rounded-2xl bg-stone-900 text-white text-sm font-semibold"
        >
          Перейти к добавлению учеников
        </button>
      </div>
    );
  }

  const grp = groupMap[activeStudent.groupId];
  const stats = studentStatsMap[activeStudent.id] || {
    paidLessons: 0,
    totalPaidMoney: 0,
    attendedCount: 0,
    unexcusedCount: 0,
    sickCount: 0,
    cancelledCount: 0,
    usedLessons: 0,
    remainingLessons: 0,
    paymentsList: [],
  };

  // Генерация сводки об оплатах и посещаемости в формате JPG
  const handleCreateJpgReport = () => {
    const allLessonsForStudent = lessons
      .filter((l) => l.groupId === activeStudent.groupId)
      .map((l) => {
        const code = attendance[`${l.id}_${activeStudent.id}`] || null;
        return {
          date: formatDateRu(l.date),
          topic: l.topic || 'Занятие по программе',
          statusText: code ? `${ATTENDANCE_STATUS[code].symbol} ${ATTENDANCE_STATUS[code].shortLabel}` : '—',
          code,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 18);

    const recentPayments = stats.paymentsList.slice(0, 6);

    const scale = 2;
    const width = 760;
    const headerHeight = 250;
    const statsHeight = 140;
    const paymentsHeight = 75 + Math.max(1, recentPayments.length) * 38;
    const lessonsHeight = 90 + Math.max(1, allLessonsForStudent.length) * 42;
    const footerHeight = 60;
    const totalHeight = headerHeight + statsHeight + paymentsHeight + lessonsHeight + footerHeight;

    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = totalHeight * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(scale, scale);

    // Фон
    ctx.fillStyle = '#FAF7F2';
    ctx.fillRect(0, 0, width, totalHeight);

    // Верхняя шапка
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(0, 0, width, 118);

    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`ХУДОЖЕСТВЕННАЯ СТУДИЯ «${studioName.toUpperCase()}»`, 36, 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`${activeStudent.lastName} ${activeStudent.firstName}`, 36, 78);

    ctx.fillStyle = '#D6D3D1';
    ctx.font = '14px sans-serif';
    ctx.fillText(
      `Группа: ${grp ? grp.name : '—'}   ·   Отчёт сформирован: ${formatDateRu(getTodayISO())}`,
      36,
      102
    );

    // Карточка остатка занятий
    const rem = stats.remainingLessons;
    ctx.fillStyle = rem <= 0 ? '#FFE4E6' : rem <= 2 ? '#FEF3C7' : '#DCFCE7';
    ctx.beginPath();
    ctx.roundRect(36, 138, width - 72, 92, 16);
    ctx.fill();

    ctx.fillStyle = rem <= 0 ? '#9F1239' : rem <= 2 ? '#92400E' : '#166534';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('ОСТАТОК ЗАНЯТИЙ ПО АБОНЕМЕНТУ (БЕССРОЧНЫЙ)', 58, 166);

    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(`${rem} зан.`, 58, 210);

    ctx.font = '14px sans-serif';
    ctx.fillText(
      `Оплачено: ${stats.paidLessons} зан.  |  Использовано: ${stats.usedLessons} зан.`,
      240,
      204
    );

    // Сводные блоки статистики
    let y = 250;
    const boxW = (width - 72 - 24) / 3;
    const statBoxes = [
      { title: 'ОПЛАЧЕНО ВСЕГО', val: `${stats.paidLessons} зан.`, sub: formatMoney(stats.totalPaidMoney) },
      { title: 'ПОСЕЩЕНИЯ И ПРОПУСКИ', val: `${stats.usedLessons} зан.`, sub: `✓ ${stats.attendedCount}   ·   × ${stats.unexcusedCount}` },
      { title: 'СОХРАНЕНО (СПРАВКА / ОТМЕНА)', val: `${stats.sickCount + stats.cancelledCount} зан.`, sub: `Б ${stats.sickCount}   ·   О ${stats.cancelledCount}` },
    ];

    statBoxes.forEach((b, idx) => {
      const bx = 36 + idx * (boxW + 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(bx, y, boxW, 110, 14);
      ctx.fill();
      ctx.strokeStyle = '#E7E5E4';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#78716C';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(b.title, bx + 16, y + 28);

      ctx.fillStyle = '#1C1917';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(b.val, bx + 16, y + 62);

      ctx.fillStyle = '#57534E';
      ctx.font = '13px sans-serif';
      ctx.fillText(b.sub, bx + 16, y + 88);
    });

    // Блок истории оплат
    y += 134;
    ctx.fillStyle = '#1C1917';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('История оплат и абонементов', 36, y + 16);
    y += 32;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(36, y, width - 72, Math.max(1, recentPayments.length) * 38 + 16, 14);
    ctx.fill();
    ctx.strokeStyle = '#E7E5E4';
    ctx.stroke();

    if (recentPayments.length === 0) {
      ctx.fillStyle = '#78716C';
      ctx.font = '14px sans-serif';
      ctx.fillText('Оплаты ещё не вносились', 54, y + 32);
      y += 54;
    } else {
      recentPayments.forEach((p, idx) => {
        const rowY = y + 30 + idx * 38;
        ctx.fillStyle = '#44403C';
        ctx.font = '14px sans-serif';
        ctx.fillText(formatDateRu(p.date), 54, rowY);

        ctx.fillStyle = '#15803D';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(`+${p.lessonsCount} зан.`, 180, rowY);

        ctx.fillStyle = '#1C1917';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(formatMoney(p.amount), 300, rowY);

        if (p.comment) {
          ctx.fillStyle = '#78716C';
          ctx.font = '13px sans-serif';
          ctx.fillText(String(p.comment).slice(0, 32), 460, rowY);
        }
      });
      y += recentPayments.length * 38 + 26;
    }

    // Блок посещаемости и тем занятий
    y += 18;
    ctx.fillStyle = '#1C1917';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('Посещаемость и темы занятий', 36, y + 16);
    y += 32;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(36, y, width - 72, Math.max(1, allLessonsForStudent.length) * 42 + 16, 14);
    ctx.fill();
    ctx.strokeStyle = '#E7E5E4';
    ctx.stroke();

    if (allLessonsForStudent.length === 0) {
      ctx.fillStyle = '#78716C';
      ctx.font = '14px sans-serif';
      ctx.fillText('Занятия по группе ещё не проводились', 54, y + 34);
    } else {
      allLessonsForStudent.forEach((item, idx) => {
        const rowY = y + 32 + idx * 42;
        if (idx > 0) {
          ctx.strokeStyle = '#F5F5F4';
          ctx.beginPath();
          ctx.moveTo(50, rowY - 24);
          ctx.lineTo(width - 50, rowY - 24);
          ctx.stroke();
        }

        ctx.fillStyle = '#57534E';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(item.date, 54, rowY);

        ctx.fillStyle = '#1C1917';
        ctx.font = '14px sans-serif';
        ctx.fillText(String(item.topic).slice(0, 42), 160, rowY);

        ctx.fillStyle =
          item.code === 'present'
            ? '#15803D'
            : item.code === 'absent'
            ? '#BE123C'
            : item.code === 'sick'
            ? '#B45309'
            : '#475569';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(item.statusText, width - 175, rowY);
      });
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const fileName = `otchet_${activeStudent.lastName}_${activeStudent.firstName}_${getTodayISO()}.jpg`;

    onOpenReportModal({
      dataUrl,
      fileName,
      studentName: `${activeStudent.lastName} ${activeStudent.firstName}`,
    });
  };

  return (
    <div className="space-y-4">
      {/* Выбор ученика и кнопки */}
      <div className="bg-white rounded-2xl border border-stone-200 p-3.5 sm:p-4 space-y-3 shadow-2xs">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
            Карточка ученика:
          </label>
          <select
            value={activeStudent.id}
            onChange={(e) => onSelectStudent(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2 rounded-2xl border border-stone-300 bg-stone-50 font-bold text-stone-900 text-base"
          >
            {students.map((st) => {
              const g = groupMap[st.groupId];
              return (
                <option key={st.id} value={st.id}>
                  {st.lastName} {st.firstName} {g ? `(${g.name})` : ''}
                </option>
              );
            })}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenPaymentForStudent(activeStudent.id)}
            className="min-h-[46px] px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Оплата</span>
          </button>

          <button
            type="button"
            onClick={handleCreateJpgReport}
            className="min-h-[46px] px-3.5 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-2xs"
          >
            <FileText className="w-4 h-4" />
            <span>Создать отчёт</span>
          </button>
        </div>
      </div>

      {/* Индивидуальная карточка сводки */}
      <div className="bg-white rounded-3xl border border-stone-200 p-4 sm:p-6 space-y-4 shadow-2xs">
        <div className="text-center space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
            Студия «{studioName}» · Индивидуальный учёт
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900">
            {activeStudent.lastName} {activeStudent.firstName}
          </h2>
          <div className="text-xs sm:text-sm text-stone-600 flex items-center justify-center gap-2 flex-wrap">
            {grp && (
              <span className="px-2.5 py-0.5 rounded-lg bg-stone-100 font-semibold text-stone-800">
                {grp.name}
              </span>
            )}
            {activeStudent.phone && <span>· {activeStudent.phone}</span>}
            {activeStudent.parentName && <span>({activeStudent.parentName})</span>}
          </div>
          {activeStudent.notes && (
            <p className="text-xs text-stone-500 pt-1">{activeStudent.notes}</p>
          )}
        </div>

        {/* Остаток занятий */}
        <div
          className={`rounded-2xl border p-4 text-center ${
            stats.remainingLessons <= 0
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : stats.remainingLessons <= 2
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="text-xs font-bold uppercase tracking-wider opacity-80">
            Остаток занятий
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold my-1">{stats.remainingLessons}</div>
          <div className="text-xs opacity-80">Бессрочный абонемент</div>
        </div>

        {/* Счётчики */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-stone-50 rounded-2xl p-3 border border-stone-200/80">
            <div className="text-[11px] text-stone-500">Оплачено всего</div>
            <div className="text-base sm:text-lg font-extrabold text-stone-900 mt-0.5">
              {stats.paidLessons} зан.
            </div>
            <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">
              {formatMoney(stats.totalPaidMoney)}
            </div>
          </div>

          <div className="bg-stone-50 rounded-2xl p-3 border border-stone-200/80">
            <div className="text-[11px] text-stone-500">Использовано</div>
            <div className="text-base sm:text-lg font-extrabold text-stone-900 mt-0.5">
              {stats.usedLessons} зан.
            </div>
            <div className="text-[11px] text-stone-600 mt-0.5">
              ✓ {stats.attendedCount} · × {stats.unexcusedCount}
            </div>
          </div>

          <div className="bg-stone-50 rounded-2xl p-3 border border-stone-200/80">
            <div className="text-[11px] text-stone-500">Сохранено</div>
            <div className="text-base sm:text-lg font-extrabold text-stone-900 mt-0.5">
              {stats.sickCount + stats.cancelledCount} зан.
            </div>
            <div className="text-[11px] text-stone-600 mt-0.5">
              Б {stats.sickCount} · О {stats.cancelledCount}
            </div>
          </div>
        </div>
      </div>

      {/* История оплат ученика */}
      <div className="bg-white rounded-3xl border border-stone-200 p-4 sm:p-5 space-y-3 shadow-2xs">
        <h3 className="font-bold text-base text-stone-900">
          История оплат ({stats.paymentsList.length})
        </h3>

        {stats.paymentsList.length === 0 ? (
          <p className="text-xs text-stone-500">Оплаты для этого ученика ещё не оформлялись.</p>
        ) : (
          <div className="space-y-2">
            {stats.paymentsList.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-stone-50 border border-stone-100 text-xs sm:text-sm"
              >
                <div>
                  <div className="font-bold text-stone-900">
                    {formatDateRu(p.date)} · +{p.lessonsCount} зан.
                  </div>
                  {p.comment && <div className="text-stone-500 text-xs mt-0.5">{p.comment}</div>}
                </div>
                <div className="font-extrabold text-emerald-700 whitespace-nowrap">
                  {formatMoney(p.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Хронология занятий и тем */}
      <div className="bg-white rounded-3xl border border-stone-200 p-4 sm:p-5 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-stone-900">Хронология занятий и тем</h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[38px] px-3 py-1 rounded-xl border border-stone-200 bg-stone-50 text-xs font-semibold"
          >
            <option value="all">Все отметки</option>
            <option value="present">✓ Был</option>
            <option value="absent">× Пропуск без справки</option>
            <option value="sick">Б Болезнь (сохранено)</option>
            <option value="cancelled">О Отмена преподавателем</option>
          </select>
        </div>

        {timelineItems.length === 0 ? (
          <p className="text-xs text-stone-500">Занятия по выбранному фильтру отсутствуют.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {timelineItems.map(({ lesson, statusInfo }) => (
              <div key={lesson.id} className="py-3 flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-stone-500">
                    {formatDateRu(lesson.date)}
                  </div>
                  <div className="font-semibold text-sm text-stone-900">
                    {lesson.topic || 'Занятие по программе'}
                  </div>
                  {(lesson.technique || lesson.materials) && (
                    <div className="text-xs text-stone-500">
                      {[lesson.technique, lesson.materials].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  {lesson.notes && (
                    <div className="text-xs text-stone-400 italic">{lesson.notes}</div>
                  )}
                </div>

                <div className="shrink-0">
                  {statusInfo ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-bold ${statusInfo.badgeClass}`}
                    >
                      <span>{statusInfo.symbol}</span>
                      <span>{statusInfo.shortLabel}</span>
                    </span>
                  ) : (
                    <span className="inline-block px-2.5 py-1 rounded-xl bg-stone-100 text-stone-500 text-xs">
                      Нет отметки
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   МОДАЛЬНЫЕ ОКНА И НИЖНИЕ ШТОРКИ (BOTTOM SHEETS)
   ============================================================================ */

function LessonFormModal({ groups, lesson, onClose, onSave, onGoToGroups }) {
  const [date, setDate] = useState(lesson?.date || getTodayISO());
  const [groupId, setGroupId] = useState(lesson?.groupId || groups[0]?.id || '');
  const [topic, setTopic] = useState(lesson?.topic || '');
  const [materials, setMaterials] = useState(lesson?.materials || '');
  const [technique, setTechnique] = useState(lesson?.technique || '');
  const [notes, setNotes] = useState(lesson?.notes || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!date || !groupId) return;
    onSave({
      id: lesson?.id,
      date,
      groupId,
      topic: topic.trim(),
      materials: materials.trim(),
      technique: technique.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 space-y-3.5 max-h-[92vh] overflow-y-auto animate-sheet-up"
      >
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto sm:hidden" />
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <h3 className="text-lg font-bold text-stone-900">
            {lesson ? 'Редактировать занятие' : 'Новое занятие'}
          </h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-stone-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {groups.length === 0 ? (
          <div className="py-4 text-center space-y-3">
            <p className="text-sm text-stone-600">
              Сначала нужно создать хотя бы одну группу учеников.
            </p>
            <button
              type="button"
              onClick={onGoToGroups}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold"
            >
              Создать группу
            </button>
          </div>
        ) : (
          <>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Дата занятия *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Группа *</label>
              <select
                required
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Тема занятия *
              </label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Например: Зимний лес. Рисуем гуашью"
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Материалы</label>
              <input
                type="text"
                value={materials}
                onChange={(e) => setMaterials(e.target.value)}
                placeholder="Гуашь, бумага А3, кисти №8 и №3"
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Техника выполнения
              </label>
              <input
                type="text"
                value={technique}
                onChange={(e) => setTechnique(e.target.value)}
                placeholder="Живопись гуашью / аппликация / пастель"
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Дополнительные заметки
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Комментарии по ходу урока..."
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
              />
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm"
              >
                Сохранить
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

function LessonDetailsModal({
  lesson,
  group,
  students,
  attendance,
  studentStatsMap,
  onSetAttendance,
  onEdit,
  onOpenCancel,
  onDelete,
  onClose,
}) {
  const isCancelled = lesson.status === 'cancelled';

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-xl w-full p-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 space-y-4 max-h-[92vh] overflow-y-auto animate-sheet-up">
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto sm:hidden" />
        <div className="flex items-start justify-between gap-2 pb-2 border-b border-stone-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-700">{formatDateRu(lesson.date)}</span>
              {group && (
                <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-xs font-semibold">
                  {group.name}
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-stone-900 mt-1">
              {lesson.topic || 'Занятие по программе'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-stone-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {isCancelled && (
          <div className="p-3 rounded-2xl bg-slate-100 border border-slate-300 text-xs text-slate-700">
            <strong>Отменено преподавателем:</strong> {lesson.cancelReason || 'Без указания причины'}
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase text-stone-500">
            Отметки учеников группы ({students.length})
          </div>

          {students.length === 0 ? (
            <p className="text-xs text-stone-500">В этой группе пока нет учеников.</p>
          ) : (
            <div className="space-y-2">
              {students.map((st) => {
                const currentCode = attendance[`${lesson.id}_${st.id}`] || null;
                const rem = studentStatsMap[st.id]?.remainingLessons ?? 0;

                return (
                  <div
                    key={st.id}
                    className="p-2.5 rounded-2xl border border-stone-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-stone-900 truncate">
                        {st.lastName} {st.firstName}
                      </div>
                      <div className="text-[11px] text-stone-500">Остаток: {rem} зан.</div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {Object.values(ATTENDANCE_STATUS).map((info) => {
                        const active = currentCode === info.code;
                        return (
                          <button
                            key={info.code}
                            type="button"
                            onClick={() =>
                              onSetAttendance(lesson.id, st.id, active ? null : info.code)
                            }
                            className={`w-10 h-10 rounded-xl font-bold text-sm border transition ${
                              active
                                ? info.cellClass
                                : 'bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100'
                            }`}
                            title={info.label}
                          >
                            {info.symbol}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
          <button
            type="button"
            onClick={onEdit}
            className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 text-stone-800 text-xs font-semibold"
          >
            Редактировать тему
          </button>
          {!isCancelled && (
            <button
              type="button"
              onClick={onOpenCancel}
              className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Отменить урок</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDelete}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold"
          >
            Удалить
          </button>
        </div>
      </div>
    </div>
  );
}

function CancelLessonModal({ lesson, group, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [doReschedule, setDoReschedule] = useState(true);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [newTopic, setNewTopic] = useState(lesson.topic || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm({
      lesson,
      reason,
      rescheduleDate: doReschedule ? rescheduleDate : '',
      newTopic,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 space-y-3.5 max-h-[92vh] overflow-y-auto animate-sheet-up"
      >
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto sm:hidden" />
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <h3 className="text-lg font-bold text-stone-900">Отмена занятия преподавателем</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-stone-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
          <div>
            <strong>Дата:</strong> {formatDateRu(lesson.date)} ·{' '}
            <strong>Группа:</strong> {group ? group.name : '—'}
          </div>
          <div>
            Всем ученикам группы автоматически проставится отметка <strong>«О»</strong>. Занятия с
            абонементов <strong>не списываются</strong>.
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Причина отмены</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Например: болезнь преподавателя / праздничный день"
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
          />
        </div>

        <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
          <input
            type="checkbox"
            checked={doReschedule}
            onChange={(e) => setDoReschedule(e.target.checked)}
            className="w-4 h-4 rounded accent-amber-600"
          />
          <span className="text-sm font-semibold text-stone-800">
            Перенести занятие на новую дату
          </span>
        </label>

        {doReschedule && (
          <div className="space-y-3 pl-1">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Новая дата занятия *
              </label>
              <input
                type="date"
                required={doReschedule}
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Тема перенесённого занятия
              </label>
              <input
                type="text"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
              />
            </div>
          </div>
        )}

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm"
          >
            Отмена
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm flex items-center justify-center gap-1"
          >
            <span>Подтвердить</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

function StudentFormModal({ groups, student, onClose, onSave }) {
  const [lastName, setLastName] = useState(student?.lastName || '');
  const [firstName, setFirstName] = useState(student?.firstName || '');
  const [groupId, setGroupId] = useState(student?.groupId || groups[0]?.id || '');
  const [parentName, setParentName] = useState(student?.parentName || '');
  const [phone, setPhone] = useState(student?.phone || '');
  const [notes, setNotes] = useState(student?.notes || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!lastName.trim() || !firstName.trim() || !groupId) return;
    onSave({
      id: student?.id,
      lastName: lastName.trim(),
      firstName: firstName.trim(),
      groupId,
      parentName: parentName.trim(),
      phone: phone.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 space-y-3.5 max-h-[92vh] overflow-y-auto animate-sheet-up"
      >
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto sm:hidden" />
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <h3 className="text-lg font-bold text-stone-900">
            {student ? 'Редактировать ученика' : 'Новый ученик'}
          </h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-stone-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Фамилия *</label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Иванова"
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-stone-300 bg-stone-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Имя *</label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Алиса"
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-stone-300 bg-stone-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Группа *</label>
          <select
            required
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Имя родителя</label>
            <input
              type="text"
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
              placeholder="Елена"
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-stone-300 bg-stone-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Телефон</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998 90 ..."
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-stone-300 bg-stone-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Заметка</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Возраст, особенности..."
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
          />
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm"
          >
            Отмена
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm"
          >
            Сохранить
          </button>
        </div>
      </form>
    </div>
  );
}

function GroupFormModal({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name, description);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 space-y-3.5 animate-sheet-up"
      >
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto sm:hidden" />
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <h3 className="text-lg font-bold text-stone-900">Новая группа</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-stone-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">
            Название группы *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Например: Младшая группа"
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">
            Возраст / расписание (необязательно)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="5–7 лет, Вт/Чт 16:00"
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
          />
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm"
          >
            Отмена
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-stone-900 text-white font-semibold text-sm"
          >
            Добавить группу
          </button>
        </div>
      </form>
    </div>
  );
}

function PaymentFormModal({ students, groups, preselectedStudentId, onClose, onSave }) {
  const [studentId, setStudentId] = useState(preselectedStudentId || students[0]?.id || '');
  const [lessonsCount, setLessonsCount] = useState(12);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [comment, setComment] = useState('');

  const groupMap = useMemo(() => {
    const m = {};
    groups.forEach((g) => {
      m[g.id] = g;
    });
    return m;
  }, [groups]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!studentId || Number(lessonsCount) <= 0) return;
    onSave({
      studentId,
      lessonsCount: Number(lessonsCount),
      amount: Number(amount) || 0,
      date,
      comment,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 space-y-3.5 max-h-[92vh] overflow-y-auto animate-sheet-up"
      >
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto sm:hidden" />
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <h3 className="text-lg font-bold text-stone-900">Оплата / Абонемент</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-stone-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Ученик *</label>
          <select
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
          >
            {students.map((st) => {
              const g = groupMap[st.groupId];
              return (
                <option key={st.id} value={st.id}>
                  {st.lastName} {st.firstName} {g ? `(${g.name})` : ''}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">
            Количество оплаченных занятий *
          </label>
          <div className="grid grid-cols-3 gap-2 mb-2">
            <button
              type="button"
              onClick={() => setLessonsCount(12)}
              className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                Number(lessonsCount) === 12
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-stone-50 text-stone-700 border-stone-200'
              }`}
            >
              12 занятий
            </button>
            <button
              type="button"
              onClick={() => setLessonsCount(8)}
              className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                Number(lessonsCount) === 8
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-stone-50 text-stone-700 border-stone-200'
              }`}
            >
              8 занятий
            </button>
            <button
              type="button"
              onClick={() => setLessonsCount(4)}
              className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                Number(lessonsCount) === 4
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-stone-50 text-stone-700 border-stone-200'
              }`}
            >
              4 занятия
            </button>
          </div>
          <input
            type="number"
            min="1"
            max="200"
            required
            value={lessonsCount}
            onChange={(e) => setLessonsCount(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 font-bold"
          />
          <p className="text-[11px] text-emerald-700 mt-1">
            Абонемент бессрочный — действует до полного использования всех занятий.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Сумма (сум)</label>
            <input
              type="number"
              min="0"
              step="1000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="480000"
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-stone-300 bg-stone-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Дата оплаты *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-stone-300 bg-stone-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Комментарий</label>
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Наличные / Payme / Click..."
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50"
          />
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm"
          >
            Отмена
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
          >
            Зачислить
          </button>
        </div>
      </form>
    </div>
  );
}

function BackupModal({ counts, onExport, onImport, onReset, onClose }) {
  const fileInputRef = useRef(null);

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 space-y-4 max-h-[90vh] overflow-y-auto animate-sheet-up">
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto sm:hidden" />
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <h3 className="text-lg font-bold text-stone-900">Хранение и резервная копия</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-stone-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
          <div className="font-bold">Автосохранение включено</div>
          <div>
            Все данные автоматически сохраняются в памяти этого браузера: групп — {counts.groups},
            учеников — {counts.students}, занятий — {counts.lessons}, оплат — {counts.payments}.
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onExport}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-stone-900 text-white font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Скачать резервную копию (.json)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImport(file);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl border border-stone-300 text-stone-800 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-stone-50"
          >
            <Upload className="w-4 h-4" />
            <span>Восстановить из файла (.json)</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl text-rose-600 text-xs font-semibold hover:bg-rose-50"
          >
            Очистить все данные журнала
          </button>
        </div>
      </div>
    </div>
  );
}

function ReportPreviewModal({ report, onClose, onNotify }) {
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = report.dataUrl;
    link.download = report.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('Отчёт JPG скачан');
  };

  const handleShare = async () => {
    try {
      const res = await fetch(report.dataUrl);
      const blob = await res.blob();
      const file = new File([blob], report.fileName, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Отчёт: ${report.studentName}`,
        });
        return;
      }
    } catch {
      // fallback to download
    }
    handleDownload();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 flex items-end sm:items-center justify-center p-0 sm:p-5">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 shadow-2xl border border-stone-200 flex flex-col max-h-[92vh] animate-sheet-up">
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-2 sm:hidden" />
        <div className="flex items-center justify-between pb-2.5 border-b border-stone-100 shrink-0">
          <h3 className="text-base sm:text-lg font-bold text-stone-900">
            Отчёт для родителя (JPG)
          </h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-stone-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto my-3 rounded-2xl border border-stone-200 bg-stone-100 p-2">
          <img
            src={report.dataUrl}
            alt="Отчёт ученика"
            className="w-full h-auto rounded-xl shadow-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-stone-900 text-white font-semibold text-sm flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Скачать JPG</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            <span>Отправить</span>
          </button>
        </div>
      </div>
    </div>
  );
}