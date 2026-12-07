"use client";

import React from 'react';
import { Group, UserCheck, Users, Archive, TrendingUp, Calendar, FileText, CreditCard, AlertCircle } from 'lucide-react';

export const AdminOverview: React.FC = () => {
  // These would be fetched from the admin API endpoints
  const stats = [
    {
      label: 'Total Students',
      value: 245,
      icon: <Users className="h-5 w-5" />,
      trend: { value: 12, label: 'increase this semester', isPositive: true },
    },
    {
      label: 'Active Users',
      value: 238,
      icon: <UserCheck className="h-5 w-5" />,
      trend: { value: 5, label: 'increase today', isPositive: true },
    },
    {
      label: 'Departments',
      value: 6,
      icon: <Group className="h-5 w-5" />,
      trend: { value: 0, label: 'no change', isPositive: false },
    },
    {
      label: 'Courses',
      value: 48,
      icon: <FileText className="h-5 w-5" />,
      trend: { value: 3, label: 'increase this term', isPositive: true },
    },
    {
      label: 'Timetables',
      value: 12,
      icon: <Calendar className="h-5 w-5" />,
      trend: { value: 2, label: 'new this semester', isPositive: true },
    },
    {
      label: 'Study Materials',
      value: 523,
      icon: <Archive className="h-5 w-5" />,
      trend: { value: 18, label: 'new uploads this week', isPositive: true },
    },
    {
      label: 'Pending Approvals',
      value: 18,
      icon: <AlertCircle className="h-5 w-5" />,
      trend: { value: 3, label: 'decrease since yesterday', isPositive: true },
    },
    {
      label: 'Fee Collections',
      value: '₹45.2L',
      icon: <CreditCard className="h-5 w-5" />,
      trend: { value: 8, label: 'increase this month', isPositive: true },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <section className="glass-panel relative overflow-hidden rounded-xl p-6 shadow-2xl sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              <span className="text-primary">Admin Console</span>
              <span>/</span>
              <span>College Management Overview</span>
              <span className="rounded border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-primary">
                KTU 2024 Autonomous
              </span>
            </div>
            <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-headline-lg">
              Academic Administration Dashboard
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-on-surface-variant">
              Centralized management of student records, academic structure, content resources, and college-wide operations.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button className="flex items-center gap-1.5 rounded-lg bg-primary-container px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-on-primary-container shadow-md shadow-cyan-500/20 transition hover:bg-primary">
              <span className="material-symbols-outlined text-[16px]">person_add</span>
              <span>Register Student</span>
            </button>
            <button className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-on-surface-variant transition hover:bg-white/[0.08] hover:text-on-surface">
              <span className="material-symbols-outlined text-[16px]">download</span>
              <span>Export Report</span>
            </button>
          </div>
        </div>
      </section>

      {/* KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="rounded-xl border border-white/[0.07] bg-surface-dim/60 p-5 transition hover:bg-surface-dim/70"
          >
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                {stat.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface/60">
                  {stat.label}
                </p>
                <p className="text-headline-sm font-bold text-on-surface mt-1">
                  {typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}
                </p>
              </div>
            </div>
            {stat.trend && (
              <div className="mt-3 flex items-center gap-2 text-[10px]">
                <span className={stat.trend.isPositive ? 'text-primary' : 'text-error'}>
                  , {stat.trend.value} {stat.trend.label}
                </span>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Department Distribution */}
      <section className="glass-panel rounded-xl p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-headline-md font-bold text-on-surface">Department Distribution</h2>
            <p className="font-mono text-xs uppercase tracking-wider text-outline-variant">
              Student enrollment by department
            </p>
          </div>
<span className="inline-flex px-3 py-2 rounded-full text-[11px] font-medium text-primary">
              Total: 245 Students
            </span>
        </div>
        <div className="space-y-4">
          {[
            { dept: 'Computer Science (CSE)', count: 98, percentage: 40 },
            { dept: 'Electronics (ECE)', count: 52, percentage: 21 },
            { dept: 'Mechanical (ME)', count: 38, percentage: 16 },
            { dept: 'Civil (CE)', count: 29, percentage: 12 },
            { dept: 'AIDS', count: 18, percentage: 8 },
            { dept: 'EEE', count: 10, percentage: 3 },
          ].map((item, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center justify-between font-mono text-sm">
                <span className="text-on-surface">{item.dept}</span>
                <span className="font-semibold text-primary">{item.count}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-dim/60">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-cyan-400 transition-all duration-500"
                  style={{ width: `${item.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Semester Distribution */}
      <section className="glass-panel rounded-xl p-6 shadow-2xl">
        <div className="mb-6">
          <h2 className="text-headline-md font-bold text-on-surface">Semester Distribution</h2>
          <p className="font-mono text-xs uppercase tracking-wider text-outline-variant">
            Student enrollment by current semester
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { semester: 3, count: 28, percentage: 11 },
            { semester: 4, count: 42, percentage: 17 },
            { semester: 5, count: 98, percentage: 40 },
            { semester: 6, count: 52, percentage: 21 },
          ].map((item, index) => (
            <div key={index} className="rounded-lg border border-white/[0.07] bg-surface-dim/60 p-4 text-center transition hover:bg-surface-dim/70">
              <div className="font-mono text-2xl font-bold text-primary">S{item.semester}</div>
              <div className="font-mono text-xs text-outline-variant">{item.count} Students</div>
              <div className="mt-2 font-mono text-xs text-outline-variant">{item.percentage}%</div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section className="glass-panel rounded-xl p-6 shadow-2xl">
        <h2 className="text-headline-md font-bold text-on-surface mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: 'person_add', label: 'Register', action: 'Register new student account' },
            { icon: 'group', label: 'Directory', action: 'Browse student directory' },
            { icon: 'verified_user', label: 'Approvals', action: 'Review pending requests' },
            { icon: 'edit', label: 'Bulk Update', action: 'Mass update student data' },
            { icon: 'upload', label: 'Upload', action: 'Add study materials' },
            { icon: 'event', label: 'Schedule', action: 'Manage exam schedule' },
            { icon: 'mail', label: 'Email', action: 'Send broadcast notifications' },
            { icon: 'receipt_long', label: 'Audit', action: 'View admin logs' },
          ].map((item, index) => (
            <button
              key={index}
              className="flex flex-col items-center justify-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] p-4 text-center transition hover:bg-white/[0.05] hover:border-primary/20"
            >
              <span className="material-symbols-outlined text-[20px] text-primary">{item.icon}</span>
              <span className="text-xs font-semibold text-on-surface">{item.label}</span>
              <span className="text-[10px] font-mono text-outline-variant">{item.action}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};