"use client";

// Small, accessible building blocks shared across the studio. Menus and dialogs
// are Radix primitives so keyboard navigation and focus handling come for free.

import { forwardRef } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as RadixDialog from "@radix-ui/react-dialog";
import { AlertTriangle, Check, X } from "@/icons";
import { Toasts } from "./Toasts";
import styles from "./ui.module.css";

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", className, type = "button", ...props }, ref,
) {
  return <button ref={ref} type={type} className={cx(styles.button, styles[variant], styles[size], className)} {...props} />;
});

type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean };

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, active, className, type = "button", ...props }, ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      data-tooltip={label}
      data-active={active || undefined}
      className={cx(styles.iconButton, className)}
      {...props}
    />
  );
});

// ── Menu ─────────────────────────────────────────────────────────────────────

export function Menu({ trigger, children, align = "end", width }: {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: "start" | "end";
  width?: number;
}) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className={styles.menu} align={align} sideOffset={6} style={width ? { width } : undefined}>
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function MenuItem({ icon, children, shortcut, onSelect, danger, disabled }: {
  icon?: React.ReactNode;
  children: React.ReactNode;
  shortcut?: string;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <DropdownMenu.Item className={cx(styles.menuItem, danger && styles.menuDanger)} onSelect={onSelect} disabled={disabled}>
      <span className={styles.menuIcon}>{icon}</span>
      <span className={styles.menuLabel}>{children}</span>
      {shortcut && <kbd className={styles.menuShortcut}>{shortcut}</kbd>}
    </DropdownMenu.Item>
  );
}

export function MenuCheckItem({ checked, children, onCheckedChange, shortcut }: {
  checked: boolean;
  children: React.ReactNode;
  onCheckedChange: (checked: boolean) => void;
  shortcut?: string;
}) {
  return (
    <DropdownMenu.CheckboxItem className={styles.menuItem} checked={checked} onCheckedChange={onCheckedChange} onSelect={(event) => event.preventDefault()}>
      <span className={styles.menuIcon}><DropdownMenu.ItemIndicator><Check size={14} /></DropdownMenu.ItemIndicator></span>
      <span className={styles.menuLabel}>{children}</span>
      {shortcut && <kbd className={styles.menuShortcut}>{shortcut}</kbd>}
    </DropdownMenu.CheckboxItem>
  );
}

export const MenuLabel = ({ children }: { children: React.ReactNode }) => <DropdownMenu.Label className={styles.menuSectionLabel}>{children}</DropdownMenu.Label>;
export const MenuSeparator = () => <DropdownMenu.Separator className={styles.menuSeparator} />;
export const MenuGroup = DropdownMenu.Group;

// ── Dialog ───────────────────────────────────────────────────────────────────

export function Dialog({ open, onOpenChange, title, description, children, width = 560, footer, icon, tone, compact }: {
  open: boolean;
  /** A small icon beside the title. */
  icon?: React.ReactNode;
  /** A small title, as in Settings. */
  compact?: boolean;
  /** "danger" tints the icon for destructive confirmations. */
  tone?: "default" | "danger";
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  width?: number;
  footer?: React.ReactNode;
}) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={styles.overlay} />
        <RadixDialog.Content className={styles.dialog} style={{ width: `min(${width}px, calc(100vw - 32px))` }} {...(description ? {} : { "aria-describedby": undefined })}>
          <header className={styles.dialogHeader} data-compact={compact || undefined}>
            {icon && <span className={styles.dialogIcon} data-tone={tone} aria-hidden>{icon}</span>}
            <div className={styles.dialogHeading}>
              <RadixDialog.Title className={styles.dialogTitle}>{title}</RadixDialog.Title>
              {description && <RadixDialog.Description className={styles.dialogDescription}>{description}</RadixDialog.Description>}
            </div>
            <RadixDialog.Close asChild><IconButton label="Close"><X size={16} /></IconButton></RadixDialog.Close>
          </header>
          <div className={styles.dialogBody}>{children}</div>
          {footer && <footer className={styles.dialogFooter}>{footer}</footer>}
          <Toasts inDialog />
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** A confirmation dialog for destructive actions. */
export function ConfirmDialog({ open, title, message, confirmLabel, extra, onConfirm, onCancel }: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  /** Another button, such as "Back up first". */
  extra?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => { if (!next) onCancel(); }}
      title={title}
      width={420}
      icon={<AlertTriangle size={16} />}
      tone="danger"
      footer={<>{extra}<Button autoFocus onClick={onCancel}>Cancel</Button><Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button></>}
    >
      <p className={styles.confirmText}>{message}</p>
    </Dialog>
  );
}

// ── Segmented control ────────────────────────────────────────────────────────

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T;
  options: { value: T; label: string; icon?: React.ReactNode; title?: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className={styles.segmented} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          data-tooltip={option.title && option.title !== option.label ? option.title : undefined}
          className={styles.segment}
          onClick={() => onChange(option.value)}
        >
          {option.icon}<span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}

/** An on/off switch with a visible label supplied by the caller (aria-label or aria-labelledby). */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={styles.switch} onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

export { cx };
