import React from 'react';

// Badge component
interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'default', size = 'md' }) => {
  const variants = {
    default: 'bg-surface-container-high text-on-surface border border-white/10',
    primary: 'bg-primary/15 text-primary border border-primary/25',
    success: 'bg-emerald-950/60 text-emerald-300 border border-emerald-800',
    warning: 'bg-amber-950/60 text-amber-300 border border-amber-800',
    danger: 'bg-rose-950/60 text-rose-300 border border-rose-800',
    info: 'bg-cyan-950/60 text-cyan-300 border border-cyan-800',
  };

  const sizes = {
    sm: 'px-1.5 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
  };

  return (
    <span className={`inline-flex items-center rounded-full font-mono font-semibold ${variants[variant]} ${sizes[size]}`}`>
      {children}
    </span>
  );
};

// Button component
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-mono font-semibold rounded-lg transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-primary-container text-on-primary-container border border-primary/25 hover:bg-primary hover:text-on-primary-container shadow-sm shadow-cyan-500/20',
    secondary: 'bg-surface-container-high text-on-surface border border-white/10 hover:bg-white/[0.06] hover:text-on-surface',
    danger: 'bg-rose-950/60 text-rose-300 border border-rose-800 hover:bg-rose-900 hover:text-rose-200',
    success: 'bg-emerald-950/60 text-emerald-300 border border-emerald-800 hover:bg-emerald-900 hover:text-emerald-200',
    warning: 'bg-amber-950/60 text-amber-300 border border-amber-800 hover:bg-amber-900 hover:text-amber-200',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
    lg: 'px-6 py-2.5 text-base gap-2.5',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a12 12 0 0 1 12 12M4 12A12 12 0 0 1 12 4 12 12 0 0 0 4 12M4 12v6a8 8 0 0 1 8 8z"></path>
        </svg>
      )}
      {leftIcon && !isLoading && leftIcon}
      {children}
      {rightIcon && !isLoading && rightIcon}
    </button>
  );
};

// Card component
interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className = '', hover = false }) => {
  const baseStyles = 'glass-card rounded-xl shadow-2xl p-6';
  const hoverStyles = hover ? 'glass-card-hover transition-all duration-300' : '';

  return <div className={`${baseStyles} ${hoverStyles} ${className}`}>{children}</div>;
};

// Stat Card component for admin dashboard
interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: {
    value: number;
    label: string;
    isPositive: boolean;
  };
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon, trend, className = '' }) => {
  return (
    <Card hover className={`${className} space-y-4`}>
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-outline-variant">{title}</p>
          <div className="font-mono text-3xl font-bold text-on-surface">{value}</div>
        </div>
        <div className="p-3 rounded-xl bg-surface-dim/60 text-primary border border-primary/20">
          {icon}
        </div>
      </div>
      {trend && (
        <div className={`flex items-center gap-1.5 font-mono text-xs ${trend.isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
          <span>{trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%</span>
          <span className="text-outline-variant">{trend.label}</span>
        </div>
      )}
    </Card>
  );
};

// Modal component
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, footer }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-surface-container-low border border-primary/30 rounded-xl max-w-2xl w-full p-6 shadow-2xl text-on-surface space-y-4">
        {title && (
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <h3 className="text-lg font-bold text-on-surface">{title}</h3>
            <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface">✕</button>
          </div>
        )}
        {children}
        {footer && (
          <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.06] mt-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

// Search Bar component
interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({ value, onChange, placeholder = 'Search...', className = '' }) => {
  return (
    <div className={`relative ${className}`}>
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <svg className="h-4 w-4 text-outline-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-surface-dim border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-on-surface placeholder-outline/60 focus:outline-none focus:border-cyan-400 transition-colors"
        placeholder={placeholder}
      />
    </div>
  );
};

// Table component
interface TableProps {
  children: React.ReactNode;
  headers: string[];
  className?: string;
}

export const Table: React.FC<TableProps> = ({ children, headers, className = '' }) => {
  return (
    <div className={`overflow-x-auto rounded-xl border border-white/[0.06] bg-surface-dim/20 ${className}`}>
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-surface-container-lowest/80 border-b border-white/[0.06]">
            {headers.map((header, index) => (
              <th key={index} className="py-3 px-4 font-mono text-xs font-semibold uppercase text-outline-variant">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.06]/60">
          {children}
        </tbody>
      </table>
    </div>
  );
};

// LoadingSpinner component
interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 'md', className = '' }) => {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-6 w-6 border-2',
    lg: 'h-8 w-8 border-2',
  };

  return (
    <div className={`${sizes[size]} animate-spin rounded-full border-t-transparent border-primary ${className}`} />
  );
};